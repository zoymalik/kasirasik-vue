import express from "express";
import {
    getCashierPerformance,
    getLowStockProducts,
    getSalesReport,
    getTopProducts
} from "../controllers/ReportController.js";
import { adminOnly, verifyToken } from "../middleware/AuthUser.js";

const router = express.Router();

router.get("/reports/sales", verifyToken, adminOnly, getSalesReport);
router.get("/reports/top-products", verifyToken, adminOnly, getTopProducts);
router.get("/reports/low-stock", verifyToken, getLowStockProducts);
router.get("/reports/cashiers", verifyToken, adminOnly, getCashierPerformance);

export default router;
