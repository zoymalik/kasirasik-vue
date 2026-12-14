import { CashierShifts, Transactions, Users } from "../models/index.js";
import { AppError, asyncHandler, parsePagination, sendSuccess } from "../utils/http.js";

const buildShiftCashSummary = async (shift) => {
    const completedTrx = await Transactions.findAll({
        where: { shift_id: shift.id, status: "completed" },
        attributes: ["total_price", "payment_method"]
    });

    let cashSales = 0;
    let nonCashSales = 0;
    for (const trx of completedTrx) {
        if (trx.payment_method === "cash") {
            cashSales += trx.total_price;
        } else {
            nonCashSales += trx.total_price;
        }
    }

    return {
        transactionCount: completedTrx.length,
        cashSales,
        nonCashSales,
        totalSales: cashSales + nonCashSales,
        expectedCash: shift.opening_cash + cashSales
    };
};

export const openShift = asyncHandler(async (req, res) => {
    const existingOpen = await CashierShifts.findOne({
        where: { user_id: req.user.id, status: "open" }
    });
    if (existingOpen) {
        throw new AppError("Anda masih memiliki shift kasir yang sedang aktif", 400);
    }

    const { opening_cash = 0, note = null } = req.body || {};
    const openingCashNum = Number(opening_cash);
    if (!Number.isFinite(openingCashNum) || openingCashNum < 0) {
        throw new AppError("opening_cash harus berupa angka >= 0", 400);
    }

    const shift = await CashierShifts.create({
        user_id: req.user.id,
        opening_cash: Math.round(openingCashNum),
        opened_at: new Date(),
        status: "open",
        note: note ? String(note).trim() : null
    });

    return sendSuccess(res, 201, "Shift kasir berhasil dibuka", shift);
});

export const getCurrentShift = asyncHandler(async (req, res) => {
    const shift = await CashierShifts.findOne({
        where: { user_id: req.user.id, status: "open" },
        include: [{ model: Users, attributes: ["uuid", "name", "email", "role"] }]
    });

    if (!shift) {
        throw new AppError("Tidak ada shift kasir yang sedang aktif", 404);
    }

    const summary = await buildShiftCashSummary(shift);
    return sendSuccess(res, 200, "Shift aktif berhasil diambil", {
        shift,
        summary
    });
});

export const closeShift = asyncHandler(async (req, res) => {
    const shift = await CashierShifts.findOne({
        where: { user_id: req.user.id, status: "open" }
    });
    if (!shift) {
        throw new AppError("Tidak ada shift aktif untuk ditutup", 404);
    }

    const { actual_cash, note } = req.body || {};
    if (actual_cash === undefined || actual_cash === null) {
        throw new AppError("actual_cash wajib diisi saat menutup shift", 400);
    }

    const actualCashNum = Number(actual_cash);
    if (!Number.isFinite(actualCashNum) || actualCashNum < 0) {
        throw new AppError("actual_cash harus berupa angka >= 0", 400);
    }

    const summary = await buildShiftCashSummary(shift);
    const expectedCash = summary.expectedCash;
    const roundedActual = Math.round(actualCashNum);
    const discrepancy = roundedActual - expectedCash;

    await shift.update({
        closed_at: new Date(),
        expected_cash: expectedCash,
        actual_cash: roundedActual,
        discrepancy,
        status: "closed",
        note: note !== undefined ? String(note).trim() : shift.note
    });

    return sendSuccess(res, 200, "Shift kasir berhasil ditutup", {
        shift,
        summary
    });
});

export const getShifts = asyncHandler(async (req, res) => {
    const { page, limit, offset } = parsePagination(req.query, 20);
    const { status } = req.query;

    const where = {};
    if (req.user.role !== "admin") {
        where.user_id = req.user.id;
    }
    if (status && ["open", "closed"].includes(status)) {
        where.status = status;
    }

    const { count, rows } = await CashierShifts.findAndCountAll({
        where,
        include: [{ model: Users, attributes: ["uuid", "name", "email", "role"] }],
        order: [["opened_at", "DESC"], ["id", "DESC"]],
        limit,
        offset
    });

    return sendSuccess(res, 200, "Riwayat shift berhasil diambil", rows, {
        totalItems: count,
        totalPages: Math.ceil(count / limit),
        currentPage: page
    });
});
