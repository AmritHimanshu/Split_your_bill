import express from "express";

const router = express.Router();

const mongoose = require("mongoose");
const { ObjectId } = mongoose.Types;

const authenticate = require("../middleware/authenticate");
const Bill = require("../model/billSchema");
const Expense = require("../model/expenseSchema");

const { parseRupeesToPaise } = require("../utils/amountUtils");

// ADD / SUBTRACT MEMBER AMOUNT
const updateMemberAmount = async (
  req: any,
  res: any,
  operation: "add" | "subtract",
) => {
  const { id } = req.params;
  const { selectedMember, inputAmount } = req.body || {};

  try {
    // Validate bill and member IDs.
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

    // Validate amount.
    const inputAmountPaise = parseRupeesToPaise(inputAmount);

    if (inputAmountPaise === null) {
      return res.status(400).json({
        error:
          "Please provide a valid positive amount with up to 2 decimal places",
      });
    }

    const MAX_RETRIES = 5;

    for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
      // Fetch the latest bill belonging to the logged-in user.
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

      const memberIndex = existingBill.members.findIndex(
        (member: { _id: string }) =>
          member._id.toString().toLowerCase() === selectedMember.toLowerCase(),
      );

      if (memberIndex === -1) {
        return res.status(404).json({
          error: "Member not found in the bill",
        });
      }

      // Read and validate the current stored total.
      const currentTotalStored = String(
        existingBill.members[memberIndex].totalSpends,
      );

      const currentTotalPaise = parseRupeesToPaise(currentTotalStored, true);

      if (currentTotalPaise === null) {
        return res.status(500).json({
          error: "Existing spending total is invalid",
        });
      }

      // Calculate the updated total.
      let newTotalPaise: number;

      if (operation === "add") {
        newTotalPaise = currentTotalPaise + inputAmountPaise;
      } else {
        if (inputAmountPaise > currentTotalPaise) {
          return res.status(400).json({
            error: "Cannot subtract more than the current spending total",
          });
        }

        newTotalPaise = currentTotalPaise - inputAmountPaise;
      }

      if (!Number.isSafeInteger(newTotalPaise)) {
        return res.status(400).json({
          error: "Updated amount exceeds the allowed limit",
        });
      }

      const newTotalSpends = (newTotalPaise / 100).toFixed(2);

      // Atomic conditional update.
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

      // Retry if another request updated the amount concurrently.
    }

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

// CREATE BILL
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

// ADD AMOUNT
router.put("/api/add-amount/:id", authenticate, async (req: any, res: any) => {
  return updateMemberAmount(req, res, "add");
});

// SUBTRACT AMOUNT
router.put("/api/sub-amount/:id", authenticate, async (req: any, res: any) => {
  return updateMemberAmount(req, res, "subtract");
});

// DELETE BILL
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

    // Delete expenses belonging to this bill to prevent orphan records.
    await Expense.deleteMany({
      billId: bill._id,
      createdBy: req.userID,
    });

    await bill.deleteOne();

    return res.status(200).json({
      message: "Post deleted successfully",
    });
  } catch (error) {
    console.error("/delete-bill:", error);

    return res.status(503).json({
      error: "Internal Server Error",
    });
  }
});

// GET ALL BILLS
router.get("/api/get-bills", authenticate, async (req: any, res) => {
  try {
    const bills = await Bill.find({
      createdBy: req.userID,
    })
      .select("-members")
      .sort("-date");

    return res.status(200).json(bills);
  } catch (error) {
    console.error("/get-bills:", error);

    return res.status(503).json({
      error: "Internal Server Error",
    });
  }
});

// GET SINGLE BILL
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
    console.error("/get-single-bill:", error);

    return res.status(503).json({
      error: "Internal Server Error",
    });
  }
});

module.exports = router;
