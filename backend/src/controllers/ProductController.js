import { Op, Sequelize } from "sequelize";
import {
    Category,
    db,
    Products,
    StockMovements,
    TransactionDetails,
    Users
} from "../models/index.js";
import { AppError, asyncHandler, parsePagination, sendSuccess } from "../utils/http.js";

const ALLOWED_PRODUCT_SORT = ["id", "name", "price", "stock", "createdAt"];

export const getProducts = asyncHandler(async (req, res) => {
    const { page, limit, offset } = parsePagination(req.query, 10);
    const {
        order = "asc",
        search = "",
        sort = "id",
        category_id,
        low_stock,
        is_active
    } = req.query;

    const safeSort = ALLOWED_PRODUCT_SORT.includes(sort) ? sort : "id";
    const safeOrder = String(order).toLowerCase() === "desc" ? "DESC" : "ASC";

    const where = {};
    if (search) {
        where[Op.or] = [
            { name: { [Op.like]: `%${search}%` } },
            { sku: { [Op.like]: `%${search}%` } }
        ];
    }
    if (category_id) {
        where.category_id = Number.parseInt(category_id, 10);
    }
    if (is_active === "true" || is_active === "false") {
        where.is_active = is_active === "true";
    }
    if (low_stock === "true") {
        where.stock = { [Op.lte]: Sequelize.col("min_stock") };
    }

    const { count, rows } = await Products.findAndCountAll({
        where,
        order: [[safeSort, safeOrder]],
        limit,
        offset,
        include: [
            {
                model: Category,
                attributes: ["id", "name"]
            }
        ]
    });

    return sendSuccess(res, 200, "Data produk berhasil diambil", rows, {
        totalItems: count,
        totalPages: Math.ceil(count / limit),
        currentPage: page
    });
});

export const getProductById = asyncHandler(async (req, res) => {
    const product = await Products.findOne({
        where: { id: req.params.id },
        include: [{ model: Category, attributes: ["id", "name"] }]
    });

    if (!product) {
        throw new AppError("Produk tidak ditemukan", 404);
    }

    return sendSuccess(res, 200, "Detail produk berhasil diambil", product);
});

export const getProductBySku = asyncHandler(async (req, res) => {
    const sku = String(req.params.sku || "").trim();
    const product = await Products.findOne({
        where: { sku, is_active: true },
        include: [{ model: Category, attributes: ["id", "name"] }]
    });

    if (!product) {
        throw new AppError("Produk dengan SKU/Barcode tersebut tidak ditemukan", 404);
    }

    return sendSuccess(res, 200, "Detail produk berhasil diambil", product);
});

export const createProduct = asyncHandler(async (req, res) => {
    const {
        name,
        sku = null,
        price,
        cost_price = 0,
        stock = 0,
        min_stock = 5,
        category_id = null,
        is_active = true
    } = req.body || {};

    if (!name || price === undefined) {
        throw new AppError("Nama dan harga produk wajib diisi", 400);
    }
    if (Number(price) < 0 || Number(cost_price) < 0 || Number(stock) < 0 || Number(min_stock) < 0) {
        throw new AppError("Harga, harga modal, stok, dan min_stock tidak boleh bernilai negatif", 400);
    }

    if (category_id !== null && category_id !== undefined) {
        const category = await Category.findByPk(category_id);
        if (!category) {
            throw new AppError("Kategori tidak ditemukan", 404);
        }
    }

    const cleanName = String(name).trim();
    const cleanSku = sku ? String(sku).trim() : null;

    const created = await db.transaction(async (t) => {
        const product = await Products.create({
            name: cleanName,
            sku: cleanSku,
            price: Number(price),
            cost_price: Number(cost_price),
            stock: Number(stock),
            min_stock: Number(min_stock),
            category_id,
            is_active: Boolean(is_active)
        }, { transaction: t });

        if (product.stock > 0) {
            await StockMovements.create({
                product_id: product.id,
                user_id: req.user.id,
                reference_type: "initial",
                reference_id: product.id,
                quantity_change: product.stock,
                stock_before: 0,
                stock_after: product.stock,
                note: "Stok awal produk"
            }, { transaction: t });
        }

        return product;
    });

    return sendSuccess(res, 201, "Produk berhasil dibuat", created);
});

export const updateProduct = asyncHandler(async (req, res) => {
    const product = await Products.findByPk(req.params.id);
    if (!product) {
        throw new AppError("Produk tidak ditemukan", 404);
    }

    const {
        name,
        sku,
        price,
        cost_price,
        stock,
        min_stock,
        category_id,
        is_active
    } = req.body || {};

    const updates = {};
    if (name !== undefined) updates.name = String(name).trim();
    if (sku !== undefined) updates.sku = sku ? String(sku).trim() : null;
    if (price !== undefined) {
        if (Number(price) < 0) throw new AppError("Harga tidak boleh negatif", 400);
        updates.price = Number(price);
    }
    if (cost_price !== undefined) {
        if (Number(cost_price) < 0) throw new AppError("Harga modal tidak boleh negatif", 400);
        updates.cost_price = Number(cost_price);
    }
    if (min_stock !== undefined) {
        if (Number(min_stock) < 0) throw new AppError("min_stock tidak boleh negatif", 400);
        updates.min_stock = Number(min_stock);
    }
    if (is_active !== undefined) updates.is_active = Boolean(is_active);
    if (category_id !== undefined) {
        if (category_id !== null) {
            const cat = await Category.findByPk(category_id);
            if (!cat) throw new AppError("Kategori tidak ditemukan", 404);
        }
        updates.category_id = category_id;
    }

    const stockChanged = stock !== undefined && Number(stock) !== product.stock;
    if (stockChanged) {
        if (Number(stock) < 0) throw new AppError("Stok tidak boleh negatif", 400);
        updates.stock = Number(stock);
    }

    await db.transaction(async (t) => {
        const previousStock = product.stock;
        await product.update(updates, { transaction: t });

        if (stockChanged) {
            const diff = product.stock - previousStock;
            await StockMovements.create({
                product_id: product.id,
                user_id: req.user.id,
                reference_type: "adjustment",
                reference_id: product.id,
                quantity_change: diff,
                stock_before: previousStock,
                stock_after: product.stock,
                note: "Penyesuaian stok melalui update produk"
            }, { transaction: t });
        }
    });

    return sendSuccess(res, 200, "Produk berhasil diperbarui", product);
});

export const deleteProduct = asyncHandler(async (req, res) => {
    const product = await Products.findByPk(req.params.id);
    if (!product) {
        throw new AppError("Produk tidak ditemukan", 404);
    }

    const usageCount = await TransactionDetails.count({ where: { product_id: product.id } });
    if (usageCount > 0) {
        await product.update({ is_active: false });
        return sendSuccess(
            res,
            200,
            "Produk dinonaktifkan karena sudah memiliki riwayat transaksi",
            { id: product.id, is_active: false }
        );
    }

    await db.transaction(async (t) => {
        await StockMovements.destroy({ where: { product_id: product.id }, transaction: t });
        await product.destroy({ transaction: t });
    });

    return sendSuccess(res, 200, "Produk berhasil dihapus");
});

export const adjustProductStock = asyncHandler(async (req, res) => {
    const product = await Products.findByPk(req.params.id);
    if (!product) {
        throw new AppError("Produk tidak ditemukan", 404);
    }

    const { type = "restock", quantity_change, note } = req.body || {};
    if (!["restock", "adjustment"].includes(type)) {
        throw new AppError("Type harus 'restock' atau 'adjustment'", 400);
    }

    const delta = Number.parseInt(quantity_change, 10);
    if (!Number.isInteger(delta) || delta === 0) {
        throw new AppError("quantity_change harus berupa bilangan bulat selain 0", 400);
    }
    if (type === "restock" && delta < 0) {
        throw new AppError("Restock harus bernilai positif", 400);
    }
    if (type === "adjustment" && (!note || !String(note).trim())) {
        throw new AppError("Catatan (note) wajib diisi untuk penyesuaian stok", 400);
    }

    const updated = await db.transaction(async (t) => {
        const freshProduct = await Products.findByPk(product.id, { transaction: t });
        const stockBefore = freshProduct.stock;
        const stockAfter = stockBefore + delta;

        if (stockAfter < 0) {
            throw new AppError(`Stok tidak mencukupi untuk penyesuaian (stok saat ini: ${stockBefore})`, 400);
        }

        await freshProduct.update({ stock: stockAfter }, { transaction: t });
        const movement = await StockMovements.create({
            product_id: freshProduct.id,
            user_id: req.user.id,
            reference_type: type,
            reference_id: freshProduct.id,
            quantity_change: delta,
            stock_before: stockBefore,
            stock_after: stockAfter,
            note: note ? String(note).trim() : "Restock produk"
        }, { transaction: t });

        return { product: freshProduct, movement };
    });

    return sendSuccess(res, 200, "Stok produk berhasil diperbarui", updated);
});

export const getProductStockHistory = asyncHandler(async (req, res) => {
    const product = await Products.findByPk(req.params.id);
    if (!product) {
        throw new AppError("Produk tidak ditemukan", 404);
    }

    const { page, limit, offset } = parsePagination(req.query, 20);
    const { count, rows } = await StockMovements.findAndCountAll({
        where: { product_id: product.id },
        include: [{ model: Users, attributes: ["uuid", "name", "role"] }],
        order: [["createdAt", "DESC"], ["id", "DESC"]],
        limit,
        offset
    });

    return sendSuccess(res, 200, "Riwayat stok produk berhasil diambil", rows, {
        totalItems: count,
        totalPages: Math.ceil(count / limit),
        currentPage: page
    });
});
