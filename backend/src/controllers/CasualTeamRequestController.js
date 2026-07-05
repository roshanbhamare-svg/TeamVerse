import mongoose from "mongoose";
import { CasualTeam } from "../models/CasualTeam.models.js";
import { CasualTeamRequest } from "../models/CasualTeamRequest.models.js";
import { Friend } from "../models/Friend.models.js";
import { Conversation } from "../models/Conversation.models.js";
import { ApiError } from "../utils/APIerror.js";
import { ApiResponse } from "../utils/APIresponse.js";

// Send Casual Team Invitation
// Body can accept userIds (array of ObjectIds) to allow inviting multiple friends at once
const sendCasualTeamInvitations = async (req, res) => {
    try {
        const { teamId } = req.params;
        const { userIds } = req.body; // Array of friend user IDs
        const senderId = req.user._id;

        if (!mongoose.Types.ObjectId.isValid(teamId)) {
            return res.status(400).json(
                new ApiError(400, "Invalid Team ID")
            );
        }

        if (!userIds || !Array.isArray(userIds) || userIds.length === 0) {
            return res.status(400).json(
                new ApiError(400, "At least one friend user ID must be provided in userIds array")
            );
        }

        const team = await CasualTeam.findById(teamId);
        if (!team) {
            return res.status(404).json(
                new ApiError(404, "Casual Team not found")
            );
        }

        // Authorization check: Only Leader or Co-Leader can invite
        const senderMember = team.members.find(m => m.user.toString() === senderId.toString());
        if (!senderMember || !["Leader", "Co-Leader"].includes(senderMember.role)) {
            return res.status(403).json(
                new ApiError(403, "Access Denied: Only the team Leader or Co-Leaders can invite players")
            );
        }

        // Verify capacity limit
        if (team.members.length >= team.maxMembers) {
            return res.status(400).json(
                new ApiError(400, "This team is already full")
            );
        }

        const invitations = [];
        const skipped = [];

        for (const userId of userIds) {
            if (!mongoose.Types.ObjectId.isValid(userId)) {
                skipped.push({ userId, reason: "Invalid User ID" });
                continue;
            }

            // Verify they are on the sender's Friends list
            const isFriend = await Friend.findOne({
                $or: [
                    { user1: senderId, user2: userId },
                    { user1: userId, user2: senderId }
                ]
            });

            if (!isFriend) {
                skipped.push({ userId, reason: "Not on friends list" });
                continue;
            }

            // Verify target is not already a member
            const isMember = team.members.some(m => m.user.toString() === userId.toString());
            if (isMember) {
                skipped.push({ userId, reason: "Already a member of this team" });
                continue;
            }

            // Verify duplicate pending request/invitation
            const existingRequest = await CasualTeamRequest.findOne({
                team: teamId,
                user: userId,
                status: "Pending"
            });

            if (existingRequest) {
                skipped.push({ userId, reason: "Invitation already pending" });
                continue;
            }

            const invitation = await CasualTeamRequest.create({
                team: teamId,
                user: userId,
                sender: senderId,
                status: "Pending"
            });

            invitations.push(invitation);
        }

        return res.status(201).json(
            new ApiResponse(
                201,
                { invitations, skipped },
                "Casual Team Invitations Processed Successfully"
            )
        );

    } catch (error) {
        return res.status(500).json(
            new ApiError(500, error.message || "Internal Server Error")
        );
    }
};

// Accept Casual Team Invitation
const acceptCasualTeamInvitation = async (req, res) => {
    try {
        const { requestId } = req.params;
        const userId = req.user._id;

        if (!mongoose.Types.ObjectId.isValid(requestId)) {
            return res.status(400).json(
                new ApiError(400, "Invalid Request ID")
            );
        }

        const request = await CasualTeamRequest.findById(requestId).populate("team");
        if (!request) {
            return res.status(404).json(
                new ApiError(404, "Invitation not found")
            );
        }

        if (request.user.toString() !== userId.toString()) {
            return res.status(403).json(
                new ApiError(403, "Access Denied: You cannot accept an invitation that is not sent to you")
            );
        }

        if (request.status !== "Pending") {
            return res.status(400).json(
                new ApiError(400, `Invitation cannot be accepted because it is already '${request.status}'`)
            );
        }

        const team = request.team;
        if (!team) {
            return res.status(404).json(
                new ApiError(404, "Associated casual team no longer exists")
            );
        }

        // Check capacity
        if (team.members.length >= team.maxMembers) {
            return res.status(400).json(
                new ApiError(400, "Cannot accept: The team is already full")
            );
        }

        // Double check target user is not already a member
        const isAlreadyMember = team.members.some(m => m.user.toString() === userId.toString());
        if (isAlreadyMember) {
            request.status = "Accepted";
            await request.save();
            return res.status(400).json(
                new ApiError(400, "You are already a member of this team")
            );
        }

        // Accept request
        request.status = "Accepted";
        await request.save();

        // Add member
        team.members.push({
            user: userId,
            role: "Member"
        });
        await team.save();

        // Add to group chat conversation participants
        await Conversation.updateOne(
            { casualTeam: team._id },
            { $addToSet: { participants: userId } }
        );

        return res.status(200).json(
            new ApiResponse(
                200,
                team,
                "Invitation Accepted. Member added to team successfully."
            )
        );

    } catch (error) {
        return res.status(500).json(
            new ApiError(500, error.message || "Internal Server Error")
        );
    }
};

// Reject Casual Team Invitation
const rejectCasualTeamInvitation = async (req, res) => {
    try {
        const { requestId } = req.params;
        const userId = req.user._id;

        if (!mongoose.Types.ObjectId.isValid(requestId)) {
            return res.status(400).json(
                new ApiError(400, "Invalid Request ID")
            );
        }

        const request = await CasualTeamRequest.findById(requestId);
        if (!request) {
            return res.status(404).json(
                new ApiError(404, "Invitation not found")
            );
        }

        if (request.user.toString() !== userId.toString()) {
            return res.status(403).json(
                new ApiError(403, "Access Denied: You cannot reject an invitation that is not sent to you")
            );
        }

        if (request.status !== "Pending") {
            return res.status(400).json(
                new ApiError(400, `Invitation cannot be rejected because it is already '${request.status}'`)
            );
        }

        request.status = "Rejected";
        await request.save();

        return res.status(200).json(
            new ApiResponse(
                200,
                request,
                "Invitation Rejected Successfully"
            )
        );

    } catch (error) {
        return res.status(500).json(
            new ApiError(500, error.message || "Internal Server Error")
        );
    }
};

// Get Pending Invitations for Logged-in User
const getPendingInvitations = async (req, res) => {
    try {
        const userId = req.user._id;

        const invitations = await CasualTeamRequest.find({
            user: userId,
            status: "Pending"
        })
        .populate("team", "name game description visibility maxMembers")
        .populate("sender", "username avatar");

        return res.status(200).json(
            new ApiResponse(
                200,
                invitations,
                "Pending Casual Team Invitations Fetched Successfully"
            )
        );

    } catch (error) {
        return res.status(500).json(
            new ApiError(500, error.message || "Internal Server Error")
        );
    }
};

export {
    sendCasualTeamInvitations,
    acceptCasualTeamInvitation,
    rejectCasualTeamInvitation,
    getPendingInvitations
};
