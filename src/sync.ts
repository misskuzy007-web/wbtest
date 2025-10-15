import dayjs from "dayjs";
import { knex } from "./db.js";
import { fetchBoxTariffs } from "./wb.js";
import { logger } from "./logger.js";
import { pushToSheets } from "./sheets.js";

function toDecimal(v?: string | null): number | null {
  if (v === null || v === undefined || v === "") return null;
  const n = Number(String(v).replace(/\s/g, "").replace(",", "."));
  return Number.isFinite(n) ? n : null;
}

export async function runSync(forDate?: string) {
  const d = forDate || dayjs().format("YYYY-MM-DD");
  logger.info({ d }, "Sync started");

  // 1) получаем тарифы (из моков или WB API)
  const data = await fetchBoxTariffs(d);
  const items = data?.response?.data?.warehouseList ?? [];

  // 2) подготавливаем строки для БД
  const rows = items.map((w: any) => ({
    tariff_date: d,
    warehouse_name: w.warehouseName,
    geo_name: w.geoName ?? null,

    box_delivery_base: toDecimal(w.boxDeliveryBase),
    box_delivery_liter: toDecimal(w.boxDeliveryLiter),
    box_storage_base: toDecimal(w.boxStorageBase),
    box_storage_liter: toDecimal(w.boxStorageLiter),

    box_delivery_coef_expr: toDecimal(w.boxDeliveryCoefExpr),
    box_storage_coef_expr: toDecimal(w.boxStorageCoefExpr),

    box_delivery_marketplace_base: toDecimal(w.boxDeliveryMarketplaceBase),
    box_delivery_marketplace_liter: toDecimal(w.boxDeliveryMarketplaceLiter),
    box_delivery_marketplace_coef_expr: toDecimal(
      w.boxDeliveryMarketplaceCoefExpr
    ),

    updated_at: new Date(),
  }));

  // 3) upsert по (tariff_date, warehouse_name)
  for (const r of rows) {
    await knex("tariffs_box")
      .insert(r)
      .onConflict(["tariff_date", "warehouse_name"])
      .merge({
        geo_name: knex.raw("EXCLUDED.geo_name"),
        box_delivery_base: knex.raw("EXCLUDED.box_delivery_base"),
        box_delivery_liter: knex.raw("EXCLUDED.box_delivery_liter"),
        box_storage_base: knex.raw("EXCLUDED.box_storage_base"),
        box_storage_liter: knex.raw("EXCLUDED.box_storage_liter"),
        box_delivery_coef_expr: knex.raw("EXCLUDED.box_delivery_coef_expr"),
        box_storage_coef_expr: knex.raw("EXCLUDED.box_storage_coef_expr"),
        box_delivery_marketplace_base: knex.raw(
          "EXCLUDED.box_delivery_marketplace_base"
        ),
        box_delivery_marketplace_liter: knex.raw(
          "EXCLUDED.box_delivery_marketplace_liter"
        ),
        box_delivery_marketplace_coef_expr: knex.raw(
          "EXCLUDED.box_delivery_marketplace_coef_expr"
        ),
        updated_at: knex.fn.now(),
      });
  }

  // 4) выгрузка в Google Sheets (если у тебя сейчас заглушка — просто вернётся)
  await pushToSheets(d);

  logger.info({ count: rows.length }, "Sync finished");
}
