import mongoose from "mongoose";
import { LFGPost } from "../models/LFGPost.models.js";
import { LFGApplication } from "../models/LFGApplication.models.js";
import { Conversation } from "../models/Conversation.models.js";
import { Message } from "../models/Message.models.js";
import { GameProfile } from "../models/Gameprofile.models.js";
import { ApiError } from "../utils/APIerror.js";
import { ApiResponse } from "../utils/ApiResponse.js";

// Helper to auto-expire posts
const checkAndExpirePosts = async (profileIds) => {
    const now = new Date();
    await LFGPost.updateMany(
        {
            gameProfile: { $in: profileIds },
            status: "Open",
            expiryTime: { $lte: now }
        },
        {
            $set: { status: "Expired" }
        }
    );
};

// Create LFG Post
const createLFGPost = async (req, res) => {
    try {
        const {
            title,
            description,
            requiredRank,
            playersNeeded,
            expiryTime,
            visibility
        } = req.body;

        const leaderId = req.user._id;
        const gameProfileId = req.gameProfile._id;

        if (!title || !playersNeeded) {
            return res.status(400).json(new ApiError(400, "Title and Players Needed are required"));
        }

        // Expiry calculation: default to 10 minutes if not selected
        let finalExpiryTime = expiryTime ? new Date(expiryTime) : new Date(Date.now() + 10 * 60 * 1000);
        if (isNaN(finalExpiryTime.getTime())) {
            finalExpiryTime = new Date(Date.now() + 10 * 60 * 1000);
        }

        const maxMembers = Number(playersNeeded) + 1;

        const post = await LFGPost.create({
            leader: leaderId,
            gameProfile: gameProfileId,
            title: title.trim(),
            description: description ? description.trim() : "",
            requiredRank: requiredRank || "",
            playersNeeded: Number(playersNeeded),
            maxMembers,
            members: [leaderId],
            status: "Open",
            expiryTime: finalExpiryTime,
            visibility: visibility || "Public"
        });

        // Automatically create lobby group chat
        const conversation = await Conversation.create({
            participants: [leaderId],
            chatType: "group"
        });

        post.conversation = conversation._id;
        await post.save();

        return res.status(201).json(new ApiResponse(201, post, "LFG Post created successfully"));
    } catch (error) {
        return res.status(500).json(new ApiError(500, error.message || "Internal Server Error"));
    }
};

// Get LFG Feed (with filters, search, and pagination)
const getLFGFeed = async (req, res) => {
    try {
        const gameName = req.gameName;

        // Find all game profiles belonging to the same game
        const matchingProfiles = await GameProfile.find({ gameName }).select("_id");
        const profileIds = matchingProfiles.map(p => p._id);

        // Auto expire posts for this game
        await checkAndExpirePosts(profileIds);

        const {
            rank,
            onlyOpen,
            onlyActive,
            search,
            page = 1,
            limit = 10
        } = req.query;

        const query = {
            gameProfile: { $in: profileIds },
            visibility: "Public"
        };

        // Exclude Expired/Cancelled/Closed posts from public feed
        query.status = { $nin: ["Expired", "Cancelled", "Closed"] };

        if (onlyOpen === "true" || onlyOpen === true) {
            query.status = "Open";
        }

        if (onlyActive === "true" || onlyActive === true) {
            query.status = { $in: ["Open", "Full"] };
        }

        if (rank) {
            query.requiredRank = rank;
        }

        if (search) {
            query.title = { $regex: search, $options: "i" };
        }

        const skip = (Number(page) - 1) * Number(limit);

        const posts = await LFGPost.find(query)
            .populate("leader", "username avatar")
            .populate("gameProfile", "gameUID rank level playStyle")
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(Number(limit));

        // Inject default or virtual reputation for UI display
        const postsWithReputation = posts.map(post => {
            const postObj = post.toObject();
            if (postObj.leader) {
                postObj.leader.reputation = "95%";
            }
            return postObj;
        });

        const total = await LFGPost.countDocuments(query);

        return res.status(200).json(new ApiResponse(200, {
            posts: postsWithReputation,
            page: Number(page),
            pages: Math.ceil(total / limit),
            total
        }, "LFG Feed fetched successfully"));
    } catch (error) {
        return res.status(500).json(new ApiError(500, error.message || "Internal Server Error"));
    }
};

// Get LFG Post Details
const getLFGPostDetails = async (req, res) => {
    try {
        const { postId } = req.params;

        if (!mongoose.Types.ObjectId.isValid(postId)) {
            return res.status(400).json(new ApiError(400, "Invalid Post ID"));
        }

        const post = await LFGPost.findById(postId);
        if (!post) {
            return res.status(404).json(new ApiError(404, "LFG Post not found"));
        }

        // Perform lazy check of expiry before returning details
        if (post.status === "Open" && post.expiryTime < new Date()) {
            post.status = "Expired";
            await post.save();
        }

        const detailedPost = await LFGPost.findById(postId)
            .populate("leader", "username avatar")
            .populate("gameProfile", "gameUID rank level playStyle")
            .populate("members", "username avatar bio languages country discordUsername")
            .populate("conversation");

        // Fetch applications count
        const applicationsCount = await LFGApplication.countDocuments({
            lfgPost: postId,
            status: "Pending"
        });

        const postObj = detailedPost.toObject();
        postObj.applicationsCount = applicationsCount;
        if (postObj.leader) {
            postObj.leader.reputation = "95%";
        }

        return res.status(200).json(new ApiResponse(200, postObj, "LFG Post Details fetched successfully"));
    } catch (error) {
        return res.status(500).json(new ApiError(500, error.message || "Internal Server Error"));
    }
};

// Apply to LFG Post
const applyToLFGPost = async (req, res) => {
    try {
        const { postId } = req.params;
        const userId = req.user._id;

        if (!mongoose.Types.ObjectId.isValid(postId)) {
            return res.status(400).json(new ApiError(400, "Invalid Post ID"));
        }

        const post = await LFGPost.findById(postId);
        if (!post) {
            return res.status(404).json(new ApiError(404, "LFG Post not found"));
        }

        // Check expiry lazily
        if (post.status === "Open" && post.expiryTime < new Date()) {
            post.status = "Expired";
            await post.save();
        }

        if (post.status === "Expired") {
            return res.status(400).json(new ApiError(400, "Cannot apply: This lobby is expired"));
        }

        if (post.status === "Closed" || post.status === "Cancelled") {
            return res.status(400).json(new ApiError(400, "Cannot apply: This lobby is closed or cancelled"));
        }

        if (post.status === "Full" || post.members.length >= post.maxMembers) {
            return res.status(400).json(new ApiError(400, "Cannot apply: This lobby is full"));
        }

        if (post.leader.toString() === userId.toString()) {
            return res.status(400).json(new ApiError(400, "Cannot apply: You are the leader of this lobby"));
        }

        if (post.members.includes(userId)) {
            return res.status(400).json(new ApiError(400, "Cannot apply: You are already a member of this lobby"));
        }

        // Check if application already exists
        const existingApp = await LFGApplication.findOne({ lfgPost: postId, applicant: userId });
        if (existingApp) {
            if (existingApp.status === "Pending") {
                return res.status(400).json(new ApiError(400, "You have already applied to this lobby"));
            } else if (existingApp.status === "Accepted") {
                return res.status(400).json(new ApiError(400, "Your application has already been accepted"));
            } else {
                // If rejected or cancelled, let them apply again by updating status to Pending
                existingApp.status = "Pending";
                await existingApp.save();
                return res.status(200).json(new ApiResponse(200, existingApp, "LFG Application resubmitted successfully"));
            }
        }

        const application = await LFGApplication.create({
            lfgPost: postId,
            applicant: userId,
            status: "Pending"
        });

        return res.status(201).json(new ApiResponse(201, application, "Applied to LFG Lobby successfully"));
    } catch (error) {
        return res.status(500).json(new ApiError(500, error.message || "Internal Server Error"));
    }
};

// Cancel Application
const cancelLFGApplication = async (req, res) => {
    try {
        const { postId } = req.params;
        const userId = req.user._id;

        if (!mongoose.Types.ObjectId.isValid(postId)) {
            return res.status(400).json(new ApiError(400, "Invalid Post ID"));
        }

        const app = await LFGApplication.findOne({ lfgPost: postId, applicant: userId });
        if (!app) {
            return res.status(404).json(new ApiError(404, "No application found to cancel"));
        }

        if (app.status !== "Pending") {
            return res.status(400).json(new ApiError(400, `Cannot cancel application with status: ${app.status}`));
        }

        app.status = "Cancelled";
        await app.save();

        return res.status(200).json(new ApiResponse(200, app, "Application cancelled successfully"));
    } catch (error) {
        return res.status(500).json(new ApiError(500, error.message || "Internal Server Error"));
    }
};

// Get LFG Applications (Leader only)
const getLFGApplications = async (req, res) => {
    try {
        const { postId } = req.params;
        const userId = req.user._id;

        if (!mongoose.Types.ObjectId.isValid(postId)) {
            return res.status(400).json(new ApiError(400, "Invalid Post ID"));
        }

        const post = await LFGPost.findById(postId);
        if (!post) {
            return res.status(404).json(new ApiError(404, "LFG Post not found"));
        }

        if (post.leader.toString() !== userId.toString()) {
            return res.status(403).json(new ApiError(403, "Access Denied: Only the leader can view applications"));
        }

        const apps = await LFGApplication.find({ lfgPost: postId, status: "Pending" })
            .populate("applicant", "username avatar bio languages country discordUsername");

        return res.status(200).json(new ApiResponse(200, apps, "LFG Applications fetched successfully"));
    } catch (error) {
        return res.status(500).json(new ApiError(500, error.message || "Internal Server Error"));
    }
};

// Handle Application (Accept / Reject) (Leader only)
const handleLFGApplication = async (req, res) => {
    try {
        const { applicationId } = req.params;
        const { status } = req.body; // "Accepted" or "Rejected"
        const userId = req.user._id;

        if (!mongoose.Types.ObjectId.isValid(applicationId)) {
            return res.status(400).json(new ApiError(400, "Invalid Application ID"));
        }

        if (!["Accepted", "Rejected"].includes(status)) {
            return res.status(400).json(new ApiError(400, "Invalid status: Must be Accepted or Rejected"));
        }

        const app = await LFGApplication.findById(applicationId);
        if (!app) {
            return res.status(404).json(new ApiError(404, "Application not found"));
        }

        const post = await LFGPost.findById(app.lfgPost);
        if (!post) {
            return res.status(404).json(new ApiError(404, "LFG Post not found"));
        }

        if (post.leader.toString() !== userId.toString()) {
            return res.status(403).json(new ApiError(403, "Access Denied: Only the leader can handle applications"));
        }

        if (post.status === "Expired") {
            return res.status(400).json(new ApiError(400, "Cannot accept application: Lobby has expired"));
        }

        if (status === "Accepted") {
            if (post.members.length >= post.maxMembers) {
                return res.status(400).json(new ApiError(400, "Lobby is already full"));
            }

            // Add player to members list
            if (!post.members.includes(app.applicant)) {
                post.members.push(app.applicant);
            }

            // Add participant to group chat
            if (post.conversation) {
                const conv = await Conversation.findById(post.conversation);
                if (conv && !conv.participants.includes(app.applicant)) {
                    conv.participants.push(app.applicant);
                    await conv.save();
                }
            }

            // Update status if full
            if (post.members.length >= post.maxMembers) {
                post.status = "Closed"; // Automatically change status to Closed when full
            }

            await post.save();
        }

        app.status = status;
        await app.save();

        return res.status(200).json(new ApiResponse(200, app, `Application ${status} successfully`));
    } catch (error) {
        return res.status(500).json(new ApiError(500, error.message || "Internal Server Error"));
    }
};

// Remove LFG Member (Leader only)
const removeLFGMember = async (req, res) => {
    try {
        const { postId, userId } = req.params;
        const leaderId = req.user._id;

        if (!mongoose.Types.ObjectId.isValid(postId) || !mongoose.Types.ObjectId.isValid(userId)) {
            return res.status(400).json(new ApiError(400, "Invalid Post ID or User ID"));
        }

        const post = await LFGPost.findById(postId);
        if (!post) {
            return res.status(404).json(new ApiError(404, "LFG Post not found"));
        }

        if (post.leader.toString() !== leaderId.toString()) {
            return res.status(403).json(new ApiError(403, "Access Denied: Only the leader can remove members"));
        }

        if (userId.toString() === leaderId.toString()) {
            return res.status(400).json(new ApiError(400, "Leader cannot remove himself"));
        }

        // Remove from members list
        post.members = post.members.filter(m => m.toString() !== userId.toString());

        // Automatically change status back to Open if it was Closed or Full
        if (post.members.length < post.maxMembers && post.status === "Closed") {
            post.status = "Open";
        }

        await post.save();

        // Remove from chat participants
        if (post.conversation) {
            const conv = await Conversation.findById(post.conversation);
            if (conv) {
                conv.participants = conv.participants.filter(p => p.toString() !== userId.toString());
                await conv.save();
            }
        }

        // Remove/Reject existing accepted application so they can re-apply if leader permits
        await LFGApplication.updateMany(
            { lfgPost: postId, applicant: userId, status: "Accepted" },
            { $set: { status: "Rejected" } }
        );

        return res.status(200).json(new ApiResponse(200, null, "Member removed successfully"));
    } catch (error) {
        return res.status(500).json(new ApiError(500, error.message || "Internal Server Error"));
    }
};

// Leave LFG Lobby
const leaveLFGLobby = async (req, res) => {
    try {
        const { postId } = req.params;
        const userId = req.user._id;

        if (!mongoose.Types.ObjectId.isValid(postId)) {
            return res.status(400).json(new ApiError(400, "Invalid Post ID"));
        }

        const post = await LFGPost.findById(postId);
        if (!post) {
            return res.status(404).json(new ApiError(404, "LFG Post not found"));
        }

        if (post.leader.toString() === userId.toString()) {
            return res.status(400).json(new ApiError(400, "Leader cannot leave. Use Close Lobby instead"));
        }

        if (!post.members.includes(userId)) {
            return res.status(400).json(new ApiError(400, "You are not a member of this lobby"));
        }

        // Remove from members list
        post.members = post.members.filter(m => m.toString() !== userId.toString());

        // Reopen lobby if it was full/closed
        if (post.members.length < post.maxMembers && post.status === "Closed") {
            post.status = "Open";
        }

        await post.save();

        // Remove from conversation participants
        if (post.conversation) {
            const conv = await Conversation.findById(post.conversation);
            if (conv) {
                conv.participants = conv.participants.filter(p => p.toString() !== userId.toString());
                await conv.save();
            }
        }

        // Set application back to Cancelled
        await LFGApplication.updateOne(
            { lfgPost: postId, applicant: userId, status: "Accepted" },
            { $set: { status: "Cancelled" } }
        );

        return res.status(200).json(new ApiResponse(200, null, "Left lobby successfully"));
    } catch (error) {
        return res.status(500).json(new ApiError(500, error.message || "Internal Server Error"));
    }
};

// Close LFG Lobby
const closeLFGLobby = async (req, res) => {
    try {
        const { postId } = req.params;
        const userId = req.user._id;

        if (!mongoose.Types.ObjectId.isValid(postId)) {
            return res.status(400).json(new ApiError(400, "Invalid Post ID"));
        }

        const post = await LFGPost.findById(postId);
        if (!post) {
            return res.status(404).json(new ApiError(404, "LFG Post not found"));
        }

        if (post.leader.toString() !== userId.toString()) {
            return res.status(403).json(new ApiError(403, "Access Denied: Only the leader can close the lobby"));
        }

        post.status = "Closed";
        await post.save();

        return res.status(200).json(new ApiResponse(200, post, "Lobby closed successfully"));
    } catch (error) {
        return res.status(500).json(new ApiError(500, error.message || "Internal Server Error"));
    }
};

// Delete LFG Lobby
const deleteLFGLobby = async (req, res) => {
    try {
        const { postId } = req.params;
        const userId = req.user._id;

        if (!mongoose.Types.ObjectId.isValid(postId)) {
            return res.status(400).json(new ApiError(400, "Invalid Post ID"));
        }

        const post = await LFGPost.findById(postId);
        if (!post) {
            return res.status(404).json(new ApiError(404, "LFG Post not found"));
        }

        if (post.leader.toString() !== userId.toString()) {
            return res.status(403).json(new ApiError(403, "Access Denied: Only the leader can delete the lobby"));
        }

        post.status = "Cancelled";
        await post.save();

        // Delete applications associated with this post
        await LFGApplication.deleteMany({ lfgPost: postId });

        return res.status(200).json(new ApiResponse(200, null, "Lobby deleted/cancelled successfully"));
    } catch (error) {
        return res.status(500).json(new ApiError(500, error.message || "Internal Server Error"));
    }
};

// Chat feature: Get Messages
const getLFGLobbyMessages = async (req, res) => {
    try {
        const { postId } = req.params;
        const userId = req.user._id;

        const post = await LFGPost.findById(postId);
        if (!post) {
            return res.status(404).json(new ApiError(404, "Lobby not found"));
        }

        // Verify member or leader
        const isMember = post.members.some(m => m.toString() === userId.toString());
        if (!isMember && post.leader.toString() !== userId.toString()) {
            return res.status(403).json(new ApiError(403, "Access Denied: You must be an accepted member of this lobby to view chat"));
        }

        if (!post.conversation) {
            return res.status(200).json(new ApiResponse(200, [], "No messages yet"));
        }

        const messages = await Message.find({ conversation: post.conversation })
            .sort({ createdAt: 1 })
            .populate("sender", "username avatar");

        return res.status(200).json(new ApiResponse(200, messages, "Chat messages fetched successfully"));
    } catch (error) {
        return res.status(500).json(new ApiError(500, error.message || "Internal Server Error"));
    }
};

// Chat feature: Send Message
const sendLFGLobbyMessage = async (req, res) => {
    try {
        const { postId } = req.params;
        const { content } = req.body;
        const userId = req.user._id;

        if (!content || content.trim() === "") {
            return res.status(400).json(new ApiError(400, "Message content is required"));
        }

        const post = await LFGPost.findById(postId);
        if (!post) {
            return res.status(404).json(new ApiError(404, "Lobby not found"));
        }

        // Verify member or leader
        const isMember = post.members.some(m => m.toString() === userId.toString());
        if (!isMember && post.leader.toString() !== userId.toString()) {
            return res.status(403).json(new ApiError(403, "Access Denied: You must be an accepted member of this lobby to send chat"));
        }

        if (!post.conversation) {
            return res.status(400).json(new ApiError(400, "Lobby chat is not initialized"));
        }

        const message = await Message.create({
            sender: userId,
            conversation: post.conversation,
            content: content.trim()
        });

        // Update conversation last message
        await Conversation.findByIdAndUpdate(post.conversation, {
            lastMessage: message._id
        });

        const populatedMsg = await Message.findById(message._id).populate("sender", "username avatar");

        return res.status(201).json(new ApiResponse(201, populatedMsg, "Message sent successfully"));
    } catch (error) {
        return res.status(500).json(new ApiError(500, error.message || "Internal Server Error"));
    }
};

export {
    createLFGPost,
    getLFGFeed,
    getLFGPostDetails,
    applyToLFGPost,
    cancelLFGApplication,
    getLFGApplications,
    handleLFGApplication,
    removeLFGMember,
    leaveLFGLobby,
    closeLFGLobby,
    deleteLFGLobby,
    getLFGLobbyMessages,
    sendLFGLobbyMessage
};
