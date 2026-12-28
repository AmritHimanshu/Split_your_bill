import { NextFunction, Request, Response } from "express";
import { Document } from "mongoose";

const jwt = require("jsonwebtoken");
const User = require("../model/userSchema");

interface AuthenticatedRequest extends Request {
  token?: string;
  rootUser?: Document;
  userID?: string;
}

interface JwtPayload {
  _id: string;
  exp?: number;
}

const authenticate = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
) => {
  const token = req.cookies?.jwtoken;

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

  let decoded: JwtPayload;

  try {
    decoded = jwt.verify(token, process.env.SECRET_KEY) as JwtPayload;

    if (!decoded?._id || !decoded.exp) {
      return res.status(401).json({
        error: "Unauthorized: Invalid token",
      });
    }
  } catch (error: any) {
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
    const rootUser = await User.findOne({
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
  } catch (error) {
    console.error("Authentication database error:", error);

    return res.status(503).json({
      error: "Unable to verify session. Please try again.",
    });
  }
};

module.exports = authenticate;
