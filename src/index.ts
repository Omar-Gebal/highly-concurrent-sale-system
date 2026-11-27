import 'dotenv/config';
import { drizzle } from 'drizzle-orm/node-postgres';
import { and, eq, gt, sql } from 'drizzle-orm';
import express from 'express';
import type { Request, Response } from 'express';
import { Pool } from 'pg';
import { ordersTable, productsTable } from './db/schema.ts';

class OutOfStockError extends Error {
  constructor(message = 'Out of stock or product not found') {
    super(message);
    this.name = 'OutOfStockError';
  }
}

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: Number(process.env.DB_POOL_MAX ?? 20),
  connectionTimeoutMillis: Number(process.env.DB_CONN_TIMEOUT_MS ?? 5000),
  idleTimeoutMillis: 30000,
  statement_timeout: Number(process.env.DB_STATEMENT_TIMEOUT_MS ?? 5000),
});

pool.on('error', (err) => {
  console.error('Unexpected Postgres pool error:', err);
});

const db = drizzle(pool);
const app = express();
const port = Number(process.env.PORT ?? 3000);

app.use(express.json());

function parsePositiveInt(raw: string | undefined): number | null {
  if (!raw || !/^\d+$/.test(raw)) return null;
  const num = Number(raw);
  if (!Number.isSafeInteger(num) || num <= 0) return null;
  return num;
}

function isTransientDbError(err: any): boolean {
  const code = err?.code ?? err?.cause?.code;
  if (code === '57014' || code === '53300' || code === '55P03' || code === '08006') {
    return true;
  }
  const msg = String(err?.message ?? '');
  return msg.includes('timeout') || msg.includes('Timeout') || msg.includes('ECONNREFUSED');
}

app.get('/', (_: Request, res: Response) => {
  res.send('Wassup');
});

app.get('/products', async (_: Request, res: Response) => {
  const products = await db.select().from(productsTable);
  res.status(200).json(products);
});

app.get('/orders', async (_: Request, res: Response) => {
  const orders = await db.select().from(ordersTable);
  res.status(200).json(orders);
});

app.post('/order-product/:id', async (req: Request, res: Response) => {
  const productIdNum = parsePositiveInt(req.params.id as string);

  if (productIdNum === null) {
    return res.status(400).json({ error: 'Invalid product ID' });
  }

  try {
    await db.transaction(async (tx) => {
      const updateResult = await tx
        .update(productsTable)
        .set({ stockCount: sql`${productsTable.stockCount} - 1` })
        .where(
          and(
            eq(productsTable.id, productIdNum),
            gt(productsTable.stockCount, 0)
          )
        );

      if (!updateResult.rowCount) {
        throw new OutOfStockError();
      }

      await tx.insert(ordersTable).values({
        product_id: productIdNum,
        pseudo_user: 1,
      });
    });

    res.status(200).json({ message: 'Order placed successfully' });
  } catch (err: any) {
    if (err instanceof OutOfStockError) {
      return res.status(409).json({ error: err.message });
    }
    if (isTransientDbError(err)) {
      console.error('Transient DB error placing order:', err);
      return res.status(503).json({ error: 'Service temporarily unavailable' });
    }
    console.error('Unexpected error placing order:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

app.post('/seed-db', async (req: Request, res: Response) => {
  try {
    const customProducts = Array.isArray(req.body?.products)
      ? req.body.products
      : null;

    const rowsToInsert = customProducts ?? [
      { name: 'Keyboard', stockCount: Number(req.body?.stockCount ?? 10) },
      { name: 'Mouse', stockCount: Number(req.body?.stockCount ?? 25) },
      { name: 'Monitor', stockCount: Number(req.body?.stockCount ?? 5) },
    ];

    const products = await db
      .insert(productsTable)
      .values(rowsToInsert)
      .returning();

    res.status(201).json({ message: 'Database seeded', products });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to seed database' });
  }
});

app.delete('/reset-db', async (_: Request, res: Response) => {
  try {
    await db.execute(sql`TRUNCATE TABLE orders, products RESTART IDENTITY`);

    res.json({ message: 'Database reset' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to reset database' });
  }
});

const server = app.listen(port, () => {
  console.log(`Example app listening on port ${port}`);
});

async function shutdown() {
  server.close(async () => {
    await pool.end();
    process.exit(0);
  });
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
