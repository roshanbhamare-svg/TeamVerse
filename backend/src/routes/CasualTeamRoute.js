import { Router } from "express";
import {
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
} from "../controllers/CasualTeamController.js";
import {
    sendCasualTeamInvitations,
    acceptCasualTeamInvitation,
    rejectCasualTeamInvitation,
    getPendingInvitations
} from "../controllers/CasualTeamRequestController.js";
import { verifyJWT } from "../middlewares/verifyJWT.js";

const router = Router();

// Protect all routes under this router
router.use(verifyJWT);

// Casual Team CRUD & Discovery
router.route("/")
    .post(createCasualTeam);

router.route("/my-teams")
    .get(getMyCasualTeams);

router.route("/invitations/pending")
    .get(getPendingInvitations);

router.route("/:teamId")
    .get(getCasualTeamDetails)
    .put(updateCasualTeam)
    .delete(deleteCasualTeam);

// Casual Team Member Management
router.route("/:teamId/leave").post(leaveCasualTeam);
router.route("/:teamId/remove-member").post(removeCasualMember);
router.route("/:teamId/promote").post(promoteToCoLeader);
router.route("/:teamId/demote").post(demoteCoLeader);
router.route("/:teamId/transfer").post(transferCasualLeadership);

// Casual Team Invitations
router.route("/:teamId/invite").post(sendCasualTeamInvitations);
router.route("/requests/:requestId/accept").put(acceptCasualTeamInvitation);
router.route("/requests/:requestId/reject").put(rejectCasualTeamInvitation);

export default router;
