import express from "express";

const app = express();

const cors = require("cors");
const cookieParser = require("cookie-parser");
const dotenv = require("dotenv");

dotenv.config({ path: "./src/.env" });

const port = process.env.PORT;

// Database connection
require("./db/conn");

// Middleware
app.use(
  cors({
    origin: true, // Allow all origins for development; adjust in production,
    // origin: "https://split-your-bill.vercel.app",
    credentials: true,
  }),
);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Cookie parser must run before routers.
app.use(cookieParser());

// Routers
app.use(require("./router/auth"));
app.use(require("./router/bill"));
app.use(require("./router/expense"));
app.use(require("./router/settlement"));

// Health check
app.get("/", (req, res) => {
  res.json({
    message: "Hello, TypeScript Node Express!",
  });
});

app.listen(port, () => {
  console.log(`Server is running on port ${port}`);
});
