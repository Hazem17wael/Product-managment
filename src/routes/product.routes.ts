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
 *       401:
 *         description: Missing or invalid role
 *       403:
 *         description: Admin access required
 *       409:
 *         description: Duplicate SKU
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
 *           default: desc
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
 *       403:
 *         description: Admin access required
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
 *       404:
 *         description: Product not found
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
 *             $ref: '#/components/schemas/ProductInput'
 *     responses:
 *       200:
 *         description: Product updated
 *       403:
 *         description: Admin access required
 *       404:
 *         description: Product not found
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
 *       403:
 *         description: Admin access required
 *       404:
 *         description: Product not found
 */
router.delete(
  "/:id",
  authenticateRole,
  authorizeRoles("admin"),
  validate(productIdParamSchema, "params"),
  deleteProduct
);

export default router;
