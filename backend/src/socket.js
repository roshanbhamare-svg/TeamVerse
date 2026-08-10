import jwt from "jsonwebtoken";
import { User } from "./models/User.models.js";
import { Friend } from "./models/Friend.models.js";
import { Conversation } from "./models/Conversation.models.js";
import { Message } from "./models/Message.models.js";
import { Team } from "./models/Team.models.js";
import { CasualTeam } from "./models/CasualTeam.models.js";

// In-memory map to store online users: userId (string) -> Set of socket.id (strings)
const userSocketMap = new Map();

// Global reference to io instance
let ioInstance = null;

/**
 * Checks if a user is currently online
 * @param {string} userId
 * @returns {boolean}
 */
export const isUserOnline = (userId) => {
    return userSocketMap.has(userId.toString());
};

/**
 * Emits a message:received event to all active socket connections of a specific user
 * @param {string} userId
 * @param {object} message
 */
export const emitMessageToUser = (userId, message) => {
    if (ioInstance) {
        ioInstance.to(`user:${userId}`).emit("message:received", message);
    }
};

/**
 * Emits a chat:read_receipt event to a recipient user
 * @param {string} conversationId
 * @param {string} readByUserId
 * @param {string} recipientUserId
 */
export const emitChatRead = (conversationId, readByUserId, recipientUserId) => {
    if (ioInstance) {
        ioInstance.to(`user:${recipientUserId}`).emit("chat:read_receipt", {
            conversationId,
            readBy: readByUserId
        });
    }
};

/**
 * Emits an arbitrary event to a specific user
 * @param {string} userId
 * @param {string} eventName
 * @param {any} payload
 */
export const emitToUser = (userId, eventName, payload) => {
    if (ioInstance) {
        ioInstance.to(`user:${userId.toString()}`).emit(eventName, payload);
    }
};

/**
 * Initialize Socket.IO events and middlewares
 * @param {object} io
 */
export const initializeSocket = (io) => {
    ioInstance = io;

    // Authentication middleware for Socket.IO connections
    io.use(async (socket, next) => {
        try {
            const token =
                socket.handshake.auth?.token ||
                socket.handshake.query?.token ||
                socket.handshake.headers?.authorization?.replace("Bearer ", "");

            if (!token) {
                return next(new Error("Authentication failed: No token provided"));
            }

            const decoded = jwt.verify(token, process.env.ACCESS_TOKEN_SECRET);
            const user = await User.findById(decoded._id).select("-password -refreshToken");

            if (!user) {
                return next(new Error("Authentication failed: User not found"));
            }

            socket.user = user;
            next();
        } catch (error) {
            return next(new Error("Authentication failed: Invalid or expired token"));
        }
    });

    io.on("connection", async (socket) => {
        const userId = socket.user._id.toString();

        // Register user connection
        if (!userSocketMap.has(userId)) {
            userSocketMap.set(userId, new Set());
        }
        userSocketMap.get(userId).add(socket.id);

        // Join a personal room named user:<userId>
        socket.join(`user:${userId}`);

        // Fetch user's friends list to notify presence
        const friendships = await Friend.find({
            $or: [{ user1: socket.user._id }, { user2: socket.user._id }]
        });
        const friendIds = friendships.map(f =>
            f.user1.toString() === userId ? f.user2.toString() : f.user1.toString()
        );

        // Fetch user's casual teams
        const casualTeams = await CasualTeam.find({ "members.user": socket.user._id });
        const casualTeamMemberIds = casualTeams.flatMap(t => t.members.map(m => m.user.toString()));

        // Fetch user's tournament teams
        const tournamentTeams = await Team.find({ "members.user": socket.user._id });
        const tournamentTeamMemberIds = tournamentTeams.flatMap(t => t.members.map(m => m.user.toString()));

        // Union all unique user IDs (excluding self)
        const relatedUserIds = [...new Set([...friendIds, ...casualTeamMemberIds, ...tournamentTeamMemberIds])];
        const selfIndex = relatedUserIds.indexOf(userId);
        if (selfIndex > -1) {
            relatedUserIds.splice(selfIndex, 1);
        }

        // Notify connecting user which of their related users are currently online
        const onlineRelatedUsers = relatedUserIds.filter(id => userSocketMap.has(id));
        socket.emit("presence:online_friends", onlineRelatedUsers);

        // If this is the user's first connected socket tab, broadcast online status
        if (userSocketMap.get(userId).size === 1) {
            relatedUserIds.forEach(id => {
                io.to(`user:${id}`).emit("presence:update", {
                    userId,
                    status: "online"
                });
            });
        }

        /**
         * Event: message:send
         * Allows sending a real-time message to a friend
         */
        socket.on("message:send", async (data, callback) => {
            try {
                const { receiverId, conversationId, content } = data;

                if (!content || content.trim() === "") {
                    const errMsg = "Invalid message content";
                    if (callback) callback({ success: false, error: errMsg });
                    return socket.emit("message:error", { error: errMsg });
                }

                let conversation;

                if (conversationId) {
                    conversation = await Conversation.findById(conversationId);
                    if (!conversation) {
                        const errMsg = "Conversation not found";
                        if (callback) callback({ success: false, error: errMsg });
                        return socket.emit("message:error", { error: errMsg });
                    }

                    // Verify sender is a participant
                    const isParticipant = conversation.participants.some(p => p.toString() === userId);
                    if (!isParticipant) {
                        const errMsg = "Access Denied: You are not a participant in this conversation";
                        if (callback) callback({ success: false, error: errMsg });
                        return socket.emit("message:error", { error: errMsg });
                    }
                } else if (receiverId) {
                    // Verify sender and receiver are accepted friends
                    const friendship = await Friend.findOne({
                        $or: [
                            { user1: userId, user2: receiverId },
                            { user1: receiverId, user2: userId }
                        ]
                    });

                    if (!friendship) {
                        const errMsg = "Access Denied: You can only chat with accepted friends";
                        if (callback) callback({ success: false, error: errMsg });
                        return socket.emit("message:error", { error: errMsg });
                    }

                    // Find or create conversation
                    conversation = await Conversation.findOne({
                        chatType: "one-to-one",
                        participants: { $all: [userId, receiverId] }
                    });

                    if (!conversation) {
                        conversation = await Conversation.create({
                            participants: [userId, receiverId],
                            chatType: "one-to-one"
                        });
                    }
                } else {
                    const errMsg = "Either receiverId or conversationId is required";
                    if (callback) callback({ success: false, error: errMsg });
                    return socket.emit("message:error", { error: errMsg });
                }

                // Persist the message
                const message = await Message.create({
                    sender: userId,
                    conversation: conversation._id,
                    content: content.trim()
                });

                // Update lastMessage metadata in Conversation
                conversation.lastMessage = message._id;
                await conversation.save();

                const populatedMessage = await message.populate("sender", "username avatar");

                // Broadcast message to all participants of this conversation
                conversation.participants.forEach(participantId => {
                    io.to(`user:${participantId.toString()}`).emit("message:received", populatedMessage);
                });

                if (callback) {
                    callback({ success: true, message: populatedMessage });
                }
            } catch (error) {
                if (callback) callback({ success: false, error: error.message });
                socket.emit("message:error", { error: error.message || "Failed to send message" });
            }
        });

        /**
         * Event: chat:typing
         * Signals that a user is typing a message to their friend
         */
        socket.on("chat:typing", async (data) => {
            const { conversationId, isTyping } = data;
            if (!conversationId) return;

            try {
                const conversation = await Conversation.findById(conversationId);
                if (!conversation) return;

                const isParticipant = conversation.participants.some(p => p.toString() === userId);
                if (!isParticipant) return;

                const otherParticipantId = conversation.participants.find(p => p.toString() !== userId);
                if (otherParticipantId) {
                    io.to(`user:${otherParticipantId.toString()}`).emit("chat:typing_update", {
                        conversationId,
                        userId,
                        isTyping: !!isTyping
                    });
                }
            } catch (error) {
                // Silently swallow background socket failures to maintain app flow
            }
        });

        /**
         * Event: message:read
         * Updates read/unread status on messages in a conversation
         */
        socket.on("message:read", async (data) => {
            const { conversationId } = data;
            if (!conversationId) return;

            try {
                const conversation = await Conversation.findById(conversationId);
                if (!conversation) return;

                const isParticipant = conversation.participants.some(p => p.toString() === userId);
                if (!isParticipant) return;

                // Update other participant's messages as read
                await Message.updateMany(
                    { conversation: conversationId, sender: { $ne: userId }, isRead: false },
                    { $set: { isRead: true } }
                );

                const otherParticipantId = conversation.participants.find(p => p.toString() !== userId);
                if (otherParticipantId) {
                    io.to(`user:${otherParticipantId.toString()}`).emit("chat:read_receipt", {
                        conversationId,
                        readBy: userId
                    });
                }
            } catch (error) {
                // Silently swallow read receipt errors to avoid disrupting runtime connection
            }
        });

        // Handle client disconnection
        socket.on("disconnect", () => {
            const sockets = userSocketMap.get(userId);
            if (sockets) {
                sockets.delete(socket.id);
                if (sockets.size === 0) {
                    userSocketMap.delete(userId);
                    // Broadcast offline status update to all related users
                    relatedUserIds.forEach(id => {
                        io.to(`user:${id}`).emit("presence:update", {
                            userId,
                            status: "offline"
                        });
                    });
                }
            }
        });
    });
};
