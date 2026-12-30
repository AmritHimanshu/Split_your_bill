import mongoose from "mongoose";
const { ObjectId } = mongoose.Schema.Types;

const billSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
  },
  date: {
    type: Date,
    default: Date.now,
  },
  members: [
    {
      name: {
        type: String,
        required: true,
      },
    },
  ],
  createdBy: {
    type: ObjectId,
    ref: "USER",
  },
  settlementVersion: {
    type: Number,
    default: 0,
  },
});

const Bill = mongoose.model("BILL", billSchema);

module.exports = Bill;
