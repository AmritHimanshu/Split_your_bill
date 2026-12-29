import express from "express";

const router = express.Router();

const mongoose = require("mongoose");
const { ObjectId } = mongoose.Types;

const authenticate = require("../middleware/authenticate");
const Bill = require("../model/billSchema");
const Expense = require("../model/expenseSchema");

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
      message: "Bill deleted successfully",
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
