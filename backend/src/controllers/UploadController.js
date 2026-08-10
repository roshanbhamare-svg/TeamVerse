import { User } from "../models/User.models.js";
import { Team } from "../models/Team.models.js";
import { CasualTeam } from "../models/CasualTeam.models.js";
import { ApiError } from "../utils/APIerror.js";
import { ApiResponse } from "../utils/APIresponse.js";
import { uploadOnCloudinary, deleteFromCloudinary } from "../utils/cloudinary.js";
import mongoose from "mongoose";

export const uploadAvatar = async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json(new ApiError(400, "Image file is required"));
        }

        const user = await User.findById(req.user._id);
        if (!user) return res.status(404).json(new ApiError(404, "User not found"));

        const uploadResponse = await uploadOnCloudinary(req.file.path, "teamverse/avatars");
        if (!uploadResponse) {
            return res.status(500).json(new ApiError(500, "Error uploading to Cloudinary"));
        }

        if (user.avatarPublicId) {
            await deleteFromCloudinary(user.avatarPublicId);
        }

        user.avatar = uploadResponse.secure_url;
        user.avatarPublicId = uploadResponse.public_id;
        await user.save();

        return res.status(200).json(new ApiResponse(200, {
            avatar: user.avatar,
            avatarPublicId: user.avatarPublicId
        }, "Avatar uploaded successfully"));

    } catch (error) {
        return res.status(500).json(new ApiError(500, error.message));
    }
};

export const uploadTeamLogo = async (req, res) => {
    try {
        const { teamId } = req.params;
        if (!req.file) return res.status(400).json(new ApiError(400, "Image file is required"));
        if (!mongoose.Types.ObjectId.isValid(teamId)) return res.status(400).json(new ApiError(400, "Invalid Team ID"));

        const team = await Team.findById(teamId);
        if (!team) return res.status(404).json(new ApiError(404, "Team not found"));
        
        if (team.leader.toString() !== req.user._id.toString()) {
            return res.status(403).json(new ApiError(403, "Only the team leader can upload a logo"));
        }

        const uploadResponse = await uploadOnCloudinary(req.file.path, "teamverse/teams");
        if (!uploadResponse) return res.status(500).json(new ApiError(500, "Error uploading to Cloudinary"));

        if (team.logoPublicId) {
            await deleteFromCloudinary(team.logoPublicId);
        }

        team.logo = uploadResponse.secure_url;
        team.logoPublicId = uploadResponse.public_id;
        await team.save();

        return res.status(200).json(new ApiResponse(200, {
            logo: team.logo,
            logoPublicId: team.logoPublicId
        }, "Team logo uploaded successfully"));

    } catch (error) {
        return res.status(500).json(new ApiError(500, error.message));
    }
};

export const uploadCasualTeamLogo = async (req, res) => {
    try {
        const { teamId } = req.params;
        if (!req.file) return res.status(400).json(new ApiError(400, "Image file is required"));
        if (!mongoose.Types.ObjectId.isValid(teamId)) return res.status(400).json(new ApiError(400, "Invalid Team ID"));

        const team = await CasualTeam.findById(teamId);
        if (!team) return res.status(404).json(new ApiError(404, "Casual Team not found"));
        
        if (team.leader.toString() !== req.user._id.toString()) {
            return res.status(403).json(new ApiError(403, "Only the team leader can upload a logo"));
        }

        const uploadResponse = await uploadOnCloudinary(req.file.path, "teamverse/casual_teams");
        if (!uploadResponse) return res.status(500).json(new ApiError(500, "Error uploading to Cloudinary"));

        if (team.logoPublicId) {
            await deleteFromCloudinary(team.logoPublicId);
        }

        team.logo = uploadResponse.secure_url;
        team.logoPublicId = uploadResponse.public_id;
        await team.save();

        return res.status(200).json(new ApiResponse(200, {
            logo: team.logo,
            logoPublicId: team.logoPublicId
        }, "Casual Team logo uploaded successfully"));

    } catch (error) {
        return res.status(500).json(new ApiError(500, error.message));
    }
};
