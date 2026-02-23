import 'dotenv/config';
import { drizzle } from 'drizzle-orm/node-postgres';

const db = drizzle(process.env.DATABASE_URL!);
const express = require('express')
const app = express()
const port = 3000


app.get('/', (req : any, res : any) => {
  res.send('Wassup')
})

app.listen(port, () => {
  console.log(`Example app listening on port ${port}`)
})
