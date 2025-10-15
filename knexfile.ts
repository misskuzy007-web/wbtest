import type { Knex } from "knex";

const config: Knex.Config = {
  client: "pg",
  connection: {
    host: process.env.PG_HOST,
    port: Number(process.env.PG_PORT || 5432),
    user: process.env.PG_USER,
    password: process.env.PG_PASSWORD,
    database: process.env.PG_DATABASE
  },
  migrations: {
    directory: "./migrations",
    tableName: "knex_migrations"
  },
  pool: { min: 2, max: 10 }
};

export default config;
