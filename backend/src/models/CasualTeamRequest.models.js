import mongoose from "mongoose";

const casualTeamRequestSchema = new mongoose.Schema(
  {
    team: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "CasualTeam",
      required: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    status: {
      type: String,
      enum: ["Pending", "Accepted", "Rejected"],
      default: "Pending",
    },
  },
  {
    timestamps: true,
  }
);

casualTeamRequestSchema.index({ team: 1 });
casualTeamRequestSchema.index({ user: 1 });
casualTeamRequestSchema.index({ team: 1, user: 1, status: 1 });

export const CasualTeamRequest = mongoose.model("CasualTeamRequest", casualTeamRequestSchema);
