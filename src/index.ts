import 'dotenv/config';
import { drizzle } from 'drizzle-orm/node-postgres';
import { and, eq, gt, sql} from 'drizzle-orm';
import express from 'express';
import type { Request, Response } from 'express';
import { ordersTable, productsTable } from './db/schema.ts';

const db = drizzle(process.env.DATABASE_URL!);
const app = express()
const port = 3000


app.get('/', (_ : Request, res : Response) => {
  res.send('Wassup')
})


app.get('/products', async (_ : Request, res : Response) =>{
  const products = await db.select().from(productsTable)
  res.status(200).json(products)
})

app.get('/orders', async (_ : Request, res : Response) =>{
  const orders = await db.select().from(ordersTable)
  res.status(200).json(orders)
})

app.post('/order-product/:id', async (req: Request, res: Response) => {
  const productIdNum = parseInt(req.params.id as string); 
  
  if (isNaN(productIdNum)) return res.status(400).json({ error: "Invalid product ID" });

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

      if (updateResult.rowCount === 0) {
        throw new Error("Out of stock or product not found");
      }

      await tx.insert(ordersTable).values({
        product_id: productIdNum,
        pseudo_user: 1,
      });
    });

    res.status(200).json({ message: "Order placed successfully" });
  } catch (err: any) {
    res.status(400).json({ error: err.message || "Failed to place order" });
  }
});

app.post('/seed-db', async (_ : Request, res : Response) => {
  try {
    await db.insert(productsTable).values([
      { name: 'Keyboard', stockCount: 10 },
      { name: 'Mouse', stockCount: 25 },
      { name: 'Monitor', stockCount: 5 },
    ]);

    res.status(201).json({ message: 'Database seeded' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to seed database' });
  }
})

app.delete('/reset-db', async (_ : Request, res : Response) => {
  try {
    await db.delete(ordersTable);
    await db.delete(productsTable);

    res.json({ message: 'Database reset' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to reset database' });
  }
})


app.listen(port, () => {
  console.log(`Example app listening on port ${port}`)
})
