# Product Management API

REST API for managing products with Express, TypeScript, MySQL, Prisma, Zod validation, and basic Swagger docs.

## Setup

```bash
npm install
cp .env.example .env
npm run prisma:generate
npm run prisma:migrate
npm run dev
```

Update `DATABASE_URL` in `.env` before running migrations.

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
- `order` can be `asc` or `desc`
- `minPrice`
- `maxPrice`

## Response Format

Success responses:

```json
{
  "success": true,
  "message": "message",
  "data": {}
}
```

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
