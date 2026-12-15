import express from "express";
import {
    createCategory,
    deleteCategory,
    getCategory,
    getCategoryById,
    updateCategory
} from "../controllers/CategoryController.js";
import { adminOnly, verifyToken } from "../middleware/AuthUser.js";

const router = express.Router();

router.get("/category", verifyToken, getCategory);
router.get("/category/:id", verifyToken, getCategoryById);
router.post("/category", verifyToken, adminOnly, createCategory);
router.patch("/category/:id", verifyToken, adminOnly, updateCategory);
router.delete("/category/:id", verifyToken, adminOnly, deleteCategory);

export default router;
