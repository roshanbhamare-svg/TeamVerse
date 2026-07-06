import { Router } from "express";
import {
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
} from "../controllers/LFGController.js";
import { verifyJWT } from "../middlewares/verifyJWT.js";

const router = Router();

// Ensure the user is authenticated (already handled by app.js, but good as fallback/standalone)
router.use(verifyJWT);

// LFG Post CRUD & Discovery
router.route("/")
    .post(createLFGPost);

router.route("/feed")
    .get(getLFGFeed);

router.route("/:postId")
    .get(getLFGPostDetails)
    .delete(deleteLFGLobby);

router.route("/:postId/close")
    .post(closeLFGLobby);

// LFG Application Actions
router.route("/:postId/apply")
    .post(applyToLFGPost);

router.route("/:postId/cancel-apply")
    .post(cancelLFGApplication);

// LFG Applications Management (Leader Only)
router.route("/:postId/applications")
    .get(getLFGApplications);

router.route("/applications/:applicationId")
    .put(handleLFGApplication);

// Member Management
router.route("/:postId/leave")
    .post(leaveLFGLobby);

router.route("/:postId/remove/:userId")
    .post(removeLFGMember);

// Chat endpoints
router.route("/:postId/chat")
    .get(getLFGLobbyMessages)
    .post(sendLFGLobbyMessage);

export default router;
