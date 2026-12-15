import jwt from "jsonwebtoken";
import { Users } from "../models/index.js";
import { AppError, asyncHandler } from "../utils/http.js";

export const verifyToken = asyncHandler(async (req, res, next) => {
    const secret = process.env.JWT_SECRET;
    if (!secret) {
        throw new AppError("Konfigurasi JWT_SECRET belum diatur di server", 500);
    }

    const authHeader = req.headers.authorization;
    if (!authHeader) {
        throw new AppError("Token tidak ditemukan", 401);
    }

    const match = authHeader.match(/^Bearer\s+(\S+)$/i);
    if (!match) {
        throw new AppError("Format token tidak valid. Gunakan: Bearer <token>", 401);
    }

    const token = match[1];
    let decoded;
    try {
        decoded = jwt.verify(token, secret);
    } catch {
        throw new AppError("Token tidak valid atau sudah kedaluwarsa", 401);
    }

    const user = await Users.findOne({
        attributes: ["id", "uuid", "name", "email", "role", "is_active", "token_version"],
        where: { uuid: decoded.uuid }
    });

    if (!user) {
        throw new AppError("User tidak ditemukan", 401);
    }

    if (!user.is_active) {
        throw new AppError("Akun Anda sedang dinonaktifkan", 403);
    }

    if (typeof decoded.tv !== "number" || decoded.tv !== user.token_version) {
        throw new AppError("Token sudah tidak berlaku, silakan login ulang", 401);
    }

    req.user = {
        id: user.id,
        uuid: user.uuid,
        name: user.name,
        email: user.email,
        role: user.role
    };

    next();
});


export const authorizeRoles = (...allowedRoles) => (req, res, next) => {
    if (!req.user) {
        return next(new AppError("Autentikasi diperlukan", 401));
    }
    if (!allowedRoles.includes(req.user.role)) {
        return next(new AppError("Akses ditolak: Anda tidak memiliki izin", 403));
    }
    next();
};

export const adminOnly = authorizeRoles("admin");
