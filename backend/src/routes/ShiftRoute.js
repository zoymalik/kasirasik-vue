import express from "express";
import {
    closeShift,
    getCurrentShift,
    getShifts,
    openShift
} from "../controllers/ShiftController.js";
import { verifyToken } from "../middleware/AuthUser.js";

const router = express.Router();

router.get("/shifts", verifyToken, getShifts);
router.get("/shifts/current", verifyToken, getCurrentShift);
router.post("/shifts/open", verifyToken, openShift);
router.post("/shifts/close", verifyToken, closeShift);

export default router;
