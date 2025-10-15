import knexFactory from "knex";
import knexConfig from "../knexfile.js";
import { logger } from "./logger.js";

export async function migrate() {
  const knex = knexFactory(knexConfig as any);
  await knex.migrate.latest();
  logger.info("Migrations applied");
  await knex.destroy();
}
