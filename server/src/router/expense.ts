import express from "express";

const router = express.Router();

const authenticate = require("../middleware/authenticate");

const Bill = require("../model/billSchema");
const Expense = require("../model/expenseSchema");
const { EXPENSE_CATEGORIES } = require("../model/expenseSchema");

const { parseRupeesToPaise } = require("../utils/amountUtils");

// CREATE EXPENSE
router.post(
  "/api/create-expense/:billId",
  authenticate,
  async (req: any, res) => {
    const { billId } = req.params;

    const {
      description,
      category,
      amount,
      paidBy,
      participantIds,
      splitType,
      customShares,
      expenseDate,
    } = req.body || {};

    try {
      // 1. Validate bill ID.
      if (typeof billId !== "string" || !/^[0-9a-fA-F]{24}$/.test(billId)) {
        return res.status(400).json({
          error: "Invalid bill ID",
        });
      }

      // 2. Validate description.
      if (
        typeof description !== "string" ||
        !description.trim() ||
        description.trim().length > 200
      ) {
        return res.status(400).json({
          error: "Please provide a valid expense description",
        });
      }

      // 3. Validate expense category.
      const normalizedCategory = category ?? "Other";

      if (
        typeof normalizedCategory !== "string" ||
        !EXPENSE_CATEGORIES.includes(normalizedCategory)
      ) {
        return res.status(400).json({
          error: "Please provide a valid expense category",
        });
      }

      // 4. Validate amount.
      const amountPaise = parseRupeesToPaise(amount);

      if (amountPaise === null) {
        return res.status(400).json({
          error:
            "Please provide a valid positive amount with up to 2 decimal places",
        });
      }

      // 5. Validate payer ID.
      if (typeof paidBy !== "string" || !/^[0-9a-fA-F]{24}$/.test(paidBy)) {
        return res.status(400).json({
          error: "Please select a valid payer",
        });
      }

      // 6. Validate participant IDs.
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

      // 7. Validate split type.
      if (splitType !== "equal" && splitType !== "custom") {
        return res.status(400).json({
          error: "Invalid split type",
        });
      }

      // 8. Validate expense date.
      if (typeof expenseDate !== "string" || !expenseDate.trim()) {
        return res.status(400).json({
          error: "Please provide a valid expense date",
        });
      }

      const parsedExpenseDate = new Date(expenseDate);

      if (Number.isNaN(parsedExpenseDate.getTime())) {
        return res.status(400).json({
          error: "Please provide a valid expense date",
        });
      }

      // 9. Find the bill belonging to the logged-in user.
      const bill = await Bill.findOne({
        _id: billId,
        createdBy: req.userID,
      });

      if (!bill) {
        return res.status(404).json({
          error: "Bill not found",
        });
      }

      // 10. Find payer in bill members.
      const normalizedPaidBy = paidBy.toLowerCase();

      const payer = bill.members.find(
        (member: any) =>
          member._id.toString().toLowerCase() === normalizedPaidBy,
      );

      if (!payer) {
        return res.status(400).json({
          error: "Selected payer does not belong to this bill",
        });
      }

      // 11. Find all participants in bill members.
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

      // 12. Calculate participant shares.
      let calculatedShares: number[] = [];

      if (splitType === "equal") {
        const baseShare = Math.floor(amountPaise / participants.length);

        const remainder = amountPaise % participants.length;

        calculatedShares = participants.map(
          (_: any, index: number) => baseShare + (index < remainder ? 1 : 0),
        );
      } else {
        // Validate custom shares.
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

          const sharePaise = parseRupeesToPaise(share.amount, true);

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

      // 13. Prepare participants using names stored in the bill.
      const expenseParticipants = participants.map(
        (member: any, index: number) => ({
          memberId: member._id,
          name: member.name,
          sharePaise: calculatedShares[index],
        }),
      );

      // 14. Create expense.
      const newExpense = new Expense({
        billId: bill._id,
        description: description.trim(),
        category: normalizedCategory,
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

// GET ALL EXPENSES OF A BILL
router.get("/api/get-expenses/:billId", authenticate, async (req: any, res) => {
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

    // 3. Retrieve all expenses belonging to this bill.
    const expenses = await Expense.find({
      billId: bill._id,
      createdBy: req.userID,
    }).sort({
      expenseDate: -1,
      createdAt: -1,
    });

    // 4. Return expenses.
    return res.status(200).json({
      message: "Expenses retrieved successfully",
      count: expenses.length,
      expenses,
    });
  } catch (error) {
    console.error("/api/get-expenses:", error);

    return res.status(503).json({
      error: "Unable to retrieve expenses. Please try again.",
    });
  }
});

// GET SINGLE EXPENSE
router.get(
  "/api/get-single-expense/:expenseId",
  authenticate,
  async (req: any, res) => {
    const { expenseId } = req.params;

    try {
      // 1. Validate expense ID.
      if (
        typeof expenseId !== "string" ||
        !/^[0-9a-fA-F]{24}$/.test(expenseId)
      ) {
        return res.status(400).json({
          error: "Invalid expense ID",
        });
      }

      // 2. Find expense belonging to the logged-in user.
      const expense = await Expense.findOne({
        _id: expenseId,
        createdBy: req.userID,
      });

      // 3. Handle expense not found.
      if (!expense) {
        return res.status(404).json({
          error: "Expense not found",
        });
      }

      // 4. Return expense details.
      return res.status(200).json({
        expense,
      });
    } catch (error) {
      console.error("/api/get-single-expense:", error);

      return res.status(503).json({
        error: "Unable to fetch expense. Please try again.",
      });
    }
  },
);

// UPDATE EXPENSE
router.put(
  "/api/update-expense/:expenseId",
  authenticate,
  async (req: any, res) => {
    const { expenseId } = req.params;

    const {
      description,
      category,
      amount,
      paidBy,
      participantIds,
      splitType,
      customShares,
      expenseDate,
    } = req.body || {};

    try {
      // 1. Validate expense ID.
      if (
        typeof expenseId !== "string" ||
        !/^[0-9a-fA-F]{24}$/.test(expenseId)
      ) {
        return res.status(400).json({
          error: "Invalid expense ID",
        });
      }

      // 2. Validate description.
      if (
        typeof description !== "string" ||
        !description.trim() ||
        description.trim().length > 200
      ) {
        return res.status(400).json({
          error: "Please provide a valid expense description",
        });
      }

      // 3. Validate expense category.
      const normalizedCategory = category ?? "Other";

      if (
        typeof normalizedCategory !== "string" ||
        !EXPENSE_CATEGORIES.includes(normalizedCategory)
      ) {
        return res.status(400).json({
          error: "Please provide a valid expense category",
        });
      }

      // 4. Validate amount.
      const amountPaise = parseRupeesToPaise(amount);

      if (amountPaise === null) {
        return res.status(400).json({
          error:
            "Please provide a valid positive amount with up to 2 decimal places",
        });
      }

      // 5. Validate payer ID.
      if (typeof paidBy !== "string" || !/^[0-9a-fA-F]{24}$/.test(paidBy)) {
        return res.status(400).json({
          error: "Please select a valid payer",
        });
      }

      // 6. Validate participant IDs.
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

      // 7. Validate split type.
      if (splitType !== "equal" && splitType !== "custom") {
        return res.status(400).json({
          error: "Invalid split type",
        });
      }

      // 8. Validate expense date.
      if (typeof expenseDate !== "string" || !expenseDate.trim()) {
        return res.status(400).json({
          error: "Please provide a valid expense date",
        });
      }

      const parsedExpenseDate = new Date(expenseDate);

      if (Number.isNaN(parsedExpenseDate.getTime())) {
        return res.status(400).json({
          error: "Please provide a valid expense date",
        });
      }

      // 9. Find expense belonging to the logged-in user.
      const expense = await Expense.findOne({
        _id: expenseId,
        createdBy: req.userID,
      });

      if (!expense) {
        return res.status(404).json({
          error: "Expense not found",
        });
      }

      // 10. Find the associated bill belonging to the logged-in user.
      const bill = await Bill.findOne({
        _id: expense.billId,
        createdBy: req.userID,
      });

      if (!bill) {
        return res.status(404).json({
          error: "Associated bill not found",
        });
      }

      // 11. Find payer in bill members.
      const normalizedPaidBy = paidBy.toLowerCase();

      const payer = bill.members.find(
        (member: any) =>
          member._id.toString().toLowerCase() === normalizedPaidBy,
      );

      if (!payer) {
        return res.status(400).json({
          error: "Selected payer does not belong to this bill",
        });
      }

      // 12. Find all participants in bill members.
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

      // 13. Calculate participant shares.
      let calculatedShares: number[] = [];

      if (splitType === "equal") {
        const baseShare = Math.floor(amountPaise / participants.length);

        const remainder = amountPaise % participants.length;

        calculatedShares = participants.map(
          (_: any, index: number) => baseShare + (index < remainder ? 1 : 0),
        );
      } else {
        // Validate custom shares.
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

          const sharePaise = parseRupeesToPaise(share.amount, true);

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

      // 13. Prepare updated participants.
      const expenseParticipants = participants.map(
        (member: any, index: number) => ({
          memberId: member._id,
          name: member.name,
          sharePaise: calculatedShares[index],
        }),
      );

      // 14. Update expense fields.
      expense.description = description.trim();
      expense.category = normalizedCategory;
      expense.amountPaise = amountPaise;
      expense.paidBy = {
        memberId: payer._id,
        name: payer.name,
      };
      expense.participants = expenseParticipants;
      expense.splitType = splitType;
      expense.expenseDate = parsedExpenseDate;

      // 15. Save updated expense.
      const updatedExpense = await expense.save();

      return res.status(200).json({
        message: "Expense updated successfully",
        expense: updatedExpense,
      });
    } catch (error) {
      console.error("/api/update-expense:", error);

      return res.status(503).json({
        error: "Unable to update expense. Please try again.",
      });
    }
  },
);

// DELETE EXPENSE
router.delete(
  "/api/delete-expense/:expenseId",
  authenticate,
  async (req: any, res) => {
    const { expenseId } = req.params;

    try {
      // 1. Validate expense ID.
      if (
        typeof expenseId !== "string" ||
        !/^[0-9a-fA-F]{24}$/.test(expenseId)
      ) {
        return res.status(400).json({
          error: "Invalid expense ID",
        });
      }

      // 2. Find expense belonging to the logged-in user.
      const expense = await Expense.findOne({
        _id: expenseId,
        createdBy: req.userID,
      });

      if (!expense) {
        return res.status(404).json({
          error: "Expense not found",
        });
      }

      // 3. Delete expense.
      await expense.deleteOne();

      return res.status(200).json({
        message: "Expense deleted successfully",
      });
    } catch (error) {
      console.error("/api/delete-expense:", error);

      return res.status(503).json({
        error: "Unable to delete expense. Please try again.",
      });
    }
  },
);

// GET EXPENSE SUMMARY
router.get(
  "/api/get-expense-summary/:billId",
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

      // 2. Find bill belonging to the logged-in user.
      const bill = await Bill.findOne({
        _id: billId,
        createdBy: req.userID,
      });

      if (!bill) {
        return res.status(404).json({
          error: "Bill not found",
        });
      }

      // 3. Fetch all expenses belonging to this bill and user.
      const expenses = await Expense.find({
        billId: bill._id,
        createdBy: req.userID,
      });

      // 4. Initialize summary for every bill member.
      const memberSummary = new Map<
        string,
        {
          memberId: string;
          name: string;
          totalPaidPaise: number;
          totalSharePaise: number;
          netBalancePaise: number;
        }
      >();

      for (const member of bill.members) {
        const memberId = member._id.toString();

        memberSummary.set(memberId, {
          memberId,
          name: member.name,
          totalPaidPaise: 0,
          totalSharePaise: 0,
          netBalancePaise: 0,
        });
      }

      // 5. Calculate total paid and total share for each member.
      for (const expense of expenses) {
        const payerId = expense.paidBy.memberId.toString();

        const payerSummary = memberSummary.get(payerId);

        if (payerSummary) {
          payerSummary.totalPaidPaise += expense.amountPaise;
        }

        for (const participant of expense.participants) {
          const participantId = participant.memberId.toString();

          const participantSummary = memberSummary.get(participantId);

          if (participantSummary) {
            participantSummary.totalSharePaise += participant.sharePaise;
          }
        }
      }

      // 6. Calculate net balance for each member.
      const members = Array.from(memberSummary.values()).map((member) => ({
        ...member,
        netBalancePaise: member.totalPaidPaise - member.totalSharePaise,
      }));

      // 7. Calculate overall totals.
      const totalPaidPaise = members.reduce(
        (total, member) => total + member.totalPaidPaise,
        0,
      );

      const totalSharePaise = members.reduce(
        (total, member) => total + member.totalSharePaise,
        0,
      );

      return res.status(200).json({
        billId: bill._id,
        billTitle: bill.title,
        expenseCount: expenses.length,
        totalPaidPaise,
        totalSharePaise,
        members,
      });
    } catch (error) {
      console.error("/api/get-expense-summary:", error);

      return res.status(503).json({
        error: "Unable to generate expense summary. Please try again.",
      });
    }
  },
);

module.exports = router;
