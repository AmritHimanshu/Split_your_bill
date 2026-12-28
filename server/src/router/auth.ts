import express, { type CookieOptions } from "express";
const router = express.Router();
const bcrypt = require("bcryptjs");
import cookieParser from "cookie-parser";
router.use(cookieParser());
const authenticate = require("../middleware/authenticate");
const mongoose = require("mongoose");
const { ObjectId } = mongoose.Types;
const jwt = require("jsonwebtoken");

const User = require("../model/userSchema");
const Bill = require("../model/billSchema");

router.post("/api/register", async (req, res) => {
  const { name, email, phone, password, cpassword } = req.body;
  const regex = /^[0-9]+$/;
  if (!name || !email || !phone || !password || !cpassword) {
    return res.status(206).json({ error: "Fill all the fields" });
  } else if (password !== cpassword) {
    return res.status(412).json({ error: "Password doesn't match" });
  } else if (password.length < 6) {
    return res
      .status(412)
      .json({ error: "Length of password must be of atleast 6" });
  } else if (phone.length < 10) {
    return res.status(412).json({ error: "Invalid Phone number" });
  } else if (!regex.test(phone)) {
    return res.status(412).json({ error: "Invalid Phone number" });
  }
  try {
    const emailExist = await User.findOne({ email: email });
    if (emailExist) {
      return res.status(422).json({ error: "Email id already registered" });
    }
    const user = new User({ name, email, phone, password });
    const userRegister = await user.save();
    if (userRegister) {
      return res.status(200).json({ message: "User registered successfully" });
    }
  } catch (error) {
    console.log("/register " + error);
    res.status(503).json({ error: "Internal Server Error" });
  }
});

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

router.post("/create-new-bill", authenticate, async (req: any, res) => {
  const { title, memberNames } = req.body;
  if (!title) return res.status(206).json({ error: "Fill all the fields" });
  memberNames.map((item: string, index: number) => {
    if (item === "")
      return res.status(206).json({ error: `Member ${index + 1} is empty` });
  });

  try {
    const newBill = new Bill({
      title: title,
      members: memberNames.map((memberName: string) => ({
        name: memberName,
      })),
      createdBy: req.userID,
    });

    const savedBill = await newBill.save();
    res.status(200).json(savedBill);
  } catch (error) {
    console.log("/created-new-bill  " + error);
    res.status(503).json({ error: "Internal Server Error" });
  }
});

router.put("/api/add-amount/:id", authenticate, async (req: any, res) => {
  const { id } = req.params;
  const { selectedMember, inputAmount } = req.body;

  if (!ObjectId.isValid(id) || !ObjectId.isValid(selectedMember)) {
    return res.status(400).json({ error: "Invalid ID format" });
  }

  try {
    const existingBill = await Bill.findOne({
      _id: id,
      createdBy: req.userID,
      "members._id": selectedMember,
    });

    if (!existingBill) {
      return res.status(404).json({ error: "Bill not found" });
    }

    const memberIndex = existingBill.members.findIndex(
      (member: { _id: string }) => member._id.toString() === selectedMember,
    );

    if (memberIndex === -1) {
      return res.status(404).json({
        error: "Member not found in the bill",
      });
    }

    const parsedTotalSpends = parseFloat(
      existingBill.members[memberIndex].totalSpends,
    );

    const inputAmountNumber = parseFloat(inputAmount);

    const newTotalSpends = (parsedTotalSpends + inputAmountNumber).toString();

    const bill = await Bill.findOneAndUpdate(
      {
        _id: id,
        createdBy: req.userID,
        "members._id": selectedMember,
      },
      {
        $set: {
          "members.$.totalSpends": newTotalSpends,
        },
      },
      { new: true },
    );

    if (!bill) {
      return res.status(404).json({ error: "Bill not found" });
    }

    return res.status(200).json(bill);
  } catch (error) {
    console.log("/addAmount " + error);

    return res.status(503).json({
      error: "Internal Server Error",
    });
  }
});

router.put("/api/sub-amount/:id", authenticate, async (req: any, res) => {
  const { id } = req.params;
  const { selectedMember, inputAmount } = req.body;

  if (!ObjectId.isValid(id) || !ObjectId.isValid(selectedMember)) {
    return res.status(400).json({ error: "Invalid ID format" });
  }

  try {
    const existingBill = await Bill.findOne({
      _id: id,
      createdBy: req.userID,
      "members._id": selectedMember,
    });

    if (!existingBill) {
      return res.status(404).json({ error: "Bill not found" });
    }

    const memberIndex = existingBill.members.findIndex(
      (member: { _id: string }) => member._id.toString() === selectedMember,
    );

    if (memberIndex === -1) {
      return res.status(404).json({
        error: "Member not found in the bill",
      });
    }

    const parsedTotalSpends = parseFloat(
      existingBill.members[memberIndex].totalSpends,
    );

    const inputAmountNumber = parseFloat(inputAmount);

    const newTotalSpends = (parsedTotalSpends - inputAmountNumber).toString();

    if (parseFloat(newTotalSpends) < 0) {
      return res.status(400).json({
        error: "Can't subtract this much amount",
      });
    }

    const bill = await Bill.findOneAndUpdate(
      {
        _id: id,
        createdBy: req.userID,
        "members._id": selectedMember,
      },
      {
        $set: {
          "members.$.totalSpends": newTotalSpends,
        },
      },
      { new: true },
    );

    if (!bill) {
      return res.status(404).json({ error: "Bill not found" });
    }

    return res.status(200).json(bill);
  } catch (error) {
    console.log("/subAmount " + error);

    return res.status(503).json({
      error: "Internal Server Error",
    });
  }
});

router.delete("/api/delete-bill/:id", authenticate, async (req: any, res) => {
  const { id } = req.params;

  if (!ObjectId.isValid(id)) {
    return res.status(400).json({
      error: "Invalid ID format",
    });
  }

  try {
    const bill = await Bill.findOne({
      _id: id,
      createdBy: req.userID,
    });

    if (!bill) {
      return res.status(404).json({
        error: "Bill not found",
      });
    }

    await bill.deleteOne();

    return res.status(200).json({
      message: "Post deleted successfully",
    });
  } catch (error) {
    console.log("/delete " + error);

    return res.status(503).json({
      error: "Internal Server Error",
    });
  }
});

router.get("/api/get-bills", authenticate, async (req: any, res) => {
  try {
    const bills = await Bill.find({ createdBy: req.userID })
      .select("-members")
      .sort("-date");
    res.status(200).json(bills);
  } catch (error) {
    console.log("/getBills " + error);
    res.status(503).json({ error: "Internal Server Error" });
  }
});

router.get("/:id/api/get-single-bill", authenticate, async (req: any, res) => {
  const { id } = req.params;

  if (!ObjectId.isValid(id)) {
    return res.status(400).json({
      error: "Invalid ID format",
    });
  }

  try {
    const bill = await Bill.findOne({
      _id: id,
      createdBy: req.userID,
    });

    if (!bill) {
      return res.status(404).json({
        error: "Bill not found",
      });
    }

    return res.status(200).json(bill);
  } catch (error) {
    console.log("/getsinglebill " + error);

    return res.status(503).json({
      error: "Internal Server Error",
    });
  }
});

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
              tokens: { token: token },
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

router.get("/", (req, res) => {
  res.json({ message: "Hello, TypeScript Node Express!" });
});

module.exports = router;
