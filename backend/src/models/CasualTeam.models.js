import mongoose from "mongoose";

const casualTeamSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    game: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      trim: true,
      default: "",
    },
    logo: {
      type: String,
      default: null,
    },
    logoPublicId: {
      type: String,
      default: null,
    },
    visibility: {
      type: String,
      enum: ["Public", "Private"],
      default: "Public",
    },
    maxMembers: {
      type: Number,
      default: 5,
      min: 2,
    },
    leader: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    members: [
      {
        user: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "User",
          required: true,
        },
        role: {
          type: String,
          enum: ["Leader", "Co-Leader", "Member"],
          default: "Member",
        },
      },
    ],
  },
  {
    timestamps: true,
  }
);


casualTeamSchema.index({ leader: 1 });

export const CasualTeam = mongoose.model("CasualTeam", casualTeamSchema);
