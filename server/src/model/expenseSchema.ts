import mongoose from "mongoose";

const { ObjectId } = mongoose.Schema.Types;

// Individual participant and their share
const participantSchema = new mongoose.Schema(
  {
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
  },
  { _id: false },
);

// Person who paid the expense
const paidBySchema = new mongoose.Schema(
  {
    memberId: {
      type: ObjectId,
      required: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
  },
  { _id: false },
);

// Main expense schema
const expenseSchema = new mongoose.Schema(
  {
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
        validator: function (participants: any[]) {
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
  },
  {
    timestamps: true,
  },
);

// Validate participant uniqueness and total share
expenseSchema.pre("validate", function (next) {
  const expense = this as any;

  const participants = expense.participants || [];

  const memberIds = participants.map((participant: any) =>
    participant.memberId.toString(),
  );

  // Prevent duplicate participants
  if (new Set(memberIds).size !== memberIds.length) {
    return next(new Error("Duplicate participants are not allowed"));
  }

  // Ensure all participant shares equal the expense amount
  const totalShares = participants.reduce(
    (total: number, participant: any) => total + participant.sharePaise,
    0,
  );

  if (totalShares !== expense.amountPaise) {
    return next(
      new Error("Total participant shares must equal the expense amount"),
    );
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

const Expense =
  mongoose.models.EXPENSE || mongoose.model("EXPENSE", expenseSchema);

module.exports = Expense;
