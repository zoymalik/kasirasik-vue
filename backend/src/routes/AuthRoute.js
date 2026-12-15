import express from "express";
import { changePassword, Login, logOut, Me } from "../controllers/Auth.js";
import { verifyToken } from "../middleware/AuthUser.js";

const router = express.Router();

router.post("/login", Login);
router.get("/me", verifyToken, Me);
router.patch("/me/password", verifyToken, changePassword);
router.delete("/logout", verifyToken, logOut);
router.post("/logout", verifyToken, logOut);

export default router;
