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

    const product = await prisma.product.create({
      data: {
        ...body,
        discountPrice: body.discountPrice ?? null
      }
    });

    console.info(`Product created successfully: ${product.sku}`);

    return sendSuccess(res, 201, "Product created successfully", formatProduct(product));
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
      filters.push({ type: query.type });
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

    let totalItems: number;
    let products;

    if (query.search) {
      const search = query.search.toLowerCase();
      const allProducts = await prisma.product.findMany({ where, orderBy });
      const matchedProducts = allProducts.filter((product) => {
        return (
          product.name.toLowerCase().includes(search) ||
          Boolean(product.description?.toLowerCase().includes(search))
        );
      });

      totalItems = matchedProducts.length;
      products = matchedProducts.slice(skip, skip + query.limit);
    } else {
      [totalItems, products] = await Promise.all([
        prisma.product.count({ where }),
        prisma.product.findMany({
          where,
          skip,
          take: query.limit,
          orderBy
        })
      ]);
    }

    const totalPages = Math.max(1, Math.ceil(totalItems / query.limit));
    const listData = products.map((product) => {
      const { description: _description, ...data } = formatProduct(product);
      return data;
    });

    console.info(`Products retrieved successfully: page ${query.page}`);

    return sendSuccess(res, 200, "Products retrieved successfully", listData, {
      currentPage: query.page,
      totalPages,
      totalItems,
      itemsPerPage: query.limit,
      hasNextPage: query.page < totalPages,
      hasPreviousPage: query.page > 1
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
      throw new ApiError(404, "NOT_FOUND", "Product not found", { resource: "Product", id });
    }

    console.info(`Product retrieved successfully: ${product.sku}`);

    return sendSuccess(res, 200, "Product retrieved successfully", formatProduct(product));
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
      throw new ApiError(404, "NOT_FOUND", "Product not found", { resource: "Product", id });
    }

    const nextPrice = body.price !== undefined ? body.price : Number(product.price);
    let nextDiscountPrice = product.discountPrice === null ? null : Number(product.discountPrice);

    if (Object.prototype.hasOwnProperty.call(body, "discountPrice")) {
      nextDiscountPrice = body.discountPrice ?? null;
    }

    // Needed when only discountPrice is sent; Zod cannot compare against the stored price.
    if (nextDiscountPrice !== null && nextDiscountPrice >= nextPrice) {
      throw new ApiError(400, "VALIDATION_ERROR", "Validation failed", [
        { field: "discountPrice", message: "Discount price must be less than the original price" }
      ]);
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

    console.info(`Product updated successfully: ${updatedProduct.sku}`);

    return sendSuccess(res, 200, "Product updated successfully", formatProduct(updatedProduct));
  } catch (error) {
    return next(error);
  }
}

export async function deleteProduct(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = req.params as ProductIdParams;
    const product = await prisma.product.findUnique({ where: { id } });

    if (!product) {
      throw new ApiError(404, "NOT_FOUND", "Product not found", { resource: "Product", id });
    }

    await prisma.product.delete({ where: { id } });

    console.info(`Product deleted successfully: ${product.sku}`);

    return sendSuccess(res, 200, "Product deleted successfully", {
      id: product.id,
      sku: product.sku
    });
  } catch (error) {
    return next(error);
  }
}

export async function getProductStats(_req: Request, res: Response, next: NextFunction) {
  try {
    const products = await prisma.product.findMany({
      select: {
        category: true,
        type: true,
        price: true,
        discountPrice: true,
        quantity: true
      }
    });

    const categoryStats = new Map<string, { count: number; totalValue: Prisma.Decimal }>();
    const typeStats = new Map<ProductType, { count: number; totalValue: Prisma.Decimal }>([
      ["public", { count: 0, totalValue: new Prisma.Decimal(0) }],
      ["private", { count: 0, totalValue: new Prisma.Decimal(0) }]
    ]);
    let totalInventoryValue = new Prisma.Decimal(0);
    let totalDiscountedValue = new Prisma.Decimal(0);
    let outOfStockCount = 0;

    for (const product of products) {
      const productInventoryValue = product.price.mul(product.quantity);
      totalInventoryValue = totalInventoryValue.plus(productInventoryValue);

      if (product.discountPrice !== null) {
        totalDiscountedValue = totalDiscountedValue.plus(product.discountPrice.mul(product.quantity));
      }

      if (product.quantity === 0) {
        outOfStockCount += 1;
      }

      const category = categoryStats.get(product.category) ?? {
        count: 0,
        totalValue: new Prisma.Decimal(0)
      };
      category.count += 1;
      category.totalValue = category.totalValue.plus(productInventoryValue);
      categoryStats.set(product.category, category);

      const type = typeStats.get(product.type) ?? {
        count: 0,
        totalValue: new Prisma.Decimal(0)
      };
      type.count += 1;
      type.totalValue = type.totalValue.plus(productInventoryValue);
      typeStats.set(product.type, type);
    }

    const totalProducts = products.length;
    const averagePrice = totalProducts === 0 ? 0 : totalInventoryValue.div(totalProducts).toNumber();

    console.info("Statistics retrieved successfully");

    return sendSuccess(res, 200, "Statistics retrieved successfully", {
      totalProducts,
      totalInventoryValue: roundMoney(totalInventoryValue.toNumber()),
      totalDiscountedValue: roundMoney(totalDiscountedValue.toNumber()),
      averagePrice: roundMoney(averagePrice),
      outOfStockCount,
      productsByCategory: Array.from(categoryStats, ([category, stats]) => ({
        category,
        count: stats.count,
        totalValue: roundMoney(stats.totalValue.toNumber())
      })),
      productsByType: Array.from(typeStats, ([type, stats]) => ({
        type,
        count: stats.count,
        totalValue: roundMoney(stats.totalValue.toNumber())
      }))
    });
  } catch (error) {
    return next(error);
  }
}
