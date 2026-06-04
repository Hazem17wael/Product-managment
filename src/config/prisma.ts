import { PrismaClient } from "@prisma/client";

// Toggle database query logging in development mode
const isDev = process.env.NODE_ENV === "development";
const prisma = new PrismaClient({
  log: isDev ? ["query", "info", "warn", "error"] : ["error", "warn"],
});

export default prisma;
