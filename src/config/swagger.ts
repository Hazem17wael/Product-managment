import swaggerJSDoc from "swagger-jsdoc";

const swaggerSpec = swaggerJSDoc({
  definition: {
    openapi: "3.0.0",
    info: {
      title: "Product Management API",
      version: "1.0.0",
      description: "REST API for managing products with role-based access control"
    },
    servers: [
      {
        url: "http://localhost:3000",
        description: "Local server"
      }
    ],
    components: {
      securitySchemes: {
        userRole: {
          type: "apiKey",
          in: "header",
          name: "X-User-Role"
        }
      }
    }
  },
  apis: ["src/routes/*.ts", "dist/routes/*.js"]
});

export default swaggerSpec;
