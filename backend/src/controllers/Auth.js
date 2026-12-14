import argon2 from "argon2";
import jwt from "jsonwebtoken";
import { Users } from "../models/index.js";
import { AppError, asyncHandler, sendSuccess } from "../utils/http.js";

const signUserToken = (user) => {
    const secret = process.env.JWT_SECRET;
    if (!secret) {
        throw new AppError("Konfigurasi JWT_SECRET belum diatur di server", 500);
    }

    return jwt.sign(
        {
            uuid: user.uuid,
            role: user.role,
            tv: user.token_version
        },
        secret,
        { expiresIn: process.env.JWT_EXPIRES_IN || "1d" }
    );
};

export const Login = asyncHandler(async (req, res) => {
    const { email, password } = req.body || {};

    if (!email || !password) {
        throw new AppError("Email dan password wajib diisi", 400);
    }

    const user = await Users.findOne({
        where: { email: String(email).trim().toLowerCase() }
    });

    if (!user) {
        throw new AppError("Email atau password salah", 401);
    }

    if (!user.is_active) {
        throw new AppError("Akun Anda sedang dinonaktifkan, hubungi admin", 403);
    }

    const match = await argon2.verify(user.password, String(password));
    if (!match) {
        throw new AppError("Email atau password salah", 401);
    }

    const token = signUserToken(user);

    return res.status(200).json({
        success: true,
        message: "Login Berhasil",
        token,
        data: {
            uuid: user.uuid,
            name: user.name,
            email: user.email,
            role: user.role
        }
    });
});

export const Me = asyncHandler(async (req, res) => {
    const user = await Users.findOne({
        attributes: ["uuid", "name", "email", "role", "is_active"],
        where: { uuid: req.user.uuid }
    });

    if (!user) {
        throw new AppError("User tidak ditemukan", 404);
    }

    return sendSuccess(res, 200, "Profil user berhasil diambil", user);
});

export const changePassword = asyncHandler(async (req, res) => {
    const { currentPassword, newPassword, confNewPassword } = req.body || {};

    if (!currentPassword || !newPassword || !confNewPassword) {
        throw new AppError("Password lama, password baru, dan konfirmasi password wajib diisi", 400);
    }
    if (newPassword.length < 6) {
        throw new AppError("Password baru minimal 6 karakter", 400);
    }
    if (newPassword !== confNewPassword) {
        throw new AppError("Password baru dan konfirmasi password tidak sama", 400);
    }

    const user = await Users.findByPk(req.user.id);
    if (!user) {
        throw new AppError("User tidak ditemukan", 404);
    }

    const match = await argon2.verify(user.password, String(currentPassword));
    if (!match) {
        throw new AppError("Password lama salah", 400);
    }

    const hashedPassword = await argon2.hash(String(newPassword));
    await user.update({
        password: hashedPassword,
        token_version: user.token_version + 1
    });

    const newToken = signUserToken(user);
    return res.status(200).json({
        success: true,
        message: "Password berhasil diubah",
        token: newToken
    });
});

export const logOut = asyncHandler(async (req, res) => {
    const user = await Users.findByPk(req.user.id);
    if (user) {
        await user.update({ token_version: user.token_version + 1 });
    }

    return sendSuccess(res, 200, "Logout berhasil, token telah dinonaktifkan");
});
