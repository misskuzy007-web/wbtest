import axios from "axios";
import fs from "node:fs/promises";
import path from "node:path";

// Возвращает данные тарифов WB на указанную дату.
// Если MOCK_WB=true — читает src/mock/box.json и игнорирует запрос к API.
export async function fetchBoxTariffs(forDate: string) {
  const MOCK_WB = process.env.MOCK_WB === "true";
  const WB_API_BASE = process.env.WB_API_BASE || "https://common-api.wildberries.ru";
  const WB_API_TOKEN = process.env.WB_API_TOKEN || "";

  if (MOCK_WB) {
    const filePath = path.join(process.cwd(), "src", "mock", "box.json");
    const raw = await fs.readFile(filePath, "utf8");
    return JSON.parse(raw);
  }

  if (!WB_API_TOKEN) {
    throw new Error("WB_API_TOKEN не задан, а MOCK_WB=false");
  }

  const url = `${WB_API_BASE}/api/v1/tariffs/box?date=${encodeURIComponent(forDate)}`;
  const res = await axios.get(url, {
    headers: { Authorization: WB_API_TOKEN },
  });
  return res.data;
}
