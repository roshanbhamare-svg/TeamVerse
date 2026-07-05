import mongoose from "mongoose";
import { Conversation } from "../models/Conversation.models.js";
import { Message } from "../models/Message.models.js";
import { Friend } from "../models/Friend.models.js";
import { ApiError } from "../utils/APIerror.js";
import { ApiResponse } from "../utils/APIresponse.js";
import { isUserOnline, emitMessageToUser, emitChatRead } from "../socket.js";

/**
 * Fetch all conversations for the logged-in user
 */
// Fetch all conversations for the logged-in user
const getConversations = async (req, res) => {
    try {
        const userId = req.user._id;

        // Find all conversations containing this user
        const conversations = await Conversation.find({
            participants: userId
        })
        .populate("participants", "username avatar bio country languages discordUsername profileCompleted")
        .populate("team", "name game tournamentName visibility recruitmentStatus")
        .populate("casualTeam", "name game description visibility maxMembers")
        .populate({
            path: "lastMessage",
            select: "content sender isRead createdAt"
        });

        const conversationList = await Promise.all(conversations.map(async (conv) => {
            if (conv.chatType === "group") {
                // Fetch unread count for this conversation for the current user
                const unreadCount = await Message.countDocuments({
                    conversation: conv._id,
                    sender: { $ne: userId },
                    isRead: false
                });

                return {
                    conversationId: conv._id,
                    chatType: conv.chatType,
                    team: conv.team,
                    casualTeam: conv.casualTeam,
                    lastMessage: conv.lastMessage,
                    unreadCount,
                    updatedAt: conv.updatedAt
                };
            }

            const friend = conv.participants.find(p => p._id.toString() !== userId.toString());
            
            if (!friend) return null;

            // Fetch unread count for this conversation for the current user
            const unreadCount = await Message.countDocuments({
                conversation: conv._id,
                sender: { $ne: userId },
                isRead: false
            });

            // Check if they are currently friends
            const friendship = await Friend.findOne({
                $or: [
                    { user1: userId, user2: friend._id },
                    { user1: friend._id, user2: userId }
                ]
            });

            const isOnline = isUserOnline(friend._id.toString());

            return {
                conversationId: conv._id,
                chatType: conv.chatType,
                friend: {
                    _id: friend._id,
                    username: friend.username,
                    avatar: friend.avatar,
                    bio: friend.bio,
                    country: friend.country,
                    languages: friend.languages,
                    discordUsername: friend.discordUsername,
                    profileCompleted: friend.profileCompleted,
                    isOnline
                },
                isFriend: !!friendship,
                lastMessage: conv.lastMessage,
                unreadCount,
                updatedAt: conv.updatedAt
            };
        }));

        const filteredList = conversationList
            .filter(c => c !== null)
            .sort((a, b) => {
                const timeA = a.lastMessage ? new Date(a.lastMessage.createdAt) : new Date(a.updatedAt);
                const timeB = b.lastMessage ? new Date(b.lastMessage.createdAt) : new Date(b.updatedAt);
                return timeB - timeA;
            });

        return res.status(200).json(
            new ApiResponse(200, filteredList, "Conversations fetched successfully")
        );
    } catch (error) {
        return res.status(500).json(
            new ApiError(500, error.message || "Internal Server Error")
        );
    }
};

/**
 * Fetch message history for a conversation with pagination
 */
const getMessageHistory = async (req, res) => {
    try {
        const { conversationId } = req.params;
        const userId = req.user._id;

        if (!mongoose.Types.ObjectId.isValid(conversationId)) {
            return res.status(400).json(
                new ApiError(400, "Invalid Conversation ID")
            );
        }

        const conversation = await Conversation.findById(conversationId);
        if (!conversation) {
            return res.status(404).json(
                new ApiError(404, "Conversation not found")
            );
        }

        // Verify that the logged-in user is a participant of the conversation
        const isParticipant = conversation.participants.some(
            p => p.toString() === userId.toString()
        );
        if (!isParticipant) {
            return res.status(403).json(
                new ApiError(403, "Access Denied: You are not a participant in this conversation")
            );
        }

        // Offset-based pagination parameters
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 20;
        const skip = (page - 1) * limit;

        // Fetch messages (newest first for pagination layout support)
        const messages = await Message.find({ conversation: conversationId })
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit)
            .populate("sender", "username avatar");

        // Mark messages sent by the other participant as read
        await Message.updateMany(
            { conversation: conversationId, sender: { $ne: userId }, isRead: false },
            { $set: { isRead: true } }
        );

        // Notify other participant of read receipt if online
        const otherParticipantId = conversation.participants.find(
            p => p.toString() !== userId.toString()
        );
        if (otherParticipantId) {
            emitChatRead(conversationId, userId.toString(), otherParticipantId.toString());
        }

        const totalMessages = await Message.countDocuments({ conversation: conversationId });

        return res.status(200).json(
            new ApiResponse(
                200,
                {
                    messages,
                    currentPage: page,
                    totalPages: Math.ceil(totalMessages / limit),
                    totalMessages
                },
                "Message history fetched successfully"
            )
        );
    } catch (error) {
        return res.status(500).json(
            new ApiError(500, error.message || "Internal Server Error")
        );
    }
};

/**
 * Send a message via REST API
 */
const sendMessage = async (req, res) => {
    try {
        const { receiverId, content } = req.body;
        const senderId = req.user._id;

        if (!receiverId || !content || content.trim() === "") {
            return res.status(400).json(
                new ApiError(400, "Receiver ID and message content are required")
            );
        }

        if (!mongoose.Types.ObjectId.isValid(receiverId)) {
            return res.status(400).json(
                new ApiError(400, "Invalid Receiver ID")
            );
        }

        // Check if sender and receiver are active friends
        const friendship = await Friend.findOne({
            $or: [
                { user1: senderId, user2: receiverId },
                { user1: receiverId, user2: senderId }
            ]
        });

        if (!friendship) {
            return res.status(403).json(
                new ApiError(403, "Access Denied: You can only chat with accepted friends")
            );
        }

        // Find or create conversation
        let conversation = await Conversation.findOne({
            chatType: "one-to-one",
            participants: { $all: [senderId, receiverId] }
        });

        if (!conversation) {
            conversation = await Conversation.create({
                participants: [senderId, receiverId],
                chatType: "one-to-one"
            });
        }

        // Create message
        const message = await Message.create({
            sender: senderId,
            conversation: conversation._id,
            content: content.trim()
        });

        // Update conversation's lastMessage reference
        conversation.lastMessage = message._id;
        await conversation.save();

        const populatedMessage = await message.populate("sender", "username avatar");

        // Broadcast real-time message events to both sender and receiver rooms
        emitMessageToUser(receiverId.toString(), populatedMessage);
        emitMessageToUser(senderId.toString(), populatedMessage);

        return res.status(201).json(
            new ApiResponse(201, populatedMessage, "Message sent successfully")
        );
    } catch (error) {
        return res.status(500).json(
            new ApiError(500, error.message || "Internal Server Error")
        );
    }
};

/**
 * Send a message to a group/team conversation via REST API
 */
const sendGroupMessage = async (req, res) => {
    try {
        const { conversationId } = req.params;
        const { content } = req.body;
        const senderId = req.user._id;

        if (!content || content.trim() === "") {
            return res.status(400).json(
                new ApiError(400, "Message content is required")
            );
        }

        if (!mongoose.Types.ObjectId.isValid(conversationId)) {
            return res.status(400).json(
                new ApiError(400, "Invalid Conversation ID")
            );
        }

        // Find the conversation and verify the user is a participant
        const conversation = await Conversation.findById(conversationId);
        if (!conversation) {
            return res.status(404).json(
                new ApiError(404, "Conversation not found")
            );
        }

        const isParticipant = conversation.participants.some(
            p => p.toString() === senderId.toString()
        );
        if (!isParticipant) {
            return res.status(403).json(
                new ApiError(403, "Access Denied: You are not a participant in this conversation")
            );
        }

        // Create message
        const message = await Message.create({
            sender: senderId,
            conversation: conversation._id,
            content: content.trim()
        });

        // Update conversation's lastMessage reference
        conversation.lastMessage = message._id;
        await conversation.save();

        const populatedMessage = await message.populate("sender", "username avatar");

        // Broadcast real-time message events to all active participants
        conversation.participants.forEach(participantId => {
            emitMessageToUser(participantId.toString(), populatedMessage);
        });

        return res.status(201).json(
            new ApiResponse(201, populatedMessage, "Message sent successfully")
        );
    } catch (error) {
        return res.status(500).json(
            new ApiError(500, error.message || "Internal Server Error")
        );
    }
};

export {
    getConversations,
    getMessageHistory,
    sendMessage,
    sendGroupMessage
};
