import express from "express";
import { runSync } from "./sync.js";

export function makeServer() {
  const app = express();
  app.get("/health", (_req, res) => res.json({ ok: true }));
  app.post("/sync-now", async (_req, res) => { await runSync(); res.json({ status: "ok" }); });
  return app;
}
