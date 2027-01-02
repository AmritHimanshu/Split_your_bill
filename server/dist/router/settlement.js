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
const mongoose = require("mongoose");
const router = express_1.default.Router();
const authenticate = require("../middleware/authenticate");
const Bill = require("../model/billSchema");
const Expense = require("../model/expenseSchema");
const Settlement = require("../model/settlementSchema");
const { parseRupeesToPaise } = require("../utils/amountUtils");
const { calculateAdjustedBalances, generateSettlementSuggestions, } = require("../utils/settlementUtils");
// CREATE SETTLEMENT
router.post("/api/create-settlement/:billId", authenticate, (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    const { billId } = req.params;
    const { fromMemberId, toMemberId, amount, note, settlementDate } = req.body || {};
    try {
        // 1. Validate bill ID.
        if (typeof billId !== "string" || !/^[0-9a-fA-F]{24}$/.test(billId)) {
            return res.status(400).json({
                error: "Invalid bill ID",
            });
        }
        // 2. Validate sender ID.
        if (typeof fromMemberId !== "string" ||
            !/^[0-9a-fA-F]{24}$/.test(fromMemberId)) {
            return res.status(400).json({
                error: "Please select a valid paying member",
            });
        }
        // 3. Validate receiver ID.
        if (typeof toMemberId !== "string" ||
            !/^[0-9a-fA-F]{24}$/.test(toMemberId)) {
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
                error: "Please provide a valid positive amount with up to 2 decimal places",
            });
        }
        // 6. Validate optional note.
        if (note !== undefined &&
            (typeof note !== "string" || note.trim().length > 300)) {
            return res.status(400).json({
                error: "Settlement note must not exceed 300 characters",
            });
        }
        // 7. Validate optional settlement date.
        let parsedSettlementDate;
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
        const bill = yield Bill.findOne({
            _id: billId,
            createdBy: req.userID,
        });
        if (!bill) {
            return res.status(404).json({
                error: "Bill not found",
            });
        }
        // 9. Find sender in bill members.
        const fromMember = bill.members.find((member) => member._id.toString().toLowerCase() === normalizedFromMemberId);
        if (!fromMember) {
            return res.status(400).json({
                error: "Paying member does not belong to this bill",
            });
        }
        // 10. Find receiver in bill members.
        const toMember = bill.members.find((member) => member._id.toString().toLowerCase() === normalizedToMemberId);
        if (!toMember) {
            return res.status(400).json({
                error: "Receiving member does not belong to this bill",
            });
        }
        // 11. Create settlement.
        const newSettlement = new Settlement(Object.assign(Object.assign({ billId: bill._id, fromMemberId: fromMember._id, fromMemberName: fromMember.name, toMemberId: toMember._id, toMemberName: toMember.name, amountPaise, status: "pending", note: (note === null || note === void 0 ? void 0 : note.trim()) || "" }, (parsedSettlementDate && {
            settlementDate: parsedSettlementDate,
        })), { createdBy: req.userID }));
        // 12. Save settlement.
        const savedSettlement = yield newSettlement.save();
        return res.status(201).json({
            message: "Settlement created successfully",
            settlement: savedSettlement,
        });
    }
    catch (error) {
        console.error("/api/create-settlement:", error);
        return res.status(503).json({
            error: "Unable to create settlement. Please try again.",
        });
    }
}));
// GET ALL SETTLEMENTS OF A BILL
router.get("/api/get-settlements/:billId", authenticate, (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    const { billId } = req.params;
    try {
        // 1. Validate bill ID.
        if (typeof billId !== "string" || !/^[0-9a-fA-F]{24}$/.test(billId)) {
            return res.status(400).json({
                error: "Invalid bill ID",
            });
        }
        // 2. Verify bill ownership.
        const bill = yield Bill.findOne({
            _id: billId,
            createdBy: req.userID,
        });
        if (!bill) {
            return res.status(404).json({
                error: "Bill not found",
            });
        }
        // 3. Retrieve settlements belonging to this bill.
        const settlements = yield Settlement.find({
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
    }
    catch (error) {
        console.error("/api/get-settlements:", error);
        return res.status(503).json({
            error: "Unable to retrieve settlements. Please try again.",
        });
    }
}));
// COMPLETE SETTLEMENT
router.patch("/api/complete-settlement/:settlementId", authenticate, (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    const { settlementId } = req.params;
    if (typeof settlementId !== "string" ||
        !/^[0-9a-fA-F]{24}$/.test(settlementId)) {
        return res.status(400).json({
            error: "Invalid settlement ID",
        });
    }
    let session;
    try {
        session = yield mongoose.startSession();
        let result = null;
        yield session.withTransaction(() => __awaiter(void 0, void 0, void 0, function* () {
            // Reset result in case MongoDB retries the transaction.
            result = null;
            // 1. Find the settlement belonging to the logged-in user.
            const settlement = yield Settlement.findOne({
                _id: settlementId,
                createdBy: req.userID,
            }).session(session);
            if (!settlement) {
                result = {
                    status: 404,
                    body: { error: "Settlement not found" },
                };
                return;
            }
            // 2. Only pending settlements can be completed.
            if (settlement.status !== "pending") {
                result = {
                    status: 409,
                    body: {
                        error: "Only pending settlements can be completed",
                    },
                };
                return;
            }
            // 3. Verify bill ownership.
            const bill = yield Bill.findOne({
                _id: settlement.billId,
                createdBy: req.userID,
            }).session(session);
            if (!bill) {
                result = {
                    status: 404,
                    body: { error: "Bill not found" },
                };
                return;
            }
            const fromMemberId = settlement.fromMemberId.toString();
            const toMemberId = settlement.toMemberId.toString();
            // 4. Verify both members still belong to this bill.
            const fromMember = bill.members.find((member) => member._id.toString() === fromMemberId);
            const toMember = bill.members.find((member) => member._id.toString() === toMemberId);
            if (!fromMember || !toMember) {
                result = {
                    status: 400,
                    body: {
                        error: "Settlement members must belong to this bill",
                    },
                };
                return;
            }
            // 5. Retrieve all expenses and settlements for this bill.
            const expenses = yield Expense.find({
                billId: bill._id,
                createdBy: req.userID,
            }).session(session);
            const completedSettlements = yield Settlement.find({
                billId: bill._id,
                createdBy: req.userID,
                status: "completed",
            }).session(session);
            // 6. Initialize expense balances for every bill member.
            const memberBalances = bill.members.map((member) => ({
                memberId: member._id.toString(),
                memberName: member.name,
                netBalancePaise: 0,
            }));
            const balanceMap = new Map(memberBalances.map((member) => [member.memberId, member]));
            // 7. Calculate each member's expense net balance.
            for (const expense of expenses) {
                const payerId = expense.paidBy.memberId.toString();
                const payer = balanceMap.get(payerId);
                if (!payer) {
                    throw new Error("Expense contains an invalid payer");
                }
                payer.netBalancePaise += expense.amountPaise;
                for (const participant of expense.participants) {
                    const participantId = participant.memberId.toString();
                    const member = balanceMap.get(participantId);
                    if (!member) {
                        throw new Error("Expense contains an invalid participant");
                    }
                    member.netBalancePaise -= participant.sharePaise;
                }
            }
            // 8. Convert completed settlements into the utility's format.
            const settlementRecords = completedSettlements.map((item) => ({
                fromMemberId: item.fromMemberId.toString(),
                toMemberId: item.toMemberId.toString(),
                amountPaise: item.amountPaise,
                status: item.status,
            }));
            // 9. Calculate balances after completed settlements.
            const adjustedBalances = calculateAdjustedBalances(memberBalances, settlementRecords);
            // 10. Validate balance integrity.
            let totalAdjustedBalancePaise = 0;
            for (const member of adjustedBalances) {
                if (!Number.isSafeInteger(member.netBalancePaise)) {
                    throw new Error("Invalid adjusted member balance");
                }
                totalAdjustedBalancePaise += member.netBalancePaise;
            }
            if (!Number.isSafeInteger(totalAdjustedBalancePaise) ||
                totalAdjustedBalancePaise !== 0) {
                throw new Error("Adjusted balances are inconsistent");
            }
            // 11. Find sender and receiver adjusted balances.
            const senderBalance = adjustedBalances.find((member) => member.memberId === fromMemberId);
            const receiverBalance = adjustedBalances.find((member) => member.memberId === toMemberId);
            if (!senderBalance || !receiverBalance) {
                throw new Error("Unable to calculate settlement balances");
            }
            // Sender must owe money.
            if (senderBalance.netBalancePaise >= 0) {
                result = {
                    status: 400,
                    body: {
                        error: "The paying member does not owe any money",
                        senderAdjustedBalancePaise: senderBalance.netBalancePaise,
                    },
                };
                return;
            }
            // Receiver must be owed money.
            if (receiverBalance.netBalancePaise <= 0) {
                result = {
                    status: 400,
                    body: {
                        error: "The receiving member is not owed any money",
                        receiverAdjustedBalancePaise: receiverBalance.netBalancePaise,
                    },
                };
                return;
            }
            const senderDebtPaise = -senderBalance.netBalancePaise;
            const receiverReceivablePaise = receiverBalance.netBalancePaise;
            // 12. Prevent overpayment by either member's balance.
            const maximumAllowedPaise = Math.min(senderDebtPaise, receiverReceivablePaise);
            if (settlement.amountPaise > maximumAllowedPaise) {
                result = {
                    status: 400,
                    body: {
                        error: "Settlement amount exceeds the sender's debt or receiver's receivable",
                        senderOutstandingDebtPaise: senderDebtPaise,
                        receiverOutstandingReceivablePaise: receiverReceivablePaise,
                        maximumAllowedPaise,
                    },
                };
                return;
            }
            // 13. Serialize concurrent completions for this bill.
            const billUpdate = yield Bill.updateOne({ _id: bill._id }, { $inc: { settlementVersion: 1 } }, { session });
            if (billUpdate.modifiedCount !== 1) {
                throw new Error("Unable to lock bill for settlement completion");
            }
            // 14. Atomically change pending to completed.
            const updatedSettlement = yield Settlement.findOneAndUpdate({
                _id: settlement._id,
                billId: bill._id,
                createdBy: req.userID,
                status: "pending",
            }, {
                $set: {
                    status: "completed",
                    completedAt: new Date(),
                },
            }, {
                new: true,
                runValidators: true,
                session,
            });
            if (!updatedSettlement) {
                throw new Error("Settlement could not be completed");
            }
            // 15. Return updated balance information.
            result = {
                status: 200,
                body: {
                    message: "Settlement completed successfully",
                    settlement: updatedSettlement,
                    senderOutstandingDebtBeforePaise: senderDebtPaise,
                    receiverOutstandingReceivableBeforePaise: receiverReceivablePaise,
                    senderOutstandingDebtAfterPaise: senderDebtPaise - settlement.amountPaise,
                    receiverOutstandingReceivableAfterPaise: receiverReceivablePaise - settlement.amountPaise,
                },
            };
        }));
        if (!result) {
            return res.status(503).json({
                error: "Unable to complete settlement. Please try again.",
            });
        }
        return res.status(result.status).json(result.body);
    }
    catch (error) {
        console.error("/api/complete-settlement:", error);
        return res.status(503).json({
            error: "Unable to complete settlement. Please try again.",
        });
    }
    finally {
        if (session) {
            yield session.endSession();
        }
    }
}));
// CANCEL SETTLEMENT
router.patch("/api/cancel-settlement/:settlementId", authenticate, (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    const { settlementId } = req.params;
    try {
        // 1. Validate settlement ID.
        if (typeof settlementId !== "string" ||
            !/^[0-9a-fA-F]{24}$/.test(settlementId)) {
            return res.status(400).json({
                error: "Invalid settlement ID",
            });
        }
        // 2. Find settlement belonging to the logged-in user.
        const settlement = yield Settlement.findOne({
            _id: settlementId,
            createdBy: req.userID,
        });
        if (!settlement) {
            return res.status(404).json({
                error: "Settlement not found",
            });
        }
        // 3. Verify bill ownership.
        const bill = yield Bill.findOne({
            _id: settlement.billId,
            createdBy: req.userID,
        });
        if (!bill) {
            return res.status(404).json({
                error: "Bill not found",
            });
        }
        // 4. Only pending settlements can be cancelled.
        if (settlement.status !== "pending") {
            return res.status(409).json({
                error: "Only pending settlements can be cancelled",
                currentStatus: settlement.status,
            });
        }
        // 5. Atomically change pending to cancelled.
        const cancelledSettlement = yield Settlement.findOneAndUpdate({
            _id: settlementId,
            billId: bill._id,
            createdBy: req.userID,
            status: "pending",
        }, {
            $set: {
                status: "cancelled",
            },
        }, {
            new: true,
            runValidators: true,
        });
        // 6. Handle concurrent cancellation/completion.
        if (!cancelledSettlement) {
            return res.status(409).json({
                error: "Settlement could not be cancelled. It may already have been completed or cancelled.",
            });
        }
        // 7. Return success response.
        return res.status(200).json({
            message: "Settlement cancelled successfully",
            settlement: cancelledSettlement,
        });
    }
    catch (error) {
        console.error("/api/cancel-settlement:", error);
        return res.status(503).json({
            error: "Unable to cancel settlement. Please try again.",
        });
    }
}));
// GET SETTLEMENT-ADJUSTED BALANCES
router.get("/api/get-adjusted-balances/:billId", authenticate, (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    const { billId } = req.params;
    try {
        // 1. Validate bill ID.
        if (typeof billId !== "string" || !/^[0-9a-fA-F]{24}$/.test(billId)) {
            return res.status(400).json({
                error: "Invalid bill ID",
            });
        }
        // 2. Verify bill ownership.
        const bill = yield Bill.findOne({
            _id: billId,
            createdBy: req.userID,
        });
        if (!bill) {
            return res.status(404).json({
                error: "Bill not found",
            });
        }
        // 3. Retrieve all expenses.
        const expenses = yield Expense.find({
            billId: bill._id,
            createdBy: req.userID,
        });
        // 4. Retrieve all settlements.
        const settlements = yield Settlement.find({
            billId: bill._id,
            createdBy: req.userID,
        });
        // 5. Initialize expense balances for every bill member.
        const memberMap = new Map();
        for (const member of bill.members) {
            const memberId = member._id.toString();
            memberMap.set(memberId, {
                memberId,
                name: member.name,
                totalPaidPaise: 0,
                totalSharePaise: 0,
                expenseNetBalancePaise: 0,
                adjustedBalancePaise: 0,
                paymentsSentPaise: 0,
                paymentsReceivedPaise: 0,
            });
        }
        // 6. Calculate expense balances.
        for (const expense of expenses) {
            const payerId = expense.paidBy.memberId.toString();
            const payer = memberMap.get(payerId);
            if (payer) {
                payer.totalPaidPaise += expense.amountPaise;
            }
            for (const participant of expense.participants) {
                const participantId = participant.memberId.toString();
                const member = memberMap.get(participantId);
                if (member) {
                    member.totalSharePaise += participant.sharePaise;
                }
            }
        }
        // 7. Calculate each member's expense net balance.
        for (const member of memberMap.values()) {
            member.expenseNetBalancePaise =
                member.totalPaidPaise - member.totalSharePaise;
        }
        // 8. Prepare balances for the settlement utility.
        const expenseBalances = Array.from(memberMap.values()).map((member) => ({
            memberId: member.memberId,
            memberName: member.name,
            netBalancePaise: member.expenseNetBalancePaise,
        }));
        // 9. Convert settlements into the utility's expected format.
        const settlementRecords = settlements.map((settlement) => ({
            fromMemberId: settlement.fromMemberId.toString(),
            toMemberId: settlement.toMemberId.toString(),
            amountPaise: settlement.amountPaise,
            status: settlement.status,
        }));
        // 10. Calculate adjusted balances using completed settlements.
        const adjustedBalances = calculateAdjustedBalances(expenseBalances, settlementRecords);
        // 11. Validate adjusted balances.
        const balanceMap = new Map(adjustedBalances.map((member) => [member.memberId, member.netBalancePaise]));
        let totalAdjustedBalancePaise = 0;
        for (const member of memberMap.values()) {
            const adjustedBalance = balanceMap.get(member.memberId);
            if (typeof adjustedBalance !== "number" ||
                !Number.isSafeInteger(adjustedBalance) ||
                !Number.isSafeInteger(member.totalPaidPaise) ||
                !Number.isSafeInteger(member.totalSharePaise)) {
                return res.status(500).json({
                    error: "Unable to calculate valid member balances",
                });
            }
            member.paymentsSentPaise = settlements
                .filter((settlement) => settlement.status === "completed" &&
                settlement.fromMemberId.toString() === member.memberId)
                .reduce((total, settlement) => total + settlement.amountPaise, 0);
            member.paymentsReceivedPaise = settlements
                .filter((settlement) => settlement.status === "completed" &&
                settlement.toMemberId.toString() === member.memberId)
                .reduce((total, settlement) => total + settlement.amountPaise, 0);
            memberMap.set(member.memberId, Object.assign(Object.assign({}, member), { 
                // Store the adjusted balance separately from the expense balance.
                adjustedBalancePaise: adjustedBalance }));
            totalAdjustedBalancePaise += adjustedBalance;
        }
        // 12. Ensure the sum of all balances remains zero.
        if (totalAdjustedBalancePaise !== 0) {
            return res.status(500).json({
                error: "Member balances are inconsistent",
            });
        }
        // 13. Prepare final member response.
        const members = Array.from(memberMap.values()).map((member) => ({
            memberId: member.memberId,
            name: member.name,
            totalPaidPaise: member.totalPaidPaise,
            totalSharePaise: member.totalSharePaise,
            expenseNetBalancePaise: member.expenseNetBalancePaise,
            paymentsSentPaise: member.paymentsSentPaise,
            paymentsReceivedPaise: member.paymentsReceivedPaise,
            adjustedBalancePaise: member.adjustedBalancePaise,
        }));
        // 14. Return adjusted balances.
        return res.status(200).json({
            message: "Settlement-adjusted balances retrieved successfully",
            billId: bill._id,
            billTitle: bill.title,
            expenseCount: expenses.length,
            settlementCount: settlements.length,
            completedSettlementCount: settlements.filter((settlement) => settlement.status === "completed").length,
            pendingSettlementCount: settlements.filter((settlement) => settlement.status === "pending").length,
            totalAdjustedBalancePaise,
            members,
        });
    }
    catch (error) {
        console.error("/api/get-adjusted-balances:", error);
        return res.status(503).json({
            error: "Unable to calculate settlement-adjusted balances",
        });
    }
}));
// GET AUTOMATIC SETTLEMENT SUGGESTIONS
router.get("/api/get-settlement-suggestions/:billId", authenticate, (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    const { billId } = req.params;
    // 1. Validate bill ID.
    if (typeof billId !== "string" || !/^[0-9a-fA-F]{24}$/.test(billId)) {
        return res.status(400).json({
            error: "Invalid bill ID",
        });
    }
    try {
        // 2. Verify bill ownership.
        const bill = yield Bill.findOne({
            _id: billId,
            createdBy: req.userID,
        });
        if (!bill) {
            return res.status(404).json({
                error: "Bill not found",
            });
        }
        // 3. Retrieve expenses and settlements.
        const [expenses, settlements] = yield Promise.all([
            Expense.find({
                billId: bill._id,
                createdBy: req.userID,
            }),
            Settlement.find({
                billId: bill._id,
                createdBy: req.userID,
            }),
        ]);
        // 4. Initialize balances for all bill members.
        const memberBalances = bill.members.map((member) => ({
            memberId: member._id.toString(),
            memberName: member.name,
            netBalancePaise: 0,
        }));
        const balanceMap = new Map(memberBalances.map((member) => [member.memberId, member]));
        // 5. Calculate expense net balances.
        for (const expense of expenses) {
            const payerId = expense.paidBy.memberId.toString();
            const payer = balanceMap.get(payerId);
            if (!payer) {
                throw new Error("Expense contains an invalid payer");
            }
            if (!Number.isSafeInteger(expense.amountPaise)) {
                throw new Error("Invalid expense amount");
            }
            payer.netBalancePaise += expense.amountPaise;
            for (const participant of expense.participants) {
                const participantId = participant.memberId.toString();
                const member = balanceMap.get(participantId);
                if (!member) {
                    throw new Error("Expense contains an invalid participant");
                }
                if (!Number.isSafeInteger(participant.sharePaise)) {
                    throw new Error("Invalid participant share");
                }
                member.netBalancePaise -= participant.sharePaise;
            }
        }
        // 6. Validate expense balances.
        let totalExpenseBalancePaise = 0;
        for (const member of memberBalances) {
            if (!Number.isSafeInteger(member.netBalancePaise)) {
                throw new Error("Invalid expense balance");
            }
            totalExpenseBalancePaise += member.netBalancePaise;
        }
        if (!Number.isSafeInteger(totalExpenseBalancePaise) ||
            totalExpenseBalancePaise !== 0) {
            throw new Error("Expense balances are inconsistent");
        }
        // 7. Convert settlements into utility format.
        const settlementRecords = settlements.map((settlement) => ({
            fromMemberId: settlement.fromMemberId.toString(),
            toMemberId: settlement.toMemberId.toString(),
            amountPaise: settlement.amountPaise,
            status: settlement.status,
        }));
        // 8. Calculate balances after completed settlements.
        const adjustedBalances = calculateAdjustedBalances(memberBalances, settlementRecords);
        // 9. Validate adjusted balances.
        let totalAdjustedBalancePaise = 0;
        for (const member of adjustedBalances) {
            if (!Number.isSafeInteger(member.netBalancePaise)) {
                throw new Error("Invalid adjusted balance");
            }
            totalAdjustedBalancePaise += member.netBalancePaise;
        }
        if (!Number.isSafeInteger(totalAdjustedBalancePaise) ||
            totalAdjustedBalancePaise !== 0) {
            throw new Error("Adjusted balances are inconsistent");
        }
        // 10. Prepare separate balances for suggestion generation.
        // Actual adjusted balances must remain unchanged.
        const suggestionBalances = adjustedBalances.map((member) => (Object.assign({}, member)));
        const suggestionBalanceMap = new Map(suggestionBalances.map((member) => [member.memberId, member]));
        // 11. Reserve amounts from existing pending settlements.
        // Pending settlements do not affect actual balances,
        // but they must not appear again as new suggestions.
        const pendingSettlements = settlements.filter((settlement) => settlement.status === "pending");
        for (const settlement of pendingSettlements) {
            const fromMemberId = settlement.fromMemberId.toString();
            const toMemberId = settlement.toMemberId.toString();
            const sender = suggestionBalanceMap.get(fromMemberId);
            const receiver = suggestionBalanceMap.get(toMemberId);
            if (!sender ||
                !receiver ||
                !Number.isSafeInteger(settlement.amountPaise) ||
                settlement.amountPaise <= 0) {
                throw new Error("Invalid pending settlement data");
            }
            // Sender must owe money and receiver must be owed money.
            if (sender.netBalancePaise >= 0 || receiver.netBalancePaise <= 0) {
                return res.status(409).json({
                    error: "A pending settlement no longer matches the current outstanding balances. Please cancel it before generating new suggestions.",
                });
            }
            const maximumAllowedPaise = Math.min(-sender.netBalancePaise, receiver.netBalancePaise);
            // Prevent pending payments from reserving more than
            // the sender's debt or receiver's receivable.
            if (settlement.amountPaise > maximumAllowedPaise) {
                return res.status(409).json({
                    error: "A pending settlement exceeds the current outstanding balance. Please cancel it before generating new suggestions.",
                });
            }
            // Reserve the pending payment in suggestion calculations only.
            sender.netBalancePaise += settlement.amountPaise;
            receiver.netBalancePaise -= settlement.amountPaise;
        }
        // 12. Validate remaining suggestion balances.
        let totalSuggestionBalancePaise = 0;
        for (const member of suggestionBalances) {
            if (!Number.isSafeInteger(member.netBalancePaise)) {
                throw new Error("Invalid suggestion balance");
            }
            totalSuggestionBalancePaise += member.netBalancePaise;
        }
        if (!Number.isSafeInteger(totalSuggestionBalancePaise) ||
            totalSuggestionBalancePaise !== 0) {
            throw new Error("Suggestion balances are inconsistent");
        }
        // 13. Generate suggestions using remaining unreserved balances.
        const suggestions = generateSettlementSuggestions(suggestionBalances);
        // 14. Validate suggested amounts.
        let totalSuggestedPaise = 0;
        for (const suggestion of suggestions) {
            if (!Number.isSafeInteger(suggestion.amountPaise) ||
                suggestion.amountPaise <= 0) {
                throw new Error("Invalid settlement suggestion");
            }
            totalSuggestedPaise += suggestion.amountPaise;
        }
        if (!Number.isSafeInteger(totalSuggestedPaise)) {
            throw new Error("Total suggested amount is invalid");
        }
        // 15. Return suggestions and balance information.
        return res.status(200).json({
            message: "Settlement suggestions generated successfully",
            billId: bill._id,
            billTitle: bill.title,
            expenseCount: expenses.length,
            settlementCount: settlements.length,
            completedSettlementCount: settlements.filter((item) => item.status === "completed").length,
            pendingSettlementCount: settlements.filter((item) => item.status === "pending").length,
            totalSuggestedPaise,
            suggestionCount: suggestions.length,
            suggestions,
            members: adjustedBalances.map((member) => ({
                memberId: member.memberId,
                name: member.memberName,
                adjustedBalancePaise: member.netBalancePaise,
            })),
        });
    }
    catch (error) {
        console.error("/api/get-settlement-suggestions:", error);
        return res.status(500).json({
            error: "Unable to generate settlement suggestions",
        });
    }
}));
module.exports = router;
