const swaggerJsdoc = require("swagger-jsdoc");

const options = {
  definition: {
    openapi: "3.0.0",
    info: {
      title: "MediCare Hospital Management API",
      version: "1.0.0",
      description:
        "Professional REST API for MediCare Hospital Management System",
    },
    servers: [
      {
        url: "http://localhost:5000",
        description: "Development Server",
      },
    ],
    components: {
  securitySchemes: {
    cookieAuth: {
      type: "apiKey",
      in: "cookie",
      name: "accessToken",
    },
  },
  components: {
  securitySchemes: {
    cookieAuth: {
      type: "apiKey",
      in: "cookie",
      name: "accessToken",
      description: "JWT access token stored in an HTTP-only cookie",
    },
  },
},
},
  },

  apis: [
    "./routes/*.js",
  ],
};

const swaggerSpec = swaggerJsdoc(options);

module.exports = swaggerSpec;