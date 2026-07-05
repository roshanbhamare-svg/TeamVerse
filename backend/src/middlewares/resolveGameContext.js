import mongoose from "mongoose";
import { GameProfile } from "../models/Gameprofile.models.js";

/**
 * resolveGameContext middleware
 *
 * Reads :gameProfileId from the route params, validates it, confirms ownership,
 * and attaches `req.gameProfile` and `req.gameName` to the request.
 *
 * Every downstream controller can then read `req.gameName` as the active game context
 * without needing it passed as a query param.
 */
const resolveGameContext = async (req, res, next) => {
    try {
        const { gameProfileId } = req.params;

        if (!mongoose.Types.ObjectId.isValid(gameProfileId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid Game Profile ID"
            });
        }

        const gameProfile = await GameProfile.findById(gameProfileId);

        if (!gameProfile) {
            return res.status(404).json({
                success: false,
                message: "Game Profile not found"
            });
        }

        // Ownership check: The selected game profile must belong to the logged-in user
        if (gameProfile.user.toString() !== req.user._id.toString()) {
            return res.status(403).json({
                success: false,
                message: "Access Denied: This game profile does not belong to you"
            });
        }

        // Attach game context to the request for all downstream controllers
        req.gameProfile = gameProfile;
        req.gameName = gameProfile.gameName;

        next();
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message || "Internal Server Error"
        });
    }
};

export { resolveGameContext };
