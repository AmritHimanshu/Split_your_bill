import express from "express";

const router = express.Router();

const authenticate = require("../middleware/authenticate");

const Bill = require("../model/billSchema");
const Settlement = require("../model/settlementSchema");

const { parseRupeesToPaise } = require("../utils/amountUtils");

// CREATE SETTLEMENT
router.post(
  "/api/create-settlement/:billId",
  authenticate,
  async (req: any, res) => {
    const { billId } = req.params;

    const { fromMemberId, toMemberId, amount, note, settlementDate } =
      req.body || {};

    try {
      // 1. Validate bill ID.
      if (typeof billId !== "string" || !/^[0-9a-fA-F]{24}$/.test(billId)) {
        return res.status(400).json({
          error: "Invalid bill ID",
        });
      }

      // 2. Validate sender ID.
      if (
        typeof fromMemberId !== "string" ||
        !/^[0-9a-fA-F]{24}$/.test(fromMemberId)
      ) {
        return res.status(400).json({
          error: "Please select a valid paying member",
        });
      }

      // 3. Validate receiver ID.
      if (
        typeof toMemberId !== "string" ||
        !/^[0-9a-fA-F]{24}$/.test(toMemberId)
      ) {
        return res.status(400).json({
          error: "Please select a valid receiving member",
        });
      }

      const normalizedFromMemberId = fromMemberId.toLowerCase();
      const normalizedToMemberId = toMemberId.toLowerCase();

      // 4. Prevent self-settlement.
      if (normalizedFromMemberId === normalizedToMemberId) {
        return res.status(400).json({
          error: "A member cannot settle a payment with themselves",
        });
      }

      // 5. Validate amount.
      const amountPaise = parseRupeesToPaise(amount);

      if (amountPaise === null) {
        return res.status(400).json({
          error:
            "Please provide a valid positive amount with up to 2 decimal places",
        });
      }

      // 6. Validate optional note.
      if (
        note !== undefined &&
        (typeof note !== "string" || note.trim().length > 300)
      ) {
        return res.status(400).json({
          error: "Settlement note must not exceed 300 characters",
        });
      }

      // 7. Validate optional settlement date.
      let parsedSettlementDate: Date | undefined;

      if (settlementDate !== undefined) {
        if (typeof settlementDate !== "string" || !settlementDate.trim()) {
          return res.status(400).json({
            error: "Please provide a valid settlement date",
          });
        }

        parsedSettlementDate = new Date(settlementDate);

        if (Number.isNaN(parsedSettlementDate.getTime())) {
          return res.status(400).json({
            error: "Please provide a valid settlement date",
          });
        }
      }

      // 8. Find bill belonging to the logged-in user.
      const bill = await Bill.findOne({
        _id: billId,
        createdBy: req.userID,
      });

      if (!bill) {
        return res.status(404).json({
          error: "Bill not found",
        });
      }

      // 9. Find sender in bill members.
      const fromMember = bill.members.find(
        (member: any) =>
          member._id.toString().toLowerCase() === normalizedFromMemberId,
      );

      if (!fromMember) {
        return res.status(400).json({
          error: "Paying member does not belong to this bill",
        });
      }

      // 10. Find receiver in bill members.
      const toMember = bill.members.find(
        (member: any) =>
          member._id.toString().toLowerCase() === normalizedToMemberId,
      );

      if (!toMember) {
        return res.status(400).json({
          error: "Receiving member does not belong to this bill",
        });
      }

      // 11. Create settlement.
      const newSettlement = new Settlement({
        billId: bill._id,

        fromMemberId: fromMember._id,
        fromMemberName: fromMember.name,

        toMemberId: toMember._id,
        toMemberName: toMember.name,

        amountPaise,

        status: "pending",

        note: note?.trim() || "",

        ...(parsedSettlementDate && {
          settlementDate: parsedSettlementDate,
        }),

        createdBy: req.userID,
      });

      // 12. Save settlement.
      const savedSettlement = await newSettlement.save();

      return res.status(201).json({
        message: "Settlement created successfully",
        settlement: savedSettlement,
      });
    } catch (error) {
      console.error("/api/create-settlement:", error);

      return res.status(503).json({
        error: "Unable to create settlement. Please try again.",
      });
    }
  },
);

// GET ALL SETTLEMENTS OF A BILL
router.get(
  "/api/get-settlements/:billId",
  authenticate,
  async (req: any, res) => {
    const { billId } = req.params;

    try {
      // 1. Validate bill ID.
      if (typeof billId !== "string" || !/^[0-9a-fA-F]{24}$/.test(billId)) {
        return res.status(400).json({
          error: "Invalid bill ID",
        });
      }

      // 2. Verify bill ownership.
      const bill = await Bill.findOne({
        _id: billId,
        createdBy: req.userID,
      });

      if (!bill) {
        return res.status(404).json({
          error: "Bill not found",
        });
      }

      // 3. Retrieve settlements belonging to this bill.
      const settlements = await Settlement.find({
        billId: bill._id,
        createdBy: req.userID,
      }).sort({
        settlementDate: -1,
        createdAt: -1,
      });

      // 4. Return settlement history.
      return res.status(200).json({
        message: "Settlements retrieved successfully",
        count: settlements.length,
        settlements,
      });
    } catch (error) {
      console.error("/api/get-settlements:", error);

      return res.status(503).json({
        error: "Unable to retrieve settlements. Please try again.",
      });
    }
  },
);

module.exports = router;
