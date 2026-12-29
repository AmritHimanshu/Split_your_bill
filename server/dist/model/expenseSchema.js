"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const mongoose_1 = __importDefault(require("mongoose"));
const { ObjectId } = mongoose_1.default.Schema.Types;
// Individual participant and their share
const participantSchema = new mongoose_1.default.Schema({
    memberId: {
        type: ObjectId,
        required: true,
    },
    name: {
        type: String,
        required: true,
        trim: true,
    },
    sharePaise: {
        type: Number,
        required: true,
        min: 0,
        validate: {
            validator: Number.isSafeInteger,
            message: "Member share must be a valid integer amount",
        },
    },
}, { _id: false });
// Person who paid the expense
const paidBySchema = new mongoose_1.default.Schema({
    memberId: {
        type: ObjectId,
        required: true,
    },
    name: {
        type: String,
        required: true,
        trim: true,
    },
}, { _id: false });
// Main expense schema
const expenseSchema = new mongoose_1.default.Schema({
    billId: {
        type: ObjectId,
        ref: "BILL",
        required: true,
    },
    description: {
        type: String,
        required: true,
        trim: true,
        maxlength: 200,
    },
    amountPaise: {
        type: Number,
        required: true,
        min: 1,
        validate: {
            validator: Number.isSafeInteger,
            message: "Expense amount must be a valid integer amount",
        },
    },
    paidBy: {
        type: paidBySchema,
        required: true,
    },
    participants: {
        type: [participantSchema],
        required: true,
        validate: {
            validator: function (participants) {
                return Array.isArray(participants) && participants.length > 0;
            },
            message: "At least one participant is required",
        },
    },
    splitType: {
        type: String,
        enum: ["equal", "custom"],
        required: true,
    },
    expenseDate: {
        type: Date,
        required: true,
        default: Date.now,
    },
    createdBy: {
        type: ObjectId,
        ref: "USER",
        required: true,
    },
}, {
    timestamps: true,
});
// Validate participant uniqueness and total share
expenseSchema.pre("validate", function (next) {
    const expense = this;
    const participants = expense.participants || [];
    if (participants.length === 0) {
        return next(new Error("At least one participant is required"));
    }
    // 1. Prevent duplicate participants
    const memberIds = participants.map((participant) => participant.memberId.toString());
    if (new Set(memberIds).size !== memberIds.length) {
        return next(new Error("Duplicate participants are not allowed"));
    }
    // 2. Validate total participant shares
    const totalShares = participants.reduce((total, participant) => total + participant.sharePaise, 0);
    if (totalShares !== expense.amountPaise) {
        return next(new Error("Total participant shares must equal the expense amount"));
    }
    // 3. Validate equal splitting
    if (expense.splitType === "equal") {
        const participantCount = participants.length;
        const baseShare = Math.floor(expense.amountPaise / participantCount);
        const remainder = expense.amountPaise % participantCount;
        const expectedShares = participants.map((_, index) => baseShare + (index < remainder ? 1 : 0));
        const actualShares = participants.map((participant) => participant.sharePaise);
        const sortedExpected = [...expectedShares].sort((a, b) => a - b);
        const sortedActual = [...actualShares].sort((a, b) => a - b);
        const isValidEqualSplit = sortedExpected.every((share, index) => share === sortedActual[index]);
        if (!isValidEqualSplit) {
            return next(new Error("Participant shares are not equally distributed"));
        }
    }
    next();
});
// Index for retrieving a bill's expense history
expenseSchema.index({
    billId: 1,
    expenseDate: -1,
    createdAt: -1,
});
// Index for retrieving expenses involving a particular member
expenseSchema.index({
    billId: 1,
    "participants.memberId": 1,
});
const Expense = mongoose_1.default.models.EXPENSE || mongoose_1.default.model("EXPENSE", expenseSchema);
module.exports = Expense;
