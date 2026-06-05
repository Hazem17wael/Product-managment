import { z } from "zod";

const productTypeSchema = z.enum(["public", "private"]);

const priceSchema = z.number({ error: "Price is required" }).positive("Price must be greater than 0").multipleOf(0.01);
const discountPriceSchema = z
  .number({ error: "Discount price must be a number" })
  .nonnegative("Discount price must be greater than or equal to 0")
  .multipleOf(0.01);

const descriptionValueSchema = z
  .union([z.string().trim().max(1000), z.null()])
  .transform((value) => {
    if (value === null || value === "") {
      return null;
    }
    return value;
  });

export const createProductSchema = z
  .object({
    sku: z
      .string({ error: "SKU is required and must be 3-50 characters" })
      .trim()
      .min(3, "SKU is required and must be 3-50 characters")
      .max(50, "SKU is required and must be 3-50 characters")
      .regex(/^[A-Za-z0-9_-]+$/, "SKU can only contain letters, numbers, hyphen, and underscore"),
    name: z.string({ error: "Name is required" }).trim().min(3, "Name must be at least 3 characters long").max(200),
    description: descriptionValueSchema.optional().transform((value) => value ?? null),
    category: z.string({ error: "Category is required" }).trim().min(2, "Category is required").max(100),
    type: productTypeSchema,
    price: priceSchema,
    discountPrice: discountPriceSchema.nullable().optional(),
    quantity: z
      .number({ error: "Quantity is required" })
      .int("Quantity must be an integer")
      .min(0, "Quantity must be greater than or equal to 0")
  })
  .strict()
  .superRefine((data, ctx) => {
    if (data.discountPrice !== undefined && data.discountPrice !== null && data.discountPrice >= data.price) {
      ctx.addIssue({
        code: "custom",
        path: ["discountPrice"],
        message: "Discount price must be less than the original price"
      });
    }
  });

export const updateProductSchema = z
  .object({
    name: z.string({ error: "Name is required" }).trim().min(3, "Name must be at least 3 characters long").max(200).optional(),
    description: descriptionValueSchema.optional(),
    category: z.string({ error: "Category is required" }).trim().min(2, "Category is required").max(100).optional(),
    type: productTypeSchema.optional(),
    price: priceSchema.optional(),
    discountPrice: discountPriceSchema.nullable().optional(),
    quantity: z
      .number({ error: "Quantity is required" })
      .int("Quantity must be an integer")
      .min(0, "Quantity must be greater than or equal to 0")
      .optional()
  })
  .strict()
  .superRefine((data, ctx) => {
    if (Object.keys(data).length === 0) {
      ctx.addIssue({
        code: "custom",
        path: ["body"],
        message: "At least one field is required"
      });
    }

    if (
      data.price !== undefined &&
      data.discountPrice !== undefined &&
      data.discountPrice !== null &&
      data.discountPrice >= data.price
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["discountPrice"],
        message: "Discount price must be less than the original price"
      });
    }
  });

const queryDecimal = z.coerce.number().nonnegative().multipleOf(0.01);

export const listProductsQuerySchema = z
  .object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(10),
    category: z.string().trim().min(1).optional(),
    type: productTypeSchema.optional(),
    search: z.string().trim().min(1).optional(),
    sort: z.enum(["name", "price", "quantity", "createdAt"]).default("createdAt"),
    order: z.enum(["asc", "desc"]).default("asc"),
    minPrice: queryDecimal.optional(),
    maxPrice: queryDecimal.optional()
  })
  .strict()
  .superRefine((data, ctx) => {
    if (data.minPrice !== undefined && data.maxPrice !== undefined && data.minPrice > data.maxPrice) {
      ctx.addIssue({
        code: "custom",
        path: ["maxPrice"],
        message: "maxPrice must be greater than or equal to minPrice"
      });
    }
  });

export const productIdParamSchema = z.object({
  id: z.string().uuid()
});

export type CreateProductInput = z.infer<typeof createProductSchema>;
export type UpdateProductInput = z.infer<typeof updateProductSchema>;
export type ListProductsQuery = z.infer<typeof listProductsQuerySchema>;
export type ProductIdParams = z.infer<typeof productIdParamSchema>;
