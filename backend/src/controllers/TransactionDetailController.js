import { Op, Sequelize } from "sequelize";
import { Products, TransactionDetails, Transactions } from "../models/index.js";
import { AppError, asyncHandler, parsePagination, sendSuccess } from "../utils/http.js";

const ALLOWED_DETAIL_SORT = {
    createdAt: "transaction_details.createdAt",
    id: "transaction_details.id",
    quantity: "transaction_details.quantity",
    subtotal: "transaction_details.subtotal"
};

export const getAllTransactionDetails = asyncHandler(async (req, res) => {
    const { page, limit, offset } = parsePagination(req.query, 10);
    const {
        sort = "createdAt",
        order = "desc",
        search = "",
        startDate,
        endDate
    } = req.query;

    const sortCol = ALLOWED_DETAIL_SORT[sort] || ALLOWED_DETAIL_SORT.createdAt;
    const sortDir = String(order).toLowerCase() === "asc" ? "ASC" : "DESC";

    const transactionWhere = {};
    if (req.user.role !== "admin") {
        transactionWhere.user_id = req.user.id;
    }
    if (startDate && endDate) {
        transactionWhere.createdAt = {
            [Op.between]: [new Date(startDate), new Date(endDate)]
        };
    }

    const productWhere = {};
    if (search) {
        productWhere.name = { [Op.like]: `%${search}%` };
    }

    const { count, rows } = await TransactionDetails.findAndCountAll({
        where: {},
        include: [
            {
                model: Products,
                where: productWhere,
                required: Boolean(search)
            },
            {
                model: Transactions,
                where: transactionWhere,
                required: true
            }
        ],
        order: [[Sequelize.col(sortCol), sortDir]],
        limit,
        offset
    });

    return sendSuccess(res, 200, "Detail transaksi berhasil diambil", rows, {
        totalData: count,
        totalPages: Math.ceil(count / limit),
        currentPage: page
    });
});

export const getTransactionDetailsByTransactionId = asyncHandler(async (req, res) => {
    const { transaction_id } = req.params;

    const trx = await Transactions.findByPk(transaction_id);
    if (!trx) {
        throw new AppError("Transaksi tidak ditemukan", 404);
    }
    if (req.user.role !== "admin" && trx.user_id !== req.user.id) {
        throw new AppError("Anda tidak memiliki izin mengakses detail transaksi ini", 403);
    }

    const details = await TransactionDetails.findAll({
        where: { transaction_id },
        include: [{ model: Products }]
    });

    return sendSuccess(res, 200, "Detail transaksi berhasil diambil", details);
});

export const getTransactionSummary = asyncHandler(async (req, res) => {
    const { page, limit, offset } = parsePagination(req.query, 10);
    const {
        sort = "createdAt",
        order = "desc",
        startDate,
        endDate,
        status = "completed"
    } = req.query;

    const allowedSort = ["id", "createdAt", "total_price"];
    const safeSort = allowedSort.includes(sort) ? sort : "createdAt";
    const safeOrder = String(order).toLowerCase() === "asc" ? "ASC" : "DESC";

    const transactionWhere = {};
    if (req.user.role !== "admin") {
        transactionWhere.user_id = req.user.id;
    }
    if (status && ["completed", "voided"].includes(status)) {
        transactionWhere.status = status;
    }
    if (startDate && endDate) {
        transactionWhere.createdAt = {
            [Op.between]: [new Date(startDate), new Date(endDate)]
        };
    }

    const { count, rows } = await Transactions.findAndCountAll({
        where: transactionWhere,
        include: [
            {
                model: TransactionDetails,
                include: [{ model: Products, attributes: ["id", "name", "sku"] }]
            }
        ],
        distinct: true,
        order: [[safeSort, safeOrder]],
        limit,
        offset
    });

    const mappedData = rows.map((transaction) => {
        const totalItems = transaction.transaction_details.reduce((sum, item) => sum + item.quantity, 0);
        return {
            id: transaction.id,
            invoice_number: transaction.invoice_number,
            createdAt: transaction.createdAt,
            payment_method: transaction.payment_method,
            status: transaction.status,
            total_price: transaction.total_price,
            totalItems
        };
    });

    return sendSuccess(res, 200, "Ringkasan transaksi berhasil diambil", mappedData, {
        totalData: count,
        totalPages: Math.ceil(count / limit),
        currentPage: page
    });
});
