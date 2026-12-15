import express from "express";
import {
    createTransaction,
    getTransactionById,
    getTransactions,
    voidTransaction
} from "../controllers/TransactionController.js";
import { adminOnly, verifyToken } from "../middleware/AuthUser.js";

const router = express.Router();

router.get("/transactions", verifyToken, getTransactions);
router.get("/transactions/:id", verifyToken, getTransactionById);
router.post("/transactions", verifyToken, createTransaction);
router.post("/transactions/:id/void", verifyToken, adminOnly, voidTransaction);

export default router;
