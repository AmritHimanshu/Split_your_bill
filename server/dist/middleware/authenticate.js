"use strict";
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
Object.defineProperty(exports, "__esModule", { value: true });
const jwt = require("jsonwebtoken");
const User = require("../model/userSchema");
const authenticate = (req, res, next) => __awaiter(void 0, void 0, void 0, function* () {
    var _a;
    const token = (_a = req.cookies) === null || _a === void 0 ? void 0 : _a.jwtoken;
    if (!token) {
        return res.status(401).json({
            error: "Unauthorized: Please log in",
        });
    }
    if (!process.env.SECRET_KEY) {
        console.error("SECRET_KEY is not configured");
        return res.status(500).json({
            error: "Internal Server Error",
        });
    }
    let decoded;
    try {
        decoded = jwt.verify(token, process.env.SECRET_KEY);
        if (!(decoded === null || decoded === void 0 ? void 0 : decoded._id) || !decoded.exp) {
            return res.status(401).json({
                error: "Unauthorized: Invalid token",
            });
        }
    }
    catch (error) {
        if (error.name === "TokenExpiredError") {
            return res.status(401).json({
                error: "Unauthorized: Session expired. Please log in again.",
            });
        }
        if (error.name === "JsonWebTokenError") {
            return res.status(401).json({
                error: "Unauthorized: Invalid token",
            });
        }
        console.error("JWT verification error:", error);
        return res.status(401).json({
            error: "Unauthorized: Invalid token",
        });
    }
    try {
        const rootUser = yield User.findOne({
            _id: decoded._id,
            "tokens.token": token,
        });
        if (!rootUser) {
            return res.status(401).json({
                error: "Unauthorized: Session is no longer valid",
            });
        }
        req.token = token;
        req.rootUser = rootUser;
        req.userID = rootUser._id.toString();
        return next();
    }
    catch (error) {
        console.error("Authentication database error:", error);
        return res.status(503).json({
            error: "Unable to verify session. Please try again.",
        });
    }
});
module.exports = authenticate;
