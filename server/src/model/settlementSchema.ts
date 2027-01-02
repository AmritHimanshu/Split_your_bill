import mongoose from "mongoose";

const { ObjectId } = mongoose.Schema.Types;

const settlementSchema = new mongoose.Schema(
  {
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
  },
  {
    timestamps: true,
  },
);

const Settlement = mongoose.model("SETTLEMENT", settlementSchema);

module.exports = Settlement;
