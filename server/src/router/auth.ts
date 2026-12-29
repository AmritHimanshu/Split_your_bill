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
const Expense = require("../model/expenseSchema");

const parseAmountToCents = (
  value: unknown,
  allowZero: boolean = false,
): number | null => {
  if (typeof value !== "string" && typeof value !== "number") {
    return null;
  }

  const amountString = String(value).trim();

  // Allow only non-negative numbers with up to 2 decimal places.
  if (!/^\d+(\.\d{1,2})?$/.test(amountString)) {
    return null;
  }

  const amount = Number(amountString);

  if (!Number.isFinite(amount)) {
    return null;
  }

  if (allowZero ? amount < 0 : amount <= 0) {
    return null;
  }

  const amountInCents = Math.round(amount * 100);

  if (!Number.isSafeInteger(amountInCents)) {
    return null;
  }

  return amountInCents;
};

const updateMemberAmount = async (
  req: any,
  res: any,
  operation: "add" | "subtract",
) => {
  const { id } = req.params;
  const { selectedMember, inputAmount } = req.body || {};

  try {
    // 1. Validate IDs
    if (
      typeof id !== "string" ||
      !/^[0-9a-fA-F]{24}$/.test(id) ||
      typeof selectedMember !== "string" ||
      !/^[0-9a-fA-F]{24}$/.test(selectedMember)
    ) {
      return res.status(400).json({
        error: "Invalid bill or member ID",
      });
    }

    // 2. Validate amount
    const inputAmountCents = parseAmountToCents(inputAmount);

    if (inputAmountCents === null) {
      return res.status(400).json({
        error:
          "Please provide a valid positive amount with up to 2 decimal places",
      });
    }

    // Retry if another request updates the total concurrently.
    const MAX_RETRIES = 5;

    for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
      // 3. Read the latest bill belonging to this user
      const existingBill = await Bill.findOne({
        _id: id,
        createdBy: req.userID,
        "members._id": selectedMember,
      });

      if (!existingBill) {
        return res.status(404).json({
          error: "Bill not found or member does not belong to this bill",
        });
      }

      // 4. Find selected member
      const memberIndex = existingBill.members.findIndex(
        (member: { _id: string }) => member._id.toString() === selectedMember,
      );

      if (memberIndex === -1) {
        return res.status(404).json({
          error: "Member not found in the bill",
        });
      }

      // 5. Read and validate the current stored total
      const currentTotalStored = String(
        existingBill.members[memberIndex].totalSpends,
      );

      const currentTotalCents = parseAmountToCents(currentTotalStored, true);

      if (currentTotalCents === null) {
        return res.status(500).json({
          error: "Existing spending total is invalid",
        });
      }

      // 6. Calculate the new total
      let newTotalCents: number;

      if (operation === "add") {
        newTotalCents = currentTotalCents + inputAmountCents;
      } else {
        if (inputAmountCents > currentTotalCents) {
          return res.status(400).json({
            error: "Cannot subtract more than the current spending total",
          });
        }

        newTotalCents = currentTotalCents - inputAmountCents;
      }

      if (!Number.isSafeInteger(newTotalCents)) {
        return res.status(400).json({
          error: "Updated amount exceeds the allowed limit",
        });
      }

      const newTotalSpends = (newTotalCents / 100).toFixed(2);

      // 7. Atomic conditional update
      // Update only if the stored total is still the value we read.
      const updatedBill = await Bill.findOneAndUpdate(
        {
          _id: id,
          createdBy: req.userID,
          members: {
            $elemMatch: {
              _id: selectedMember,
              totalSpends: currentTotalStored,
            },
          },
        },
        {
          $set: {
            "members.$.totalSpends": newTotalSpends,
          },
        },
        {
          new: true,
        },
      );

      if (updatedBill) {
        return res.status(200).json(updatedBill);
      }

      // Another request changed the total.
      // Retry using the latest database value.
    }

    // 8. Too many concurrent update conflicts
    return res.status(409).json({
      error:
        "Unable to update spending due to concurrent changes. Please try again.",
    });
  } catch (error) {
    console.error(`/api/${operation}-amount:`, error);

    return res.status(503).json({
      error: "Internal Server Error",
    });
  }
};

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
  try {
    const { title, memberNames } = req.body || {};

    if (typeof title !== "string" || !title.trim()) {
      return res.status(400).json({
        error: "Please provide a valid bill title",
      });
    }

    if (!Array.isArray(memberNames) || memberNames.length === 0) {
      return res.status(400).json({
        error: "Please add at least one member",
      });
    }

    const normalizedMemberNames: string[] = [];

    for (let index = 0; index < memberNames.length; index++) {
      const memberName = memberNames[index];

      if (typeof memberName !== "string" || !memberName.trim()) {
        return res.status(400).json({
          error: `Please provide a valid name for member ${index + 1}`,
        });
      }

      normalizedMemberNames.push(memberName.trim());
    }

    const newBill = new Bill({
      title: title.trim(),
      members: normalizedMemberNames.map((memberName) => ({
        name: memberName,
      })),
      createdBy: req.userID,
    });

    const savedBill = await newBill.save();

    return res.status(200).json(savedBill);
  } catch (error) {
    console.error("/create-new-bill:", error);

    return res.status(503).json({
      error: "Internal Server Error",
    });
  }
});

router.put("/api/add-amount/:id", authenticate, async (req: any, res: any) => {
  return updateMemberAmount(req, res, "add");
});

router.put("/api/sub-amount/:id", authenticate, async (req: any, res: any) => {
  return updateMemberAmount(req, res, "subtract");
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

router.post(
  "/api/create-expense/:billId",
  authenticate,
  async (req: any, res) => {
    const { billId } = req.params;

    const {
      description,
      amount,
      paidBy,
      participantIds,
      splitType,
      customShares,
      expenseDate,
    } = req.body || {};

    try {
      // 1. Validate bill ID
      if (typeof billId !== "string" || !/^[0-9a-fA-F]{24}$/.test(billId)) {
        return res.status(400).json({
          error: "Invalid bill ID",
        });
      }

      // 2. Validate description
      if (
        typeof description !== "string" ||
        !description.trim() ||
        description.trim().length > 200
      ) {
        return res.status(400).json({
          error: "Please provide a valid expense description",
        });
      }

      // 3. Validate expense amount
      const amountPaise = parseAmountToCents(amount);

      if (amountPaise === null) {
        return res.status(400).json({
          error:
            "Please provide a valid positive amount with up to 2 decimal places",
        });
      }

      // 4. Validate payer ID
      if (typeof paidBy !== "string" || !/^[0-9a-fA-F]{24}$/.test(paidBy)) {
        return res.status(400).json({
          error: "Please select a valid payer",
        });
      }

      // 5. Validate participants
      if (
        !Array.isArray(participantIds) ||
        participantIds.length === 0 ||
        participantIds.some(
          (id: unknown) =>
            typeof id !== "string" || !/^[0-9a-fA-F]{24}$/.test(id),
        )
      ) {
        return res.status(400).json({
          error: "Please select at least one valid participant",
        });
      }

      const normalizedParticipantIds = participantIds.map((id: string) =>
        id.toLowerCase(),
      );

      if (
        new Set(normalizedParticipantIds).size !==
        normalizedParticipantIds.length
      ) {
        return res.status(400).json({
          error: "Duplicate participants are not allowed",
        });
      }

      // 6. Validate split type
      if (!["equal", "custom"].includes(splitType)) {
        return res.status(400).json({
          error: "Invalid split type",
        });
      }

      // 7. Validate expense date
      const parsedExpenseDate = new Date(expenseDate);

      if (
        typeof expenseDate !== "string" ||
        !expenseDate.trim() ||
        Number.isNaN(parsedExpenseDate.getTime())
      ) {
        return res.status(400).json({
          error: "Please provide a valid expense date",
        });
      }

      // 8. Find bill belonging to logged-in user
      const bill = await Bill.findOne({
        _id: billId,
        createdBy: req.userID,
      });

      if (!bill) {
        return res.status(404).json({
          error: "Bill not found",
        });
      }

      // 9. Find payer in bill members
      const payer = bill.members.find(
        (member: any) => member._id.toString() === paidBy,
      );

      if (!payer) {
        return res.status(400).json({
          error: "Selected payer does not belong to this bill",
        });
      }

      // 10. Find all participants in bill members
      const participants = normalizedParticipantIds.map((memberId: string) =>
        bill.members.find(
          (member: any) => member._id.toString().toLowerCase() === memberId,
        ),
      );

      if (participants.some((member: any) => !member)) {
        return res.status(400).json({
          error: "One or more participants do not belong to this bill",
        });
      }

      // 11. Calculate participant shares
      let calculatedShares: number[] = [];

      if (splitType === "equal") {
        const baseShare = Math.floor(amountPaise / participants.length);

        const remainder = amountPaise % participants.length;

        calculatedShares = participants.map(
          (_: any, index: number) => baseShare + (index < remainder ? 1 : 0),
        );
      } else {
        // Custom split validation
        if (
          !Array.isArray(customShares) ||
          customShares.length !== participants.length
        ) {
          return res.status(400).json({
            error: "Please provide a custom share for every participant",
          });
        }

        const customShareMap = new Map<string, number>();

        for (const share of customShares) {
          if (
            !share ||
            typeof share.memberId !== "string" ||
            !/^[0-9a-fA-F]{24}$/.test(share.memberId)
          ) {
            return res.status(400).json({
              error: "Invalid member ID in custom shares",
            });
          }

          const memberId = share.memberId.toLowerCase();

          if (customShareMap.has(memberId)) {
            return res.status(400).json({
              error: "Duplicate custom shares are not allowed",
            });
          }

          const sharePaise = parseAmountToCents(share.amount, true);

          if (sharePaise === null) {
            return res.status(400).json({
              error: "Please provide valid custom share amounts",
            });
          }

          customShareMap.set(memberId, sharePaise);
        }

        if (
          customShareMap.size !== normalizedParticipantIds.length ||
          normalizedParticipantIds.some((id: string) => !customShareMap.has(id))
        ) {
          return res.status(400).json({
            error: "Custom shares must match the selected participants",
          });
        }

        calculatedShares = normalizedParticipantIds.map(
          (id: string) => customShareMap.get(id)!,
        );

        const totalCustomShares = calculatedShares.reduce(
          (total, share) => total + share,
          0,
        );

        if (
          !Number.isSafeInteger(totalCustomShares) ||
          totalCustomShares !== amountPaise
        ) {
          return res.status(400).json({
            error: "Total custom shares must equal the expense amount",
          });
        }
      }

      // 12. Prepare expense participants using database names
      const expenseParticipants = participants.map(
        (member: any, index: number) => ({
          memberId: member._id,
          name: member.name,
          sharePaise: calculatedShares[index],
        }),
      );

      // 13. Create expense
      const newExpense = new Expense({
        billId: bill._id,
        description: description.trim(),
        amountPaise,
        paidBy: {
          memberId: payer._id,
          name: payer.name,
        },
        participants: expenseParticipants,
        splitType,
        expenseDate: parsedExpenseDate,
        createdBy: req.userID,
      });

      const savedExpense = await newExpense.save();

      return res.status(201).json({
        message: "Expense created successfully",
        expense: savedExpense,
      });
    } catch (error) {
      console.error("/api/create-expense:", error);

      return res.status(503).json({
        error: "Unable to create expense. Please try again.",
      });
    }
  },
);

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
