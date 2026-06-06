# Product Management API

REST API for managing products with Express, TypeScript, MySQL, Prisma, Zod validation, and basic Swagger docs.

## Setup

```bash
npm install
cp .env.example .env
mysql -u root -p -e "CREATE DATABASE product_management_api;"
npm run prisma:generate
npm run prisma:migrate
npm run dev
```

Update `DATABASE_URL` in `.env` before running migrations.

## Docker

The normal local setup above still works. Docker is an optional way to run the API with MySQL.

```bash
docker compose up --build
```

API URL:

```text
http://localhost:3000
```

Swagger URL:

```text
http://localhost:3000/api-docs
```

Docker exposes MySQL on local port `3307` and uses `prisma migrate deploy` inside the API container. Do not use `prisma migrate dev` inside Docker.

Stop containers:

```bash
docker compose down
```

Reset the Docker database:

```bash
docker compose down -v
```

## Scripts

```bash
npm run dev
npm run build
npm start
npm run prisma:generate
npm run prisma:migrate
npm run prisma:studio
```

## API

- `GET /health`
- `POST /api/products`
- `GET /api/products`
- `GET /api/products/stats`
- `GET /api/products/:id`
- `PUT /api/products/:id`
- `DELETE /api/products/:id`

## Examples

Example IDs and timestamps are shortened for readability.

Health:

```bash
curl http://localhost:3000/health
```

```json
{
  "success": true,
  "message": "API is healthy",
  "data": {
    "uptime": 12.5
  }
}
```

Create product:

```bash
curl -X POST http://localhost:3000/api/products \
  -H "Content-Type: application/json" \
  -H "X-User-Role: admin" \
  -d '{
    "sku": "LAPTOP-001",
    "name": "Gaming Laptop",
    "description": "High-performance gaming laptop",
    "category": "Electronics",
    "type": "public",
    "price": 1299.99,
    "discountPrice": 1099.99,
    "quantity": 50
  }'
```

```json
{
  "success": true,
  "message": "Product created successfully",
  "data": {
    "id": "123",
    "sku": "LAPTOP-001",
    "name": "Gaming Laptop",
    "description": "High-performance gaming laptop",
    "category": "Electronics",
    "type": "public",
    "price": 1299.99,
    "discountPrice": 1099.99,
    "quantity": 50,
    "createdAt": "2025-01-15T10:30:00.000Z",
    "updatedAt": "2025-01-15T10:30:00.000Z"
  }
}
```

List products:

```bash
curl "http://localhost:3000/api/products?page=1&limit=10&category=Electronics&type=public&search=laptop&sort=price&order=asc" \
  -H "X-User-Role: user"
```

```json
{
  "success": true,
  "message": "Products retrieved successfully",
  "data": [
    {
      "id": "123",
      "sku": "LAPTOP-001",
      "name": "Gaming Laptop",
      "category": "Electronics",
      "type": "public",
      "price": 1299.99,
      "discountPrice": 1099.99,
      "quantity": 50,
      "createdAt": "2025-01-15T10:30:00.000Z",
      "updatedAt": "2025-01-15T10:30:00.000Z"
    }
  ],
  "pagination": {
    "currentPage": 1,
    "totalPages": 1,
    "totalItems": 1,
    "itemsPerPage": 10,
    "hasNextPage": false,
    "hasPreviousPage": false
  }
}
```

Get product:

```bash
curl http://localhost:3000/api/products/:id -H "X-User-Role: user"
```

```json
{
  "success": true,
  "message": "Product retrieved successfully",
  "data": {
    "id": "123",
    "sku": "LAPTOP-001",
    "name": "Gaming Laptop",
    "description": "High-performance gaming laptop",
    "category": "Electronics",
    "type": "public",
    "price": 1299.99,
    "discountPrice": 1099.99,
    "quantity": 50,
    "createdAt": "2025-01-15T10:30:00.000Z",
    "updatedAt": "2025-01-15T10:30:00.000Z"
  }
}
```

Update product:

```bash
curl -X PUT http://localhost:3000/api/products/:id \
  -H "Content-Type: application/json" \
  -H "X-User-Role: admin" \
  -d '{"price":1399.99,"quantity":45}'
```

```json
{
  "success": true,
  "message": "Product updated successfully",
  "data": {
    "id": "123",
    "sku": "LAPTOP-001",
    "name": "Gaming Laptop",
    "description": "High-performance gaming laptop",
    "category": "Electronics",
    "type": "public",
    "price": 1399.99,
    "discountPrice": 1099.99,
    "quantity": 45,
    "createdAt": "2025-01-15T10:30:00.000Z",
    "updatedAt": "2025-01-15T11:45:00.000Z"
  }
}
```

Delete product:

```bash
curl -X DELETE http://localhost:3000/api/products/:id -H "X-User-Role: admin"
```

```json
{
  "success": true,
  "message": "Product deleted successfully",
  "data": {
    "id": "123",
    "sku": "LAPTOP-001"
  }
}
```

Stats:

```bash
curl http://localhost:3000/api/products/stats -H "X-User-Role: admin"
```

```json
{
  "success": true,
  "message": "Statistics retrieved successfully",
  "data": {
    "totalProducts": 1,
    "totalInventoryValue": 69999.5,
    "totalDiscountedValue": 54999.5,
    "averagePrice": 69999.5,
    "outOfStockCount": 0,
    "productsByCategory": [
      {
        "category": "Electronics",
        "count": 1,
        "totalValue": 69999.5
      }
    ],
    "productsByType": [
      {
        "type": "public",
        "count": 1,
        "totalValue": 69999.5
      },
      {
        "type": "private",
        "count": 0,
        "totalValue": 0
      }
    ]
  }
}
```

Swagger docs are available at:

```text
http://localhost:3000/api-docs
```

## Roles

Send the role in the `X-User-Role` header. Accepted values are case-insensitive:

- `admin`: create, list, view, update, delete, and stats
- `user`: list and view public products only

Missing or invalid roles return `401`. Valid users calling admin endpoints return `403`.

## List Query Parameters

- `page` defaults to `1`
- `limit` defaults to `10`, max `100`
- `category` exact match
- `type` can be `public` or `private`
- `search` matches name and description
- `sort` can be `name`, `price`, `quantity`, or `createdAt`
- `order` defaults to `asc` and can be `asc` or `desc`
- `minPrice`
- `maxPrice`

Search is matched case-insensitively against product name and description.

## Response Format

Success responses:

```json
{
  "success": true,
  "message": "message",
  "data": {},
  "pagination": {}
}
```

`pagination` is only included for `GET /api/products`.

Error responses:

```json
{
  "success": false,
  "message": "error message",
  "error": {
    "code": "ERROR_CODE",
    "details": {}
  }
}
```
