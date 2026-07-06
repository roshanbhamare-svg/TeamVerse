import mongoose from "mongoose";

const lfgApplicationSchema = new mongoose.Schema(
  {
    lfgPost: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "LFGPost",
      required: true,
    },
    applicant: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    status: {
      type: String,
      enum: ["Pending", "Accepted", "Rejected", "Cancelled"],
      default: "Pending",
    },
  },
  {
    timestamps: true,
  }
);

lfgApplicationSchema.index({ lfgPost: 1 });
lfgApplicationSchema.index({ applicant: 1 });
lfgApplicationSchema.index({ lfgPost: 1, applicant: 1 }, { unique: true });

export const LFGApplication = mongoose.model("LFGApplication", lfgApplicationSchema);
