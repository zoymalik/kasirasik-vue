import argon2 from "argon2";
import { Op } from "sequelize";
import { CashierShifts, Transactions, Users } from "../models/index.js";
import { AppError, asyncHandler, parsePagination, sendSuccess } from "../utils/http.js";

const USER_PUBLIC_ATTRIBUTES = ["uuid", "name", "email", "role", "is_active"];
const ALLOWED_ROLES = ["admin", "cashier"];

export const getUsers = asyncHandler(async (req, res) => {
    const { page, limit, offset } = parsePagination(req.query, 20);
    const { search = "", role, is_active } = req.query;

    const where = {};
    if (search) {
        where[Op.or] = [
            { name: { [Op.like]: `%${search}%` } },
            { email: { [Op.like]: `%${search}%` } }
        ];
    }
    if (role && ALLOWED_ROLES.includes(role)) {
        where.role = role;
    }
    if (is_active === "true" || is_active === "false") {
        where.is_active = is_active === "true";
    }

    const { count, rows } = await Users.findAndCountAll({
        attributes: USER_PUBLIC_ATTRIBUTES,
        where,
        limit,
        offset,
        order: [["id", "ASC"]]
    });

    return sendSuccess(res, 200, "Data user berhasil diambil", rows, {
        totalItems: count,
        totalPages: Math.ceil(count / limit),
        currentPage: page
    });
});

export const getUsersById = asyncHandler(async (req, res) => {
    const user = await Users.findOne({
        attributes: USER_PUBLIC_ATTRIBUTES,
        where: { uuid: req.params.id }
    });

    if (!user) {
        throw new AppError("User tidak ditemukan", 404);
    }

    return sendSuccess(res, 200, "Detail user berhasil diambil", user);
});

export const createUsers = asyncHandler(async (req, res) => {
    const { name, email, password, confPassword, role = "cashier" } = req.body || {};

    if (!name || !email || !password || !confPassword) {
        throw new AppError("Name, email, password, dan confPassword wajib diisi", 400);
    }
    if (password !== confPassword) {
        throw new AppError("Password dan Confirm Password tidak sama", 400);
    }
    if (String(password).length < 6) {
        throw new AppError("Password minimal 6 karakter", 400);
    }
    if (!ALLOWED_ROLES.includes(role)) {
        throw new AppError("Role harus 'admin' atau 'cashier'", 400);
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const existing = await Users.findOne({ where: { email: normalizedEmail } });
    if (existing) {
        throw new AppError("Email sudah terdaftar", 409);
    }

    const hashPassword = await argon2.hash(String(password));
    const created = await Users.create({
        name: String(name).trim(),
        email: normalizedEmail,
        password: hashPassword,
        role,
        is_active: true
    });

    return sendSuccess(res, 201, "User berhasil dibuat", {
        uuid: created.uuid,
        name: created.name,
        email: created.email,
        role: created.role,
        is_active: created.is_active
    });
});

export const updateUsers = asyncHandler(async (req, res) => {
    const user = await Users.findOne({
        where: { uuid: req.params.id }
    });
    if (!user) {
        throw new AppError("User tidak ditemukan", 404);
    }

    const { name, email, password, confPassword, role, is_active } = req.body || {};
    const updates = {};

    if (name !== undefined) {
        updates.name = String(name).trim();
    }

    if (email !== undefined) {
        const normalizedEmail = String(email).trim().toLowerCase();
        if (normalizedEmail !== user.email) {
            const dup = await Users.findOne({ where: { email: normalizedEmail } });
            if (dup) {
                throw new AppError("Email sudah digunakan user lain", 409);
            }
        }
        updates.email = normalizedEmail;
    }

    if (role !== undefined) {
        if (!ALLOWED_ROLES.includes(role)) {
            throw new AppError("Role harus 'admin' atau 'cashier'", 400);
        }
        if (user.id === req.user.id && role !== "admin") {
            throw new AppError("Tidak dapat menurunkan role akun Anda sendiri", 400);
        }
        updates.role = role;
    }

    if (is_active !== undefined) {
        const activeFlag = Boolean(is_active);
        if (user.id === req.user.id && !activeFlag) {
            throw new AppError("Tidak dapat menonaktifkan akun Anda sendiri", 400);
        }
        updates.is_active = activeFlag;
        if (!activeFlag) {
            updates.token_version = user.token_version + 1;
        }
    }

    if (password !== undefined && password !== "" && password !== null) {
        if (password !== confPassword) {
            throw new AppError("Password dan Confirm Password tidak sama", 400);
        }
        if (String(password).length < 6) {
            throw new AppError("Password minimal 6 karakter", 400);
        }
        updates.password = await argon2.hash(String(password));
        updates.token_version = (updates.token_version ?? user.token_version) + 1;
    }

    await user.update(updates);

    return sendSuccess(res, 200, "User berhasil diperbarui", {
        uuid: user.uuid,
        name: user.name,
        email: user.email,
        role: user.role,
        is_active: user.is_active
    });
});

export const deleteUser = asyncHandler(async (req, res) => {
    const user = await Users.findOne({
        where: { uuid: req.params.id }
    });
    if (!user) {
        throw new AppError("User tidak ditemukan", 404);
    }

    if (user.id === req.user.id) {
        throw new AppError("Tidak dapat menghapus akun Anda sendiri", 400);
    }

    const [trxCount, shiftCount] = await Promise.all([
        Transactions.count({ where: { user_id: user.id } }),
        CashierShifts.count({ where: { user_id: user.id } })
    ]);

    if (trxCount > 0 || shiftCount > 0) {
        await user.update({
            is_active: false,
            token_version: user.token_version + 1
        });
        return sendSuccess(
            res,
            200,
            "User dinonaktifkan karena memiliki riwayat transaksi/shift",
            { uuid: user.uuid, is_active: false }
        );
    }

    await user.destroy();
    return sendSuccess(res, 200, "User berhasil dihapus");
});
