import { Category, Products } from "../models/index.js";
import { AppError, asyncHandler, sendSuccess } from "../utils/http.js";

export const getCategory = asyncHandler(async (req, res) => {
    const categories = await Category.findAll({
        order: [["id", "ASC"]]
    });
    return sendSuccess(res, 200, "Data kategori berhasil diambil", categories);
});

export const getCategoryById = asyncHandler(async (req, res) => {
    const category = await Category.findByPk(req.params.id);
    if (!category) {
        throw new AppError("Kategori tidak ditemukan", 404);
    }
    return sendSuccess(res, 200, "Detail kategori berhasil diambil", category);
});

export const createCategory = asyncHandler(async (req, res) => {
    const { name } = req.body || {};
    if (!name || !String(name).trim()) {
        throw new AppError("Nama kategori wajib diisi", 400);
    }

    const trimmedName = String(name).trim();
    const existing = await Category.findOne({ where: { name: trimmedName } });
    if (existing) {
        throw new AppError("Nama kategori sudah ada", 409);
    }

    const category = await Category.create({ name: trimmedName });
    return sendSuccess(res, 201, "Kategori berhasil dibuat", category);
});

export const updateCategory = asyncHandler(async (req, res) => {
    const category = await Category.findByPk(req.params.id);
    if (!category) {
        throw new AppError("Kategori tidak ditemukan", 404);
    }

    const { name } = req.body || {};
    if (!name || !String(name).trim()) {
        throw new AppError("Nama kategori wajib diisi", 400);
    }

    const trimmedName = String(name).trim();
    if (trimmedName !== category.name) {
        const existing = await Category.findOne({ where: { name: trimmedName } });
        if (existing) {
            throw new AppError("Nama kategori sudah digunakan", 409);
        }
    }

    await category.update({ name: trimmedName });
    return sendSuccess(res, 200, "Kategori berhasil diperbarui", category);
});

export const deleteCategory = asyncHandler(async (req, res) => {
    const category = await Category.findByPk(req.params.id);
    if (!category) {
        throw new AppError("Kategori tidak ditemukan", 404);
    }

    const productCount = await Products.count({ where: { category_id: category.id } });
    if (productCount > 0) {
        throw new AppError("Kategori tidak dapat dihapus karena masih digunakan oleh produk", 400);
    }

    await category.destroy();
    return sendSuccess(res, 200, "Kategori berhasil dihapus");
});
