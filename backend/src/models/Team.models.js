import mongoose from "mongoose";

const teamSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      unique: true,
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
    game: {
      type: String,
      required: true,
      trim: true,
    },
    region: {
      type: String,
      trim: true,
      default: "",
    },
    languages: {
      type: [String],
      default: [],
    },
    teamType: {
      type: String,
      enum: ["Casual", "Tournament"],
      default: "Casual",
    },
    tournamentName: {
      type: String,
      trim: true,
      default: "",
    },
    maxMembers: {
      type: Number,
      default: 5,
      min: 2,
    },
    visibility: {
      type: String,
      enum: ["Public", "Private"],
      default: "Public",
    },
    requiredRoles: {
      type: [String],
      default: [],
    },
    minimumRank: {
      type: String,
      trim: true,
      default: "",
    },
    recruitmentStatus: {
      type: String,
      enum: ["Open", "Closed"],
      default: "Open",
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
        assignedRole: {
          type: String,
          default: "",
        },
      },
    ],
  },
  {
    timestamps: true,
  }
);

// Indexes
teamSchema.index({ game: 1 });
teamSchema.index({ tournamentName: 1 });

export const Team = mongoose.model("Team", teamSchema);
