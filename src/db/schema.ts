import { sql } from "drizzle-orm";
import { check, integer, pgTable, varchar } from "drizzle-orm/pg-core";

export const productsTable = pgTable(
  "products",
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    name: varchar({ length: 255 }).notNull(),
    stockCount: integer().notNull(),
  },
  (table) => [
    check("products_stock_count_non_negative", sql`${table.stockCount} >= 0`),
  ],
);

export const ordersTable = pgTable("orders", {
  id: integer().primaryKey().generatedAlwaysAsIdentity(),
  product_id: integer()
    .notNull()
    .references(() => productsTable.id),
  pseudo_user: integer().notNull(),
});
