import { Router } from "express";
import {
  createProduct,
  deleteProduct,
  getProductById,
  getProductStats,
  listProducts,
  updateProduct
} from "../controllers/product.controller";
import { authenticateRole, authorizeRoles } from "../middlewares/auth.middleware";
import { validate } from "../middlewares/validate.middleware";
import {
  createProductSchema,
  listProductsQuerySchema,
  productIdParamSchema,
  updateProductSchema
} from "../validators/product.validator";

const router = Router();

/**
 * @swagger
 * tags:
 *   name: Products
 *   description: Product management endpoints
 *
 * components:
 *   schemas:
 *     Product:
 *       type: object
 *       properties:
 *         id:
 *           type: string
 *           format: uuid
 *         sku:
 *           type: string
 *         name:
 *           type: string
 *         description:
 *           type: string
 *           nullable: true
 *         category:
 *           type: string
 *         type:
 *           type: string
 *           enum: [public, private]
 *         price:
 *           type: number
 *         discountPrice:
 *           type: number
 *           nullable: true
 *         quantity:
 *           type: integer
 *         createdAt:
 *           type: string
 *           format: date-time
 *         updatedAt:
 *           type: string
 *           format: date-time
 *     ProductInput:
 *       type: object
 *       required: [sku, name, category, type, price, quantity]
 *       properties:
 *         sku:
 *           type: string
 *           example: PROD-001
 *         name:
 *           type: string
 *           example: Wireless Mouse
 *         description:
 *           type: string
 *           nullable: true
 *         category:
 *           type: string
 *           example: Accessories
 *         type:
 *           type: string
 *           enum: [public, private]
 *         price:
 *           type: number
 *           example: 29.99
 *         discountPrice:
 *           type: number
 *           nullable: true
 *           example: 24.99
 *         quantity:
 *           type: integer
 *           example: 50
 *     ProductUpdateInput:
 *       type: object
 *       properties:
 *         name:
 *           type: string
 *           example: Wireless Mouse
 *         description:
 *           type: string
 *           nullable: true
 *         category:
 *           type: string
 *           example: Accessories
 *         type:
 *           type: string
 *           enum: [public, private]
 *         price:
 *           type: number
 *           example: 29.99
 *         discountPrice:
 *           type: number
 *           nullable: true
 *           example: 24.99
 *         quantity:
 *           type: integer
 *           example: 50
 *   responses:
 *     ValidationError:
 *       description: Validation failed
 *       content:
 *         application/json:
 *           example:
 *             success: false
 *             message: Validation failed
 *             error:
 *               code: VALIDATION_ERROR
 *               details:
 *                 - field: price
 *                   message: Price must be greater than 0
 *     Unauthorized:
 *       description: Missing or invalid role
 *       content:
 *         application/json:
 *           example:
 *             success: false
 *             message: Authentication required
 *             error:
 *               code: UNAUTHORIZED
 *               details: X-User-Role header is missing or invalid
 *     Forbidden:
 *       description: Admin access required
 *       content:
 *         application/json:
 *           example:
 *             success: false
 *             message: You do not have permission to perform this action
 *             error:
 *               code: FORBIDDEN
 *               details: Admin role required for this operation
 *     NotFound:
 *       description: Product not found
 *       content:
 *         application/json:
 *           example:
 *             success: false
 *             message: Product not found
 *             error:
 *               code: NOT_FOUND
 *               details:
 *                 resource: Product
 *                 id: "123"
 *     DuplicateSku:
 *       description: Duplicate SKU
 *       content:
 *         application/json:
 *           example:
 *             success: false
 *             message: Product with this SKU already exists
 *             error:
 *               code: DUPLICATE_SKU
 *               details:
 *                 field: sku
 *                 value: LAPTOP-001
 */

/**
 * @swagger
 * /api/products:
 *   post:
 *     summary: Create a product
 *     tags: [Products]
 *     security:
 *       - userRole: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/ProductInput'
 *     responses:
 *       201:
 *         description: Product created
 *         content:
 *           application/json:
 *             example:
 *               success: true
 *               message: Product created successfully
 *               data:
 *                 id: "123"
 *                 sku: LAPTOP-001
 *                 name: Gaming Laptop
 *                 description: High-performance gaming laptop
 *                 category: Electronics
 *                 type: public
 *                 price: 1299.99
 *                 discountPrice: 1099.99
 *                 quantity: 50
 *                 createdAt: "2025-01-15T10:30:00.000Z"
 *                 updatedAt: "2025-01-15T10:30:00.000Z"
 *       400:
 *         $ref: '#/components/responses/ValidationError'
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *       403:
 *         $ref: '#/components/responses/Forbidden'
 *       409:
 *         $ref: '#/components/responses/DuplicateSku'
 */
router.post("/", authenticateRole, authorizeRoles("admin"), validate(createProductSchema), createProduct);

/**
 * @swagger
 * /api/products:
 *   get:
 *     summary: List products
 *     tags: [Products]
 *     security:
 *       - userRole: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 10
 *           maximum: 100
 *       - in: query
 *         name: category
 *         schema:
 *           type: string
 *       - in: query
 *         name: type
 *         schema:
 *           type: string
 *           enum: [public, private]
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *       - in: query
 *         name: sort
 *         schema:
 *           type: string
 *           enum: [name, price, quantity, createdAt]
 *           default: createdAt
 *       - in: query
 *         name: order
 *         schema:
 *           type: string
 *           enum: [asc, desc]
 *           default: asc
 *       - in: query
 *         name: minPrice
 *         schema:
 *           type: number
 *       - in: query
 *         name: maxPrice
 *         schema:
 *           type: number
 *     responses:
 *       200:
 *         description: Product list with pagination
 *         content:
 *           application/json:
 *             example:
 *               success: true
 *               message: Products retrieved successfully
 *               data:
 *                 - id: "123"
 *                   sku: LAPTOP-001
 *                   name: Gaming Laptop
 *                   category: Electronics
 *                   type: public
 *                   price: 1299.99
 *                   discountPrice: 1099.99
 *                   quantity: 50
 *                   createdAt: "2025-01-15T10:30:00.000Z"
 *                   updatedAt: "2025-01-15T10:30:00.000Z"
 *               pagination:
 *                 currentPage: 1
 *                 totalPages: 1
 *                 totalItems: 1
 *                 itemsPerPage: 10
 *                 hasNextPage: false
 *                 hasPreviousPage: false
 *       400:
 *         $ref: '#/components/responses/ValidationError'
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 */
router.get("/", authenticateRole, validate(listProductsQuerySchema, "query"), listProducts);

/**
 * @swagger
 * /api/products/stats:
 *   get:
 *     summary: Get product statistics
 *     tags: [Products]
 *     security:
 *       - userRole: []
 *     responses:
 *       200:
 *         description: Product statistics
 *         content:
 *           application/json:
 *             example:
 *               success: true
 *               message: Statistics retrieved successfully
 *               data:
 *                 totalProducts: 1
 *                 totalInventoryValue: 69999.5
 *                 totalDiscountedValue: 54999.5
 *                 averagePrice: 69999.5
 *                 outOfStockCount: 0
 *                 productsByCategory:
 *                   - category: Electronics
 *                     count: 1
 *                     totalValue: 69999.5
 *                 productsByType:
 *                   - type: public
 *                     count: 1
 *                     totalValue: 69999.5
 *                   - type: private
 *                     count: 0
 *                     totalValue: 0
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *       403:
 *         $ref: '#/components/responses/Forbidden'
 */
router.get("/stats", authenticateRole, authorizeRoles("admin"), getProductStats);

/**
 * @swagger
 * /api/products/{id}:
 *   get:
 *     summary: Get a product by id
 *     tags: [Products]
 *     security:
 *       - userRole: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     responses:
 *       200:
 *         description: Product found
 *         content:
 *           application/json:
 *             example:
 *               success: true
 *               message: Product retrieved successfully
 *               data:
 *                 id: "123"
 *                 sku: LAPTOP-001
 *                 name: Gaming Laptop
 *                 description: High-performance gaming laptop
 *                 category: Electronics
 *                 type: public
 *                 price: 1299.99
 *                 discountPrice: 1099.99
 *                 quantity: 50
 *                 createdAt: "2025-01-15T10:30:00.000Z"
 *                 updatedAt: "2025-01-15T10:30:00.000Z"
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *       404:
 *         $ref: '#/components/responses/NotFound'
 */
router.get("/:id", authenticateRole, validate(productIdParamSchema, "params"), getProductById);

/**
 * @swagger
 * /api/products/{id}:
 *   put:
 *     summary: Update a product
 *     tags: [Products]
 *     security:
 *       - userRole: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/ProductUpdateInput'
 *     responses:
 *       200:
 *         description: Product updated
 *         content:
 *           application/json:
 *             example:
 *               success: true
 *               message: Product updated successfully
 *               data:
 *                 id: "123"
 *                 sku: LAPTOP-001
 *                 name: Gaming Laptop
 *                 description: High-performance gaming laptop
 *                 category: Electronics
 *                 type: public
 *                 price: 1399.99
 *                 discountPrice: 1099.99
 *                 quantity: 45
 *                 createdAt: "2025-01-15T10:30:00.000Z"
 *                 updatedAt: "2025-01-15T11:45:00.000Z"
 *       400:
 *         $ref: '#/components/responses/ValidationError'
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *       403:
 *         $ref: '#/components/responses/Forbidden'
 *       404:
 *         $ref: '#/components/responses/NotFound'
 */
router.put(
  "/:id",
  authenticateRole,
  authorizeRoles("admin"),
  validate(productIdParamSchema, "params"),
  validate(updateProductSchema),
  updateProduct
);

/**
 * @swagger
 * /api/products/{id}:
 *   delete:
 *     summary: Delete a product
 *     tags: [Products]
 *     security:
 *       - userRole: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     responses:
 *       200:
 *         description: Product deleted
 *         content:
 *           application/json:
 *             example:
 *               success: true
 *               message: Product deleted successfully
 *               data:
 *                 id: "123"
 *                 sku: LAPTOP-001
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *       403:
 *         $ref: '#/components/responses/Forbidden'
 *       404:
 *         $ref: '#/components/responses/NotFound'
 */
router.delete(
  "/:id",
  authenticateRole,
  authorizeRoles("admin"),
  validate(productIdParamSchema, "params"),
  deleteProduct
);

export default router;
