import { Product } from "@prisma/client";

export function formatProduct(product: Product) {
  return {
    id: product.id,
    sku: product.sku,
    name: product.name,
    description: product.description,
    category: product.category,
    type: product.type,
    price: Number(product.price),
    discountPrice: product.discountPrice === null ? null : Number(product.discountPrice),
    quantity: product.quantity,
    createdAt: product.createdAt,
    updatedAt: product.updatedAt
  };
}
