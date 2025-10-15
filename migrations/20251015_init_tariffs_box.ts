import { Knex } from "knex";

export async function up(knex: Knex): Promise<void> {
  await knex.schema.createTable("tariffs_box", (t) => {
    t.bigIncrements("id").primary();
    t.date("tariff_date").notNullable().index();
    t.text("warehouse_name").notNullable();
    t.text("geo_name").nullable();

    t.decimal("box_delivery_base", 12, 2).nullable();
    t.decimal("box_delivery_liter", 12, 2).nullable();
    t.decimal("box_storage_base", 12, 4).nullable();
    t.decimal("box_storage_liter", 12, 4).nullable();

    t.decimal("box_delivery_coef_expr", 8, 2).nullable();
    t.decimal("box_storage_coef_expr", 8, 2).nullable();
    t.decimal("box_delivery_marketplace_base", 12, 2).nullable();
    t.decimal("box_delivery_marketplace_coef_expr", 8, 2).nullable();
    t.decimal("box_delivery_marketplace_liter", 12, 2).nullable();

    t.timestamp("updated_at").notNullable().defaultTo(knex.fn.now());

    t.unique(["tariff_date", "warehouse_name"]);
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTableIfExists("tariffs_box");
}
