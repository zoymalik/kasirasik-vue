import express from "express";
import {
    getAllTransactionDetails,
    getTransactionDetailsByTransactionId,
    getTransactionSummary
} from "../controllers/TransactionDetailController.js";
import { verifyToken } from "../middleware/AuthUser.js";

const router = express.Router();

router.get("/transaction-details", verifyToken, getAllTransactionDetails);
router.get("/transaction-details/:transaction_id", verifyToken, getTransactionDetailsByTransactionId);
router.get("/transactions-summary", verifyToken, getTransactionSummary);

export default router;
