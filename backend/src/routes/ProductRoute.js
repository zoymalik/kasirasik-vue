import express from "express";
import {
    adjustProductStock,
    createProduct,
    deleteProduct,
    getProductById,
    getProductBySku,
    getProducts,
    getProductStockHistory,
    updateProduct
} from "../controllers/ProductController.js";
import { adminOnly, verifyToken } from "../middleware/AuthUser.js";

const router = express.Router();

router.get("/products", verifyToken, getProducts);
router.get("/products/sku/:sku", verifyToken, getProductBySku);
router.get("/products/:id", verifyToken, getProductById);
router.post("/products", verifyToken, adminOnly, createProduct);
router.patch("/products/:id", verifyToken, adminOnly, updateProduct);
router.delete("/products/:id", verifyToken, adminOnly, deleteProduct);

router.post("/products/:id/adjust-stock", verifyToken, adminOnly, adjustProductStock);
router.get("/products/:id/stock-history", verifyToken, getProductStockHistory);

export default router;
