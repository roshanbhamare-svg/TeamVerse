import mongoose from "mongoose";

const conversationSchema = new mongoose.Schema(
  {
    participants: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
      },
    ],
    lastMessage: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Message",
    },
    chatType: {
      type: String,
      enum: ["one-to-one", "group"],
      default: "one-to-one",
    },
    team: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Team",
    },
    casualTeam: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "CasualTeam",
    },
  },
  {
    timestamps: true,
  }
);

// Optimize query performance for conversations list lookups by indexing participants
conversationSchema.index({ participants: 1 });

export const Conversation = mongoose.model("Conversation", conversationSchema);
