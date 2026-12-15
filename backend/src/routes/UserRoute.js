import express from "express";
import {
    createUsers,
    deleteUser,
    getUsers,
    getUsersById,
    updateUsers
} from "../controllers/UserController.js";
import { adminOnly, verifyToken } from "../middleware/AuthUser.js";

const router = express.Router();

router.get("/users", verifyToken, adminOnly, getUsers);
router.get("/users/:id", verifyToken, adminOnly, getUsersById);
router.post("/users", verifyToken, adminOnly, createUsers);
router.patch("/users/:id", verifyToken, adminOnly, updateUsers);
router.delete("/users/:id", verifyToken, adminOnly, deleteUser);

export default router;
