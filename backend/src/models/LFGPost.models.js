import mongoose from "mongoose";

const lfgPostSchema = new mongoose.Schema(
  {
    leader: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    gameProfile: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "GameProfile",
      required: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      trim: true,
      default: "",
    },
        requiredRank: {
      type: String,
      trim: true,
      default: "",
    },
    playersNeeded: {
      type: Number,
      required: true,
      min: 1,
    },
    maxMembers: {
      type: Number,
      required: true,
      min: 2,
    },
    members: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    ],
    status: {
      type: String,
      enum: ["Open", "Full", "Closed", "Expired", "Cancelled"],
      default: "Open",
    },
    startTime: {
      type: Date,
      default: Date.now,
    },
    expiryTime: {
      type: Date,
      required: true,
    },
    visibility: {
      type: String,
      enum: ["Public", "Private"],
      default: "Public",
    },
    conversation: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Conversation",
    },
  },
  {
    timestamps: true,
  }
);

// Indexes for feed retrieval and filtering
lfgPostSchema.index({ status: 1 });
lfgPostSchema.index({ expiryTime: 1 });
lfgPostSchema.index({ leader: 1 });

export const LFGPost = mongoose.model("LFGPost", lfgPostSchema);
