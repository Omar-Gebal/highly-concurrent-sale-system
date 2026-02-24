import { integer, pgTable, varchar } from "drizzle-orm/pg-core";


export const productsTable = pgTable("products", {
  id: integer().primaryKey().generatedAlwaysAsIdentity(),
  name: varchar({ length: 255 }).notNull(),
  stockCount: integer().notNull(),
});

export const ordersTable = pgTable("orders",{
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    product_id: integer().references(() => productsTable.id),
    pseudo_user: integer().notNull(),
})