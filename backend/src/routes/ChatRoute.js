import { Router } from "express";
import {
    getConversations,
    getMessageHistory,
    sendMessage,
    sendGroupMessage
} from "../controllers/ChatController.js";
import { verifyJWT } from "../middlewares/verifyJWT.js";

const router = Router();

// Apply verifyJWT middleware to all routes under this router
router.use(verifyJWT);

// Conversations routes
router.route("/conversations")
    .get(getConversations);

router.route("/conversations/:conversationId/messages")
    .get(getMessageHistory)
    .post(sendGroupMessage);

// Direct message sending route
router.route("/messages")
    .post(sendMessage);

export default router;
