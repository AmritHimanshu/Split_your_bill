"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const mongoose_1 = __importDefault(require("mongoose"));
const { ObjectId } = mongoose_1.default.Schema.Types;
const settlementSchema = new mongoose_1.default.Schema({
    billId: {
        type: ObjectId,
        ref: "BILL",
        required: true,
        index: true,
    },
    fromMemberId: {
        type: ObjectId,
        required: true,
    },
    fromMemberName: {
        type: String,
        required: true,
        trim: true,
    },
    toMemberId: {
        type: ObjectId,
        required: true,
    },
    toMemberName: {
        type: String,
        required: true,
        trim: true,
    },
    amountPaise: {
        type: Number,
        required: true,
        min: 1,
    },
    status: {
        type: String,
        enum: ["pending", "completed", "cancelled"],
        default: "pending",
        required: true,
    },
    note: {
        type: String,
        trim: true,
        default: "",
    },
    settlementDate: {
        type: Date,
        default: Date.now,
    },
    completedAt: {
        type: Date,
        default: null,
    },
    createdBy: {
        type: ObjectId,
        ref: "USER",
        required: true,
    },
}, {
    timestamps: true,
});
const Settlement = mongoose_1.default.model("SETTLEMENT", settlementSchema);
module.exports = Settlement;
