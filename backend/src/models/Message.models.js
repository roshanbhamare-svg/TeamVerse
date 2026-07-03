import mongoose from "mongoose";

const messageSchema = new mongoose.Schema(
  {
    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    conversation: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Conversation",
      required: true,
    },
    content: {
      type: String,
      required: true,
      trim: true,
    },
    isRead: {
      type: Boolean,
      default: false,
    },
    // Supporting scalability: future attachments (files, images, voice)
    attachments: [
      {
        url: {
          type: String,
          required: true
        },
        fileType: {
          type: String,
          enum: ["image", "video", "audio", "document"],
          required: true
        }
      }
    ],
    // Supporting scalability: future reactions (e.g. thumbs up, heart)
    reactions: [
      {
        user: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "User"
        },
        emoji: {
          type: String,
          required: true
        }
      }
    ]
  },
  {
    timestamps: true,
  }
);

// High-performance index for fetching ordered chat history of a conversation
messageSchema.index({ conversation: 1, createdAt: -1 });

export const Message = mongoose.model("Message", messageSchema);
