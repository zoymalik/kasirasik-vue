import { Op } from "sequelize";
import {
    CashierShifts,
    db,
    Products,
    StockMovements,
    TransactionDetails,
    Transactions,
    Users
} from "../models/index.js";
import { AppError, asyncHandler, parsePagination, sendSuccess } from "../utils/http.js";

const ALLOWED_PAYMENT_METHODS = ["cash", "qris", "transfer", "debit"];

const formatInvoiceNumber = (id) => {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, "0");
    const d = String(now.getDate()).padStart(2, "0");
    return `INV-${y}${m}${d}-${String(id).padStart(5, "0")}`;
};

export const createTransaction = asyncHandler(async (req, res) => {
    const {
        items,
        paid_amount,
        payment_method = "cash",
        discount_amount = 0,
        tax_rate,
        note = null
    } = req.body || {};

    if (!Array.isArray(items) || items.length === 0) {
        throw new AppError("Daftar item transaksi tidak boleh kosong", 400);
    }

    if (!ALLOWED_PAYMENT_METHODS.includes(payment_method)) {
        throw new AppError(`Metode pembayaran harus salah satu dari: ${ALLOWED_PAYMENT_METHODS.join(", ")}`, 400);
    }

    // Aggregate duplicate product_id entries so stock checks reflect total requested quantity
    const requestedQtyMap = new Map();
    for (const item of items) {
        const productId = Number.parseInt(item?.product_id, 10);
        const qty = Number.parseInt(item?.quantity, 10);
        if (!Number.isInteger(productId) || productId <= 0 || !Number.isInteger(qty) || qty <= 0) {
            throw new AppError("Setiap item harus memiliki product_id dan quantity bilangan bulat > 0", 400);
        }
        requestedQtyMap.set(productId, (requestedQtyMap.get(productId) || 0) + qty);
    }

    const openShift = await CashierShifts.findOne({
        where: { user_id: req.user.id, status: "open" }
    });

    const requireShift = process.env.REQUIRE_OPEN_SHIFT !== "false";
    if (requireShift && !openShift) {
        throw new AppError("Silakan buka shift kasir terlebih dahulu sebelum membuat transaksi", 400);
    }

    const discount = Math.round(Number(discount_amount) || 0);
    if (discount < 0) {
        throw new AppError("discount_amount tidak boleh negatif", 400);
    }

    const effectiveTaxRate = tax_rate !== undefined
        ? Number(tax_rate)
        : Number(process.env.DEFAULT_TAX_RATE || 0);
    if (!Number.isFinite(effectiveTaxRate) || effectiveTaxRate < 0 || effectiveTaxRate > 1) {
        throw new AppError("tax_rate harus berupa angka desimal antara 0 dan 1 (contoh: 0.11 untuk 11%)", 400);
    }

    const createdId = await db.transaction(async (t) => {
        let subtotal = 0;
        const productMap = new Map();

        for (const [productId, totalQty] of requestedQtyMap.entries()) {
            const product = await Products.findByPk(productId, { transaction: t });
            if (!product) {
                throw new AppError(`Produk ID ${productId} tidak ditemukan`, 404);
            }
            if (!product.is_active) {
                throw new AppError(`Produk "${product.name}" sedang nonaktif`, 400);
            }
            if (product.stock < totalQty) {
                throw new AppError(`Stok tidak cukup untuk "${product.name}" (tersedia: ${product.stock}, diminta: ${totalQty})`, 400);
            }
            productMap.set(productId, product);
            subtotal += product.price * totalQty;
        }

        if (discount > subtotal) {
            throw new AppError("Diskon tidak boleh melebihi subtotal transaksi", 400);
        }

        const taxableBase = subtotal - discount;
        const taxAmount = Math.round(taxableBase * effectiveTaxRate);
        const totalPrice = taxableBase + taxAmount;

        let paidNum;
        if (payment_method === "cash") {
            if (paid_amount === undefined || paid_amount === null) {
                throw new AppError("paid_amount wajib diisi untuk pembayaran tunai", 400);
            }
            paidNum = Math.round(Number(paid_amount));
            if (!Number.isFinite(paidNum) || paidNum < totalPrice) {
                throw new AppError(`Uang bayar kurang. Total: ${totalPrice}, dibayar: ${paid_amount}`, 400);
            }
        } else {
            paidNum = paid_amount !== undefined && paid_amount !== null
                ? Math.round(Number(paid_amount))
                : totalPrice;
            if (!Number.isFinite(paidNum) || paidNum < totalPrice) {
                throw new AppError(`Nominal pembayaran tidak valid atau kurang dari total (${totalPrice})`, 400);
            }
        }

        const changeAmount = paidNum - totalPrice;

        const transaction = await Transactions.create({
            user_id: req.user.id,
            shift_id: openShift ? openShift.id : null,
            subtotal,
            discount_amount: discount,
            tax_amount: taxAmount,
            total_price: totalPrice,
            paid_amount: paidNum,
            change_amount: changeAmount,
            payment_method,
            status: "completed",
            note: note ? String(note).trim() : null
        }, { transaction: t });

        await transaction.update({
            invoice_number: formatInvoiceNumber(transaction.id)
        }, { transaction: t });

        for (const [productId, totalQty] of requestedQtyMap.entries()) {
            const product = productMap.get(productId);
            const stockBefore = product.stock;
            const stockAfter = stockBefore - totalQty;

            await TransactionDetails.create({
                transaction_id: transaction.id,
                product_id: productId,
                quantity: totalQty,
                price_each: product.price,
                cost_each: product.cost_price,
                subtotal: product.price * totalQty
            }, { transaction: t });

            await product.update({ stock: stockAfter }, { transaction: t });

            await StockMovements.create({
                product_id: productId,
                user_id: req.user.id,
                reference_type: "sale",
                reference_id: transaction.id,
                quantity_change: -totalQty,
                stock_before: stockBefore,
                stock_after: stockAfter,
                note: `Penjualan ${formatInvoiceNumber(transaction.id)}`
            }, { transaction: t });
        }

        return transaction.id;
    });

    const fullTransaction = await Transactions.findByPk(createdId, {
        include: [
            { model: Users, as: "cashier", attributes: ["uuid", "name", "email", "role"] },
            {
                model: TransactionDetails,
                include: [{ model: Products, attributes: ["id", "name", "sku"] }]
            }
        ]
    });

    return sendSuccess(res, 201, "Transaksi berhasil dibuat", fullTransaction);
});

export const getTransactions = asyncHandler(async (req, res) => {
    const { page, limit, offset } = parsePagination(req.query, 10);
    const { status, payment_method, search = "", startDate, endDate } = req.query;

    const where = {};
    if (req.user.role !== "admin") {
        where.user_id = req.user.id;
    }
    if (status && ["completed", "voided"].includes(status)) {
        where.status = status;
    }
    if (payment_method && ALLOWED_PAYMENT_METHODS.includes(payment_method)) {
        where.payment_method = payment_method;
    }
    if (search) {
        where.invoice_number = { [Op.like]: `%${search}%` };
    }
    if (startDate && endDate) {
        where.createdAt = {
            [Op.between]: [new Date(startDate), new Date(endDate)]
        };
    }

    const { count, rows } = await Transactions.findAndCountAll({
        where,
        include: [
            { model: Users, as: "cashier", attributes: ["uuid", "name", "role"] },
            { model: TransactionDetails, attributes: ["id", "product_id", "quantity", "subtotal"] }
        ],
        distinct: true,
        order: [["createdAt", "DESC"], ["id", "DESC"]],
        limit,
        offset
    });

    return sendSuccess(res, 200, "Data transaksi berhasil diambil", rows, {
        totalItems: count,
        totalPages: Math.ceil(count / limit),
        currentPage: page
    });
});

export const getTransactionById = asyncHandler(async (req, res) => {
    const transaction = await Transactions.findByPk(req.params.id, {
        include: [
            { model: Users, as: "cashier", attributes: ["uuid", "name", "email", "role"] },
            { model: Users, as: "voider", attributes: ["uuid", "name", "role"] },
            {
                model: TransactionDetails,
                include: [{ model: Products, attributes: ["id", "name", "sku"] }]
            }
        ]
    });

    if (!transaction) {
        throw new AppError("Transaksi tidak ditemukan", 404);
    }

    if (req.user.role !== "admin" && transaction.user_id !== req.user.id) {
        throw new AppError("Anda tidak memiliki izin melihat transaksi ini", 403);
    }

    return sendSuccess(res, 200, "Detail transaksi berhasil diambil", transaction);
});

export const voidTransaction = asyncHandler(async (req, res) => {
    const { reason } = req.body || {};
    if (!reason || !String(reason).trim()) {
        throw new AppError("Alasan pembatalan (reason) wajib diisi", 400);
    }

    await db.transaction(async (t) => {
        const transaction = await Transactions.findByPk(req.params.id, {
            include: [{ model: TransactionDetails }],
            transaction: t
        });

        if (!transaction) {
            throw new AppError("Transaksi tidak ditemukan", 404);
        }
        if (transaction.status === "voided") {
            throw new AppError("Transaksi sudah pernah di-void", 400);
        }

        await transaction.update({
            status: "voided",
            void_reason: String(reason).trim(),
            voided_by: req.user.id,
            voided_at: new Date()
        }, { transaction: t });

        for (const detail of transaction.transaction_details) {
            const product = await Products.findByPk(detail.product_id, { transaction: t });
            if (product) {
                const stockBefore = product.stock;
                const stockAfter = stockBefore + detail.quantity;
                await product.update({ stock: stockAfter }, { transaction: t });

                await StockMovements.create({
                    product_id: product.id,
                    user_id: req.user.id,
                    reference_type: "void_return",
                    reference_id: transaction.id,
                    quantity_change: detail.quantity,
                    stock_before: stockBefore,
                    stock_after: stockAfter,
                    note: `Void ${transaction.invoice_number || `TRX-${transaction.id}`}: ${String(reason).trim()}`
                }, { transaction: t });
            }
        }
    });

    const updated = await Transactions.findByPk(req.params.id, {
        include: [
            { model: Users, as: "cashier", attributes: ["uuid", "name", "role"] },
            { model: Users, as: "voider", attributes: ["uuid", "name", "role"] },
            { model: TransactionDetails }
        ]
    });

    return sendSuccess(res, 200, "Transaksi berhasil di-void dan stok dikembalikan", updated);
});
