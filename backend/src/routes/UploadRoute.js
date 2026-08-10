import { Router } from "express";
import { verifyJWT } from "../middlewares/verifyJWT.js";
import { upload } from "../middlewares/multer.middleware.js";
import { uploadAvatar, uploadTeamLogo, uploadCasualTeamLogo } from "../controllers/UploadController.js";

const router = Router();

router.use(verifyJWT);

router.post("/avatar", upload.single("image"), uploadAvatar);
router.post("/team/:teamId/logo", upload.single("image"), uploadTeamLogo);
router.post("/casual-team/:teamId/logo", upload.single("image"), uploadCasualTeamLogo);

export default router;
