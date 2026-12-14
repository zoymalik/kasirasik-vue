import { Op, Sequelize } from "sequelize";
import {
    Category,
    Products,
    TransactionDetails,
    Transactions,
    Users
} from "../models/index.js";
import { asyncHandler, sendSuccess } from "../utils/http.js";

const buildDateRangeFilter = (startDate, endDate) => {
    if (!startDate || !endDate) return null;
    return {
        [Op.between]: [new Date(startDate), new Date(endDate)]
    };
};

export const getSalesReport = asyncHandler(async (req, res) => {
    const { startDate, endDate } = req.query;
    const where = { status: "completed" };
    const dateFilter = buildDateRangeFilter(startDate, endDate);
    if (dateFilter) {
        where.createdAt = dateFilter;
    }

    const transactions = await Transactions.findAll({
        where,
        include: [{ model: TransactionDetails, attributes: ["quantity", "cost_each", "subtotal"] }]
    });

    let grossRevenue = 0;
    let totalDiscount = 0;
    let totalTax = 0;
    let totalCost = 0;
    const paymentBreakdown = {
        cash: { count: 0, total: 0 },
        qris: { count: 0, total: 0 },
        transfer: { count: 0, total: 0 },
        debit: { count: 0, total: 0 }
    };

    for (const trx of transactions) {
        grossRevenue += trx.total_price;
        totalDiscount += trx.discount_amount;
        totalTax += trx.tax_amount;

        for (const item of trx.transaction_details) {
            totalCost += item.quantity * item.cost_each;
        }

        const method = paymentBreakdown[trx.payment_method] ? trx.payment_method : "cash";
        paymentBreakdown[method].count += 1;
        paymentBreakdown[method].total += trx.total_price;
    }

    const totalTransactions = transactions.length;
    const netSales = grossRevenue - totalTax;
    const estimatedGrossProfit = netSales - totalCost;
    const averageOrderValue = totalTransactions > 0 ? Math.round(grossRevenue / totalTransactions) : 0;

    return sendSuccess(res, 200, "Laporan penjualan berhasil diambil", {
        totalTransactions,
        grossRevenue,
        totalDiscount,
        totalTax,
        netSales,
        totalCost,
        estimatedGrossProfit,
        averageOrderValue,
        paymentBreakdown
    });
});

export const getTopProducts = asyncHandler(async (req, res) => {
    const limit = Math.min(50, Math.max(1, Number.parseInt(req.query.limit, 10) || 10));
    const { startDate, endDate } = req.query;

    const trxWhere = { status: "completed" };
    const dateFilter = buildDateRangeFilter(startDate, endDate);
    if (dateFilter) {
        trxWhere.createdAt = dateFilter;
    }

    const details = await TransactionDetails.findAll({
        include: [
            { model: Transactions, where: trxWhere, attributes: [] },
            { model: Products, attributes: ["id", "name", "sku", "price", "stock"] }
        ]
    });

    const productStats = new Map();
    for (const d of details) {
        if (!d.product) continue;
        const current = productStats.get(d.product_id) || {
            product_id: d.product.id,
            name: d.product.name,
            sku: d.product.sku,
            current_stock: d.product.stock,
            totalQuantity: 0,
            totalRevenue: 0
        };
        current.totalQuantity += d.quantity;
        current.totalRevenue += d.subtotal;
        productStats.set(d.product_id, current);
    }

    const sorted = Array.from(productStats.values())
        .sort((a, b) => b.totalQuantity - a.totalQuantity)
        .slice(0, limit);

    return sendSuccess(res, 200, "Daftar produk terlaris berhasil diambil", sorted);
});

export const getLowStockProducts = asyncHandler(async (req, res) => {
    const products = await Products.findAll({
        where: {
            is_active: true,
            stock: { [Op.lte]: Sequelize.col("min_stock") }
        },
        include: [{ model: Category, attributes: ["id", "name"] }],
        order: [["stock", "ASC"], ["name", "ASC"]]
    });

    return sendSuccess(res, 200, "Daftar produk stok menipis berhasil diambil", products);
});

export const getCashierPerformance = asyncHandler(async (req, res) => {
    const { startDate, endDate } = req.query;
    const where = { status: "completed" };
    const dateFilter = buildDateRangeFilter(startDate, endDate);
    if (dateFilter) {
        where.createdAt = dateFilter;
    }

    const transactions = await Transactions.findAll({
        where,
        include: [{ model: Users, as: "cashier", attributes: ["uuid", "name", "email", "role"] }]
    });

    const map = new Map();
    for (const trx of transactions) {
        if (!trx.cashier) continue;
        const key = trx.cashier.uuid;
        const current = map.get(key) || {
            uuid: trx.cashier.uuid,
            name: trx.cashier.name,
            email: trx.cashier.email,
            role: trx.cashier.role,
            transactionCount: 0,
            totalSales: 0
        };
        current.transactionCount += 1;
        current.totalSales += trx.total_price;
        map.set(key, current);
    }

    const result = Array.from(map.values()).sort((a, b) => b.totalSales - a.totalSales);
    return sendSuccess(res, 200, "Laporan performa kasir berhasil diambil", result);
});
