"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const app = (0, express_1.default)();
const cors = require("cors");
const cookieParser = require("cookie-parser");
const dotenv = require("dotenv");
dotenv.config({ path: "./src/.env" });
const port = process.env.PORT;
// Database connection
require("./db/conn");
// Middleware
app.use(cors({
    // origin: true, // Allow all origins for development; adjust in production,
    origin: "https://split-your-bill.vercel.app",
    credentials: true,
}));
app.use(express_1.default.json());
app.use(express_1.default.urlencoded({ extended: true }));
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
