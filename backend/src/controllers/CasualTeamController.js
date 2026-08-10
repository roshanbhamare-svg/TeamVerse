import mongoose from "mongoose";
import { CasualTeam } from "../models/CasualTeam.models.js";
import { CasualTeamRequest } from "../models/CasualTeamRequest.models.js";
import { Conversation } from "../models/Conversation.models.js";
import { User } from "../models/User.models.js";
import { ApiError } from "../utils/APIerror.js";
import { ApiResponse } from "../utils/APIresponse.js";
import { isUserOnline } from "../socket.js";

// Create Casual Team — game is automatically set from the active game context
const createCasualTeam = async (req, res) => {
    try {
        const { name, description, visibility, maxMembers } = req.body;
        const leaderId = req.user._id;

        // game is derived from the active game context, not the request body
        const game = req.gameName;

        if (!name) {
            return res.status(400).json(
                new ApiError(400, "Team name is required")
            );
        }

        // Check duplicate name (case-insensitive)
        const existingTeam = await CasualTeam.findOne({
            name: { $regex: new RegExp("^" + name.trim() + "$", "i") }
        });

        if (existingTeam) {
            return res.status(400).json(
                new ApiError(400, `Casual Team name '${name}' is already taken`)
            );
        }

        const team = await CasualTeam.create({
            name: name.trim(),
            game,
            description: description ? description.trim() : "",
            visibility: visibility || "Public",
            maxMembers: maxMembers !== undefined ? Number(maxMembers) : 5,
            leader: leaderId,
            members: [
                {
                    user: leaderId,
                    role: "Leader"
                }
            ]
        });

        // Automatically create its own group chat conversation
        const conversation = await Conversation.create({
            participants: [leaderId],
            chatType: "group",
            casualTeam: team._id
        });

        return res.status(201).json(
            new ApiResponse(
                201,
                { team, conversationId: conversation._id },
                "Casual Team Created Successfully"
            )
        );

    } catch (error) {
        return res.status(500).json(
            new ApiError(500, error.message || "Internal Server Error")
        );
    }
};

// Get Casual Team Details
const getCasualTeamDetails = async (req, res) => {
    try {
        const { teamId } = req.params;

        if (!mongoose.Types.ObjectId.isValid(teamId)) {
            return res.status(400).json(
                new ApiError(400, "Invalid Team ID")
            );
        }

        const team = await CasualTeam.findById(teamId)
            .populate("members.user", "username avatar bio country languages discordUsername profileCompleted")
            .populate("leader", "username avatar");

        if (!team) {
            return res.status(404).json(
                new ApiError(404, "Casual Team not found")
            );
        }

        const teamObj = team.toObject();
        teamObj.members = teamObj.members.map(member => ({
            ...member,
            isOnline: isUserOnline(member.user._id)
        }));

        return res.status(200).json(
            new ApiResponse(
                200,
                teamObj,
                "Casual Team Details Fetched Successfully"
            )
        );

    } catch (error) {
        return res.status(500).json(
            new ApiError(500, error.message || "Internal Server Error")
        );
    }
};

// Get My Casual Teams — scoped to the active game context
const getMyCasualTeams = async (req, res) => {
    try {
        const userId = req.user._id;

        const teams = await CasualTeam.find({
            "members.user": userId,
            game: { $regex: new RegExp("^" + req.gameName + "$", "i") }
        }).populate("leader", "username avatar");

        return res.status(200).json(
            new ApiResponse(
                200,
                teams,
                "My Casual Teams Fetched Successfully"
            )
        );

    } catch (error) {
        return res.status(500).json(
            new ApiError(500, error.message || "Internal Server Error")
        );
    }
};

// Update Casual Team (Leader only)
const updateCasualTeam = async (req, res) => {
    try {
        const { teamId } = req.params;
        const { description, visibility, maxMembers } = req.body;

        if (!mongoose.Types.ObjectId.isValid(teamId)) {
            return res.status(400).json(
                new ApiError(400, "Invalid Team ID")
            );
        }

        const team = await CasualTeam.findById(teamId);
        if (!team) {
            return res.status(404).json(
                new ApiError(404, "Casual Team not found")
            );
        }

        // Leader check
        if (team.leader.toString() !== req.user._id.toString()) {
            return res.status(403).json(
                new ApiError(403, "Access Denied: Only the team leader can edit team settings")
            );
        }

        if (maxMembers !== undefined) {
            const newLimit = Number(maxMembers);
            if (newLimit < team.members.length) {
                return res.status(400).json(
                    new ApiError(400, `Cannot shrink team capacity to ${newLimit} because there are currently ${team.members.length} members`)
                );
            }
            team.maxMembers = newLimit;
        }

        if (description !== undefined) team.description = description.trim();
        if (visibility !== undefined) team.visibility = visibility;

        await team.save();

        return res.status(200).json(
            new ApiResponse(
                200,
                team,
                "Casual Team Settings Updated Successfully"
            )
        );

    } catch (error) {
        return res.status(500).json(
            new ApiError(500, error.message || "Internal Server Error")
        );
    }
};

// Delete Casual Team (Leader only)
const deleteCasualTeam = async (req, res) => {
    try {
        const { teamId } = req.params;

        if (!mongoose.Types.ObjectId.isValid(teamId)) {
            return res.status(400).json(
                new ApiError(400, "Invalid Team ID")
            );
        }

        const team = await CasualTeam.findById(teamId);
        if (!team) {
            return res.status(404).json(
                new ApiError(404, "Casual Team not found")
            );
        }

        // Leader check
        if (team.leader.toString() !== req.user._id.toString()) {
            return res.status(403).json(
                new ApiError(403, "Access Denied: Only the team leader can delete this team")
            );
        }

        await CasualTeam.findByIdAndDelete(teamId);
        await CasualTeamRequest.deleteMany({ team: teamId });
        await Conversation.deleteMany({ casualTeam: teamId });

        return res.status(200).json(
            new ApiResponse(
                200,
                {},
                "Casual Team Deleted Successfully"
            )
        );

    } catch (error) {
        return res.status(500).json(
            new ApiError(500, error.message || "Internal Server Error")
        );
    }
};

// Leave Casual Team (Any member other than Leader)
const leaveCasualTeam = async (req, res) => {
    try {
        const { teamId } = req.params;
        const userId = req.user._id;

        if (!mongoose.Types.ObjectId.isValid(teamId)) {
            return res.status(400).json(
                new ApiError(400, "Invalid Team ID")
            );
        }

        const team = await CasualTeam.findById(teamId);
        if (!team) {
            return res.status(404).json(
                new ApiError(404, "Casual Team not found")
            );
        }

        const memberIndex = team.members.findIndex(m => m.user.toString() === userId.toString());
        if (memberIndex === -1) {
            return res.status(400).json(
                new ApiError(400, "You are not a member of this team")
            );
        }

        // Prevent leader from leaving directly
        if (team.leader.toString() === userId.toString()) {
            return res.status(400).json(
                new ApiError(400, "As team leader, you cannot leave. Transfer leadership or delete the team instead.")
            );
        }

        team.members.splice(memberIndex, 1);
        await team.save();

        // Remove from conversation
        await Conversation.updateOne(
            { casualTeam: teamId },
            { $pull: { participants: userId } }
        );

        return res.status(200).json(
            new ApiResponse(
                200,
                {},
                "You have successfully left the team"
            )
        );

    } catch (error) {
        return res.status(500).json(
            new ApiError(500, error.message || "Internal Server Error")
        );
    }
};

// Remove Member (Leader only)
const removeCasualMember = async (req, res) => {
    try {
        const { teamId } = req.params;
        const { userId } = req.body;

        if (!mongoose.Types.ObjectId.isValid(teamId) || !mongoose.Types.ObjectId.isValid(userId)) {
            return res.status(400).json(
                new ApiError(400, "Invalid Team ID or User ID")
            );
        }

        const team = await CasualTeam.findById(teamId);
        if (!team) {
            return res.status(404).json(
                new ApiError(404, "Casual Team not found")
            );
        }

        // Leader check (as requested: "only the Leader can transfer leadership, remove Co-Leaders, edit team settings, or delete the team.")
        if (team.leader.toString() !== req.user._id.toString()) {
            return res.status(403).json(
                new ApiError(403, "Access Denied: Only the team leader can remove members")
            );
        }

        const targetMember = team.members.find(m => m.user.toString() === userId.toString());
        if (!targetMember) {
            return res.status(400).json(
                new ApiError(400, "Target user is not a member of this team")
            );
        }

        if (targetMember.role === "Leader") {
            return res.status(400).json(
                new ApiError(400, "Cannot remove the leader from the team")
            );
        }

        team.members = team.members.filter(m => m.user.toString() !== userId.toString());
        await team.save();

        // Remove from conversation
        await Conversation.updateOne(
            { casualTeam: teamId },
            { $pull: { participants: userId } }
        );

        return res.status(200).json(
            new ApiResponse(
                200,
                team,
                "Member Removed Successfully"
            )
        );

    } catch (error) {
        return res.status(500).json(
            new ApiError(500, error.message || "Internal Server Error")
        );
    }
};

// Promote Member to Co-Leader (Leader only)
const promoteToCoLeader = async (req, res) => {
    try {
        const { teamId } = req.params;
        const { userId } = req.body;

        if (!mongoose.Types.ObjectId.isValid(teamId) || !mongoose.Types.ObjectId.isValid(userId)) {
            return res.status(400).json(
                new ApiError(400, "Invalid Team ID or User ID")
            );
        }

        const team = await CasualTeam.findById(teamId);
        if (!team) {
            return res.status(404).json(
                new ApiError(404, "Casual Team not found")
            );
        }

        // Leader check
        if (team.leader.toString() !== req.user._id.toString()) {
            return res.status(403).json(
                new ApiError(403, "Access Denied: Only the team leader can promote members")
            );
        }

        const member = team.members.find(m => m.user.toString() === userId.toString());
        if (!member) {
            return res.status(400).json(
                new ApiError(400, "User is not a member of this team")
            );
        }

        if (member.role === "Leader" || member.role === "Co-Leader") {
            return res.status(400).json(
                new ApiError(400, `User is already a ${member.role}`)
            );
        }

        member.role = "Co-Leader";
        await team.save();

        return res.status(200).json(
            new ApiResponse(
                200,
                team,
                "Member Promoted to Co-Leader Successfully"
            )
        );

    } catch (error) {
        return res.status(500).json(
            new ApiError(500, error.message || "Internal Server Error")
        );
    }
};

// Demote Co-Leader to Member (Leader only)
const demoteCoLeader = async (req, res) => {
    try {
        const { teamId } = req.params;
        const { userId } = req.body;

        if (!mongoose.Types.ObjectId.isValid(teamId) || !mongoose.Types.ObjectId.isValid(userId)) {
            return res.status(400).json(
                new ApiError(400, "Invalid Team ID or User ID")
            );
        }

        const team = await CasualTeam.findById(teamId);
        if (!team) {
            return res.status(404).json(
                new ApiError(404, "Casual Team not found")
            );
        }

        // Leader check
        if (team.leader.toString() !== req.user._id.toString()) {
            return res.status(403).json(
                new ApiError(403, "Access Denied: Only the team leader can demote Co-Leaders")
            );
        }

        const member = team.members.find(m => m.user.toString() === userId.toString());
        if (!member) {
            return res.status(400).json(
                new ApiError(400, "User is not a member of this team")
            );
        }

        if (member.role !== "Co-Leader") {
            return res.status(400).json(
                new ApiError(400, "User is not a Co-Leader")
            );
        }

        member.role = "Member";
        await team.save();

        return res.status(200).json(
            new ApiResponse(
                200,
                team,
                "Co-Leader Demoted to Member Successfully"
            )
        );

    } catch (error) {
        return res.status(500).json(
            new ApiError(500, error.message || "Internal Server Error")
        );
    }
};

// Transfer Leadership (Leader only)
const transferCasualLeadership = async (req, res) => {
    try {
        const { teamId } = req.params;
        const { userId } = req.body;

        if (!mongoose.Types.ObjectId.isValid(teamId) || !mongoose.Types.ObjectId.isValid(userId)) {
            return res.status(400).json(
                new ApiError(400, "Invalid Team ID or User ID")
            );
        }

        const team = await CasualTeam.findById(teamId);
        if (!team) {
            return res.status(404).json(
                new ApiError(404, "Casual Team not found")
            );
        }

        // Leader check
        if (team.leader.toString() !== req.user._id.toString()) {
            return res.status(403).json(
                new ApiError(403, "Access Denied: Only the team leader can transfer leadership")
            );
        }

        if (team.leader.toString() === userId.toString()) {
            return res.status(400).json(
                new ApiError(400, "You are already the leader")
            );
        }

        const targetMember = team.members.find(m => m.user.toString() === userId.toString());
        if (!targetMember) {
            return res.status(400).json(
                new ApiError(400, "Target user must be a member of the team")
            );
        }

        const currentLeaderMember = team.members.find(m => m.user.toString() === req.user._id.toString());
        currentLeaderMember.role = "Member";
        targetMember.role = "Leader";
        team.leader = userId;

        await team.save();

        return res.status(200).json(
            new ApiResponse(
                200,
                team,
                "Leadership Transferred Successfully"
            )
        );

    } catch (error) {
        return res.status(500).json(
            new ApiError(500, error.message || "Internal Server Error")
        );
    }
};

export {
    createCasualTeam,
    getCasualTeamDetails,
    getMyCasualTeams,
    updateCasualTeam,
    deleteCasualTeam,
    leaveCasualTeam,
    removeCasualMember,
    promoteToCoLeader,
    demoteCoLeader,
    transferCasualLeadership
};
