# WB Tariffs → Postgres → Google Sheets

Сервис раз в час получает тарифы WB (`/api/v1/tariffs/box`), накапливает их в PostgreSQL по дням с upsert по ключу `tariff_date + warehouse_name` и регулярно выгружает данные в Google Sheets (по их ID) в лист `stocks_coefs`, отсортированные по возрастанию коэффициента доставки.

---

## Быстрый старт

Требования: Docker, Docker Compose.

1) Секреты Google (по желанию для старта)
- Создайте сервисный аккаунт в Google Cloud и выдайте ему доступ «редактирование» к целевым таблицам
- Скачайте JSON-ключ и сохраните как `secrets/sa.json` (папка уже проброшена в контейнер)

2) Создайте `.env` (можно начать в мок-режиме без токена WB):
```env
# --- App ---
PORT=8080
LOG_LEVEL=info
CRON_SCHEDULE=0 * * * *
TZ=Asia/Bangkok

# --- Postgres ---
PG_HOST=db
PG_PORT=5432
PG_DATABASE=postgres
PG_USER=postgres
PG_PASSWORD=postgres

# --- WB API ---
MOCK_WB=true
WB_API_BASE=https://common-api.wildberries.ru
WB_API_TOKEN=

# --- Google Sheets ---
GSHEET_IDS=
GSHEET_SHEET_NAME=stocks_coefs
GOOGLE_APPLICATION_CREDENTIALS=/secrets/sa.json
```

3) Запуск:
```bash
docker compose up --build
```
Приложение выполнит миграции, сделает первичную синхронизацию и будет запускать её по CRON. HTTP-порт: `localhost:8081`.

Проверка живости:
```bash
curl http://localhost:8081/health
```
Ручной запуск синхронизации:
```bash
curl -X POST http://localhost:8081/sync-now
```

---

## Режимы WB API
- MOCK: `MOCK_WB=true` — читаем `src/mock/box.json`, токен не нужен
- PROD: `MOCK_WB=false` и задан `WB_API_TOKEN` — запрос к `https://common-api.wildberries.ru/api/v1/tariffs/box?date=YYYY-MM-DD` с заголовком `Authorization: <WB_API_TOKEN>`

---

## Google Sheets
- Укажите один или несколько ID в `GSHEET_IDS` через запятую
- Лист: `GSHEET_SHEET_NAME` (по умолчанию `stocks_coefs`)
- На каждом обновлении лист очищается и перезаписывается; сортировка по `box_delivery_coef_expr` по возрастанию

---

## Структура БД
Таблица `tariffs_box` (см. `migrations/20251015_init_tariffs_box.ts`):
- Уникальный ключ: `tariff_date` + `warehouse_name`
- Числовые поля для баз/литров/коэфов: доставка, хранение, FBS
- `updated_at` — время последнего upsert

---

## Внутреннее устройство
- `src/index.ts` — запуск: миграции, cron, HTTP
- `src/sync.ts` — бизнес-логика загрузки и выгрузки
- `src/wb.ts` — WB API или мок
- `src/sheets.ts` — выгрузка в Google Sheets
- `docker-compose.yml` — сервисы `db` и `app`

---

## Проверка
1) Мок-режим `MOCK_WB=true` — проверьте наполнение `tariffs_box`
2) Укажите `GSHEET_IDS` и положите `secrets/sa.json` — проверьте обновление листа `stocks_coefs`
3) Прод-режим: `MOCK_WB=false`, задайте `WB_API_TOKEN` — убедитесь, что данные берутся из WB

---

## Примечания
- Конфиги без секретов уже в репо, `.env` создаётся по примеру выше
- БД/пользователь/пароль — `postgres` (по условию)
- Запуск одной командой: `docker compose up`
