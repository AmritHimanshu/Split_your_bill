import express, { type CookieOptions } from "express";

const router = express.Router();

const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const User = require("../model/userSchema");

// REGISTER
router.post("/api/register", async (req, res) => {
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
    const emailExist = await User.findOne({ email });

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

    const userRegister = await user.save();

    if (userRegister) {
      return res.status(200).json({
        message: "User registered successfully",
      });
    }
  } catch (error) {
    console.log("/register " + error);

    return res.status(503).json({
      error: "Internal Server Error",
    });
  }
});

// LOGIN
router.post("/api/login", async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(206).json({
      error: "Fill all the fields",
    });
  }

  try {
    const userExist = await User.findOne({ email });

    if (!userExist) {
      return res.status(400).json({
        error: "Invalid Credentials",
      });
    }

    const isMatch = await bcrypt.compare(password, userExist.password);

    if (!isMatch) {
      return res.status(400).json({
        error: "Invalid Credentials",
      });
    }

    const Token = await userExist.generateAuthToken();

    res.cookie("jwtoken", Token, {
      maxAge: 7 * 24 * 60 * 60 * 1000,
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
      path: "/",
    });

    const safeUser = await User.findById(userExist._id).select(
      "-password -tokens",
    );

    return res.status(200).json(safeUser);
  } catch (error) {
    console.log("/login " + error);

    return res.status(503).json({
      error: "Internal Server Error",
    });
  }
});

// LOGOUT
router.get("/api/logout", async (req, res) => {
  const token = req.cookies?.jwtoken;

  const cookieOptions: CookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
    path: "/",
  };

  try {
    if (token) {
      let decoded: any;

      try {
        decoded = jwt.verify(token, process.env.SECRET_KEY);
      } catch (error) {
        decoded = null;
      }

      if (decoded?._id) {
        await User.updateOne(
          { _id: decoded._id },
          {
            $pull: {
              tokens: { token },
            },
          },
        );
      }
    }

    res.clearCookie("jwtoken", cookieOptions);

    return res.status(200).json({
      message: "User Logout",
    });
  } catch (error) {
    console.log("/logout " + error);

    return res.status(503).json({
      error: "Internal Server Error",
    });
  }
});

module.exports = router;
