import { google } from "googleapis";
import { knex } from "./db.js";

function getSheetIds(): string[] {
  const raw = process.env.GSHEET_IDS || "";
  return raw.split(",").map((s) => s.trim()).filter(Boolean);
}

export async function pushToSheets(forDate: string) {
  const sheetName = process.env.GSHEET_SHEET_NAME || "stocks_coefs";
  const ids = getSheetIds();
  if (ids.length === 0) return; // ничего не делаем, если таблиц не задано

  // берём отсортированные данные
  const data = await knex("tariffs_box")
    .where({ tariff_date: forDate })
    .orderBy("box_delivery_coef_expr", "asc")
    .select([
      "warehouse_name as warehouse",
      "geo_name as geo",
      "box_delivery_coef_expr as coef_delivery",
      "box_delivery_base as base_delivery",
      "box_delivery_liter as liter_delivery",
      "box_storage_coef_expr as coef_storage",
      "box_storage_base as base_storage",
      "box_storage_liter as liter_storage",
      "box_delivery_marketplace_coef_expr as coef_fbs",
      "box_delivery_marketplace_base as base_fbs",
      "box_delivery_marketplace_liter as liter_fbs",
    ]);

  const header = [
    "date",
    "warehouse",
    "geo",
    "coef_delivery(%)",
    "base_delivery",
    "liter_delivery",
    "coef_storage(%)",
    "base_storage",
    "liter_storage",
    "coef_fbs(%)",
    "base_fbs",
    "liter_fbs",
  ];

  const values = [
    header,
    ...data.map((r) => [
      forDate,
      r.warehouse,
      r.geo ?? "",
      r.coef_delivery ?? "",
      r.base_delivery ?? "",
      r.liter_delivery ?? "",
      r.coef_storage ?? "",
      r.base_storage ?? "",
      r.liter_storage ?? "",
      r.coef_fbs ?? "",
      r.base_fbs ?? "",
      r.liter_fbs ?? "",
    ]),
  ];

  const auth = new google.auth.GoogleAuth({
    scopes: ["https://www.googleapis.com/auth/spreadsheets"],
  });
  const authClient = await auth.getClient();
  const sheets = google.sheets({ version: "v4", auth: authClient as any });

  // зальём в каждую указанную таблицу
  for (const spreadsheetId of ids) {
    await sheets.spreadsheets.values.clear({
      spreadsheetId,
      range: `${sheetName}!A:Z`,
    });
    await sheets.spreadsheets.values.update({
      spreadsheetId,
      range: `${sheetName}!A1`,
      valueInputOption: "RAW",
      requestBody: { values },
    });
  }
}
