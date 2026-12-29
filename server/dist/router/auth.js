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
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const router = express_1.default.Router();
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../model/userSchema");
// REGISTER
router.post("/api/register", (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    const { name, email, phone, password, cpassword } = req.body;
    const regex = /^[0-9]+$/;
    if (!name || !email || !phone || !password || !cpassword) {
        return res.status(206).json({ error: "Fill all the fields" });
    }
    if (password !== cpassword) {
        return res.status(412).json({ error: "Password doesn't match" });
    }
    if (password.length < 6) {
        return res
            .status(412)
            .json({ error: "Length of password must be of atleast 6" });
    }
    if (phone.length < 10 || !regex.test(phone)) {
        return res.status(412).json({ error: "Invalid Phone number" });
    }
    try {
        const emailExist = yield User.findOne({ email });
        if (emailExist) {
            return res.status(422).json({
                error: "Email id already registered",
            });
        }
        const user = new User({
            name,
            email,
            phone,
            password,
        });
        const userRegister = yield user.save();
        if (userRegister) {
            return res.status(200).json({
                message: "User registered successfully",
            });
        }
    }
    catch (error) {
        console.log("/register " + error);
        return res.status(503).json({
            error: "Internal Server Error",
        });
    }
}));
// LOGIN
router.post("/api/login", (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    const { email, password } = req.body;
    if (!email || !password) {
        return res.status(206).json({
            error: "Fill all the fields",
        });
    }
    try {
        const userExist = yield User.findOne({ email });
        if (!userExist) {
            return res.status(400).json({
                error: "Invalid Credentials",
            });
        }
        const isMatch = yield bcrypt.compare(password, userExist.password);
        if (!isMatch) {
            return res.status(400).json({
                error: "Invalid Credentials",
            });
        }
        const Token = yield userExist.generateAuthToken();
        res.cookie("jwtoken", Token, {
            maxAge: 7 * 24 * 60 * 60 * 1000,
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
            path: "/",
        });
        const safeUser = yield User.findById(userExist._id).select("-password -tokens");
        return res.status(200).json(safeUser);
    }
    catch (error) {
        console.log("/login " + error);
        return res.status(503).json({
            error: "Internal Server Error",
        });
    }
}));
// LOGOUT
router.get("/api/logout", (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    var _a;
    const token = (_a = req.cookies) === null || _a === void 0 ? void 0 : _a.jwtoken;
    const cookieOptions = {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
        path: "/",
    };
    try {
        if (token) {
            let decoded;
            try {
                decoded = jwt.verify(token, process.env.SECRET_KEY);
            }
            catch (error) {
                decoded = null;
            }
            if (decoded === null || decoded === void 0 ? void 0 : decoded._id) {
                yield User.updateOne({ _id: decoded._id }, {
                    $pull: {
                        tokens: { token },
                    },
                });
            }
        }
        res.clearCookie("jwtoken", cookieOptions);
        return res.status(200).json({
            message: "User Logout",
        });
    }
    catch (error) {
        console.log("/logout " + error);
        return res.status(503).json({
            error: "Internal Server Error",
        });
    }
}));
module.exports = router;
