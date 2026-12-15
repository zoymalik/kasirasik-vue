import argon2 from "argon2";
import { Category, Products, StockMovements, Users } from "../models/index.js";

export const seedDemoData = async (adminUserId) => {
    // Ensure a sample cashier account exists
    const cashierEmail = process.env.SEED_CASHIER_EMAIL;
    let cashier = await Users.findOne({ where: { email: cashierEmail } });
    if (!cashier) {
        const hash = await argon2.hash(process.env.SEED_CASHIER_PASSWORD);
        cashier = await Users.create({
            name: process.env.SEED_CASHIER_NAME,
            email: cashierEmail,
            password: hash,
            role: "cashier",
            is_active: true
        });
    }

    const categoryNames = ["Makanan", "Minuman", "Snack"];
    const categoryMap = new Map();
    for (const catName of categoryNames) {
        let cat = await Category.findOne({ where: { name: catName } });
        if (!cat) {
            cat = await Category.create({ name: catName });
        }
        categoryMap.set(catName, cat.id);
    }

    const sampleProducts = [
        { name: "Nasi Goreng Spesial", sku: "SKU-MKN-001", price: 25000, cost_price: 15000, stock: 30, min_stock: 5, category: "Makanan" },
        { name: "Mie Ayam Bakso", sku: "SKU-MKN-002", price: 20000, cost_price: 12000, stock: 25, min_stock: 5, category: "Makanan" },
        { name: "Es Teh Manis", sku: "SKU-MNM-001", price: 6000, cost_price: 2000, stock: 50, min_stock: 10, category: "Minuman" },
        { name: "Kopi Susu Gula Aren", sku: "SKU-MNM-002", price: 18000, cost_price: 9000, stock: 40, min_stock: 8, category: "Minuman" },
        { name: "Kentang Goreng", sku: "SKU-SNK-001", price: 15000, cost_price: 8000, stock: 4, min_stock: 5, category: "Snack" }
    ];

    for (const item of sampleProducts) {
        const existing = await Products.findOne({ where: { name: item.name } });
        if (!existing) {
            const product = await Products.create({
                name: item.name,
                sku: item.sku,
                price: item.price,
                cost_price: item.cost_price,
                stock: item.stock,
                min_stock: item.min_stock,
                category_id: categoryMap.get(item.category),
                is_active: true
            });

            await StockMovements.create({
                product_id: product.id,
                user_id: adminUserId,
                reference_type: "initial",
                reference_id: product.id,
                quantity_change: item.stock,
                stock_before: 0,
                stock_after: item.stock,
                note: "Stok awal dari seeder"
            });
        }
    }
};
