import { NextFunction, Request, Response } from "express";
import { Prisma, ProductType } from "@prisma/client";
import prisma from "../config/prisma";
import { ApiError } from "../utils/apiError";
import { formatProduct } from "../utils/formatProduct";
import { sendSuccess } from "../utils/response";
import { CreateProductInput, ListProductsQuery, ProductIdParams, UpdateProductInput } from "../validators/product.validator";

const roundMoney = (value: number) => Number(value.toFixed(2));

export async function createProduct(req: Request, res: Response, next: NextFunction) {
  try {
    const body = req.body as CreateProductInput;

    const existingSku = await prisma.product.findUnique({
      where: { sku: body.sku }
    });

    if (existingSku) {
      throw new ApiError(409, "DUPLICATE_SKU", "Product SKU already exists");
    }

    const product = await prisma.product.create({
      data: {
        sku: body.sku,
        name: body.name,
        description: body.description,
        category: body.category,
        type: body.type,
        price: body.price,
        discountPrice: body.discountPrice ?? null,
        quantity: body.quantity
      }
    });

    return sendSuccess(res, 201, "Product created successfully", { product: formatProduct(product) });
  } catch (error) {
    return next(error);
  }
}

export async function listProducts(req: Request, res: Response, next: NextFunction) {
  try {
    const query = req.query as unknown as ListProductsQuery;
    const where: Prisma.ProductWhereInput = {};

    const filters: Prisma.ProductWhereInput[] = [];

    if (req.userRole === "user") {
      filters.push({ type: "public" });
    }

    if (query.category) {
      filters.push({ category: query.category });
    }

    if (query.type) {
      filters.push({ type: query.type as ProductType });
    }

    if (query.search) {
      filters.push({
        OR: [
          { name: { contains: query.search } },
          { description: { contains: query.search } }
        ]
      });
    }

    if (query.minPrice !== undefined || query.maxPrice !== undefined) {
      filters.push({
        price: {
          gte: query.minPrice,
          lte: query.maxPrice
        }
      });
    }

    if (filters.length > 0) {
      where.AND = filters;
    }

    const skip = (query.page - 1) * query.limit;
    const orderBy = { [query.sort]: query.order } as Prisma.ProductOrderByWithRelationInput;

    const [totalItems, products] = await Promise.all([
      prisma.product.count({ where }),
      prisma.product.findMany({
        where,
        skip,
        take: query.limit,
        orderBy
      })
    ]);

    const totalPages = Math.max(1, Math.ceil(totalItems / query.limit));

    return sendSuccess(res, 200, "Products fetched successfully", {
      products: products.map(formatProduct),
      pagination: {
        currentPage: query.page,
        totalPages,
        totalItems,
        itemsPerPage: query.limit,
        hasNextPage: query.page < totalPages,
        hasPreviousPage: query.page > 1
      }
    });
  } catch (error) {
    return next(error);
  }
}

export async function getProductById(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = req.params as ProductIdParams;
    const where: Prisma.ProductWhereInput = { id };

    if (req.userRole === "user") {
      where.type = "public";
    }

    const product = await prisma.product.findFirst({ where });

    if (!product) {
      throw new ApiError(404, "NOT_FOUND", "Product not found");
    }

    return sendSuccess(res, 200, "Product fetched successfully", { product: formatProduct(product) });
  } catch (error) {
    return next(error);
  }
}

export async function updateProduct(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = req.params as ProductIdParams;
    const body = req.body as UpdateProductInput;

    const product = await prisma.product.findUnique({ where: { id } });

    if (!product) {
      throw new ApiError(404, "NOT_FOUND", "Product not found");
    }

    const nextPrice = body.price !== undefined ? body.price : Number(product.price);
    let nextDiscountPrice = product.discountPrice === null ? null : Number(product.discountPrice);

    if (Object.prototype.hasOwnProperty.call(body, "discountPrice")) {
      nextDiscountPrice = body.discountPrice ?? null;
    }

    if (nextDiscountPrice !== null && nextDiscountPrice >= nextPrice) {
      throw new ApiError(400, "VALIDATION_ERROR", "Validation failed", {
        issues: [
          {
            field: "discountPrice",
            message: "discountPrice must be less than price"
          }
        ]
      });
    }

    const data: Prisma.ProductUpdateInput = {};

    if (body.name !== undefined) data.name = body.name;
    if (body.description !== undefined) data.description = body.description;
    if (body.category !== undefined) data.category = body.category;
    if (body.type !== undefined) data.type = body.type;
    if (body.price !== undefined) data.price = body.price;
    if (Object.prototype.hasOwnProperty.call(body, "discountPrice")) data.discountPrice = body.discountPrice ?? null;
    if (body.quantity !== undefined) data.quantity = body.quantity;

    const updatedProduct = await prisma.product.update({
      where: { id },
      data
    });

    return sendSuccess(res, 200, "Product updated successfully", { product: formatProduct(updatedProduct) });
  } catch (error) {
    return next(error);
  }
}

export async function deleteProduct(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = req.params as ProductIdParams;
    const product = await prisma.product.findUnique({ where: { id } });

    if (!product) {
      throw new ApiError(404, "NOT_FOUND", "Product not found");
    }

    const deleted = await prisma.product.delete({ where: { id } });

    return sendSuccess(res, 200, "Product deleted successfully", {
      id: deleted.id,
      sku: deleted.sku
    });
  } catch (error) {
    return next(error);
  }
}

export async function getProductStats(_req: Request, res: Response, next: NextFunction) {
  try {
    const [
      totalProducts,
      aggregations,
      outOfStockCount,
      categoryGroups,
      typeGroups,
      rawSums
    ] = await Promise.all([
      prisma.product.count(),
      prisma.product.aggregate({
        _avg: {
          price: true
        }
      }),
      prisma.product.count({
        where: { quantity: 0 }
      }),
      prisma.product.groupBy({
        by: ["category"],
        _count: {
          id: true
        }
      }),
      prisma.product.groupBy({
        by: ["type"],
        _count: {
          id: true
        }
      }),
      prisma.$queryRaw<Array<{ totalInventoryValue: unknown; totalDiscountedValue: unknown }>>`
        SELECT 
          SUM(price * quantity) as totalInventoryValue,
          SUM(CASE WHEN discountPrice IS NOT NULL THEN discountPrice * quantity ELSE 0 END) as totalDiscountedValue
        FROM Product
      `
    ]);

    const totalInventoryValue = Number(rawSums[0]?.totalInventoryValue ?? 0);
    const totalDiscountedValue = Number(rawSums[0]?.totalDiscountedValue ?? 0);
    const averagePrice = Number(aggregations._avg.price ?? 0);

    const productsByCategory: Record<string, number> = {};
    for (const group of categoryGroups) {
      productsByCategory[group.category] = group._count.id;
    }

    const productsByType: Record<ProductType, number> = {
      public: 0,
      private: 0
    };
    for (const group of typeGroups) {
      productsByType[group.type] = group._count.id;
    }

    return sendSuccess(res, 200, "Product stats fetched successfully", {
      totalProducts,
      totalInventoryValue: roundMoney(totalInventoryValue),
      totalDiscountedValue: roundMoney(totalDiscountedValue),
      averagePrice: roundMoney(averagePrice),
      outOfStockCount,
      productsByCategory,
      productsByType
    });
  } catch (error) {
    return next(error);
  }
}
