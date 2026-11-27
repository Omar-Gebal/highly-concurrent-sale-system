# Highly Concurrent Sale System

An experiment to push a JavaScript concurrently safe flash-sale ordering system to its **absolute limit using only PostgreSQL and Express.js**.
Intentionally with no caching layer (no Redis, no in-memory stock cache) and no message queues, while strictly guaranteeing **zero overselling**.


## Quick Start

1. Make sure `.env` is configured (defaults work out of the box with Docker Compose):
   ```env
   POSTGRES_USER=postgres
   POSTGRES_PASSWORD=test
   POSTGRES_DB=postgres
   DATABASE_URL=postgres://postgres:test@db:5432/postgres
   ```

2. Build and start the stack (runs migrations automatically):
   ```bash
   docker compose up --build -d
   ```

3. Tune container resources (`cpus`, `memory`, `shm_size`, `max_connections`) and pool settings (`DB_POOL_MAX`, `DB_CONN_TIMEOUT_MS`, `DB_STATEMENT_TIMEOUT_MS`) directly in `docker-compose.yml`, then apply changes with:
   ```bash
   docker compose up -d
   ```

## Endpoints

| Method & Path | Description |
| :--- | :--- |
| `GET /` | Health check |
| `GET /products` | List all products and remaining `stockCount` |
| `GET /orders` | List all placed orders |
| `POST /order-product/:id` | Place an order |
| `POST /seed-db` | Seed sample products |
| `DELETE /reset-db` | Truncate `orders` and `products` and reset ID sequences to `1` |