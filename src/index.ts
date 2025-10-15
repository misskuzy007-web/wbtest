import cron from "node-cron";
import { makeServer } from "./server.js";
import { migrate } from "./migrate.js";
import { logger } from "./logger.js";
import { runSync } from "./sync.js";

const CRON = process.env.CRON_SCHEDULE || "0 * * * *";

(async () => {
  await migrate();
  runSync().catch(err => logger.error(err, "Initial sync failed"));
  cron.schedule(CRON, () => runSync().catch(err => logger.error(err, "Scheduled sync failed")));
  const app = makeServer();
  const port = Number(process.env.PORT || 8080);
  app.listen(port, () => logger.info({ port }, "Server started"));
})();
