import app from "./app";
import prisma from "./config/prisma";

const port = Number(process.env.PORT) || 3000;

const server = app.listen(port, () => {
  console.log(`Product Management API running on port ${port}`);
});

async function shutdown() {
  await prisma.$disconnect();
  server.close(() => {
    process.exit(0);
  });
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
