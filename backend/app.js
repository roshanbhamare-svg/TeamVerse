import mongoose from "mongoose";
import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";

import UserRoute from "./src/routes/UserRoute.js"
import ProfileRoute from "./src/routes/ProfileRoute.js";
import GameProfileRoute from "./src/routes/GameProfileRoute.js";
import DiscoveryRoute from "./src/routes/DiscoveryRoute.js";
import PlayerRequestRoute from "./src/routes/PlayerRequestRoute.js";
import FriendRoute from "./src/routes/FriendRoute.js";
import TeamRoute from "./src/routes/TeamRoute.js";
import ChatRoute from "./src/routes/ChatRoute.js";
import CasualTeamRoute from "./src/routes/CasualTeamRoute.js";
import LFGRoute from "./src/routes/LFGRoute.js";
import UploadRoute from "./src/routes/UploadRoute.js";
import { verifyJWT } from "./src/middlewares/verifyJWT.js";
import { resolveGameContext } from "./src/middlewares/resolveGameContext.js";

const app = express()

app.use(cors({
    origin: process.env.CLIENT_URL ? [process.env.CLIENT_URL, "http://localhost:5173", "http://localhost:5174", "http://localhost:5175"] : ["http://localhost:5173", "http://localhost:5174", "http://localhost:5175"],
    credentials: true
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Global/Non-workspace routes
app.use("/api/v1/user", UserRoute);
app.use("/api/v1/profile", ProfileRoute);
app.use("/api/v1/game-profile", GameProfileRoute);
app.use("/api/v1/chat", ChatRoute);
app.use("/api/v1/upload", UploadRoute);

// Workspace-scoped / Game-context-based routes
// All routes registered below automatically run through verifyJWT and resolveGameContext
app.use("/api/v1/game/:gameProfileId/discovery", verifyJWT, resolveGameContext, DiscoveryRoute);
app.use("/api/v1/game/:gameProfileId/player-request", verifyJWT, resolveGameContext, PlayerRequestRoute);
app.use("/api/v1/game/:gameProfileId/friend", verifyJWT, resolveGameContext, FriendRoute);
app.use("/api/v1/game/:gameProfileId/team", verifyJWT, resolveGameContext, TeamRoute);
app.use("/api/v1/game/:gameProfileId/casual-team", verifyJWT, resolveGameContext, CasualTeamRoute);
app.use("/api/v1/game/:gameProfileId/lfg", verifyJWT, resolveGameContext, LFGRoute);

export default app;
