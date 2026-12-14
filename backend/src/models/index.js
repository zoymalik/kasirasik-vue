import { DataTypes } from "sequelize";
import db from "../config/Database.js";
import Users from "./Users.js";
import Category from "./Category.js";
import Products from "./Products.js";
import CashierShifts from "./CashierShifts.js";
import Transactions from "./Transaction.js";
import TransactionDetails from "./TransactionDetails.js";
import StockMovements from "./StockMovements.js";

// Define all model associations in one place
Category.hasMany(Products, { foreignKey: 'category_id' });
Products.belongsTo(Category, { foreignKey: 'category_id' });

Users.hasMany(CashierShifts, { foreignKey: 'user_id' });
CashierShifts.belongsTo(Users, { foreignKey: 'user_id' });

Users.hasMany(Transactions, { foreignKey: 'user_id', as: 'cashierTransactions' });
Transactions.belongsTo(Users, { foreignKey: 'user_id', as: 'cashier' });
Transactions.belongsTo(Users, { foreignKey: 'voided_by', as: 'voider' });

CashierShifts.hasMany(Transactions, { foreignKey: 'shift_id' });
Transactions.belongsTo(CashierShifts, { foreignKey: 'shift_id' });

Transactions.hasMany(TransactionDetails, { foreignKey: 'transaction_id' });
TransactionDetails.belongsTo(Transactions, { foreignKey: 'transaction_id' });

Products.hasMany(TransactionDetails, { foreignKey: 'product_id' });
TransactionDetails.belongsTo(Products, { foreignKey: 'product_id' });

Products.hasMany(StockMovements, { foreignKey: 'product_id' });
StockMovements.belongsTo(Products, { foreignKey: 'product_id' });

Users.hasMany(StockMovements, { foreignKey: 'user_id' });
StockMovements.belongsTo(Users, { foreignKey: 'user_id' });

const MISSING_COLUMN_MIGRATIONS = [
    {
        table: 'users',
        columns: [
            { name: 'is_active', def: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true } },
            { name: 'token_version', def: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 } }
        ]
    },
    {
        table: 'products',
        columns: [
            { name: 'sku', def: { type: DataTypes.STRING, allowNull: true } },
            { name: 'cost_price', def: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 } },
            { name: 'min_stock', def: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 5 } },
            { name: 'is_active', def: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true } }
        ]
    },
    {
        table: 'transaction',
        columns: [
            { name: 'invoice_number', def: { type: DataTypes.STRING, allowNull: true } },
            { name: 'shift_id', def: { type: DataTypes.INTEGER, allowNull: true } },
            { name: 'subtotal', def: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 } },
            { name: 'discount_amount', def: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 } },
            { name: 'tax_amount', def: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 } },
            { name: 'payment_method', def: { type: DataTypes.STRING, allowNull: false, defaultValue: 'cash' } },
            { name: 'status', def: { type: DataTypes.STRING, allowNull: false, defaultValue: 'completed' } },
            { name: 'void_reason', def: { type: DataTypes.STRING, allowNull: true } },
            { name: 'voided_by', def: { type: DataTypes.INTEGER, allowNull: true } },
            { name: 'voided_at', def: { type: DataTypes.DATE, allowNull: true } },
            { name: 'note', def: { type: DataTypes.STRING, allowNull: true } }
        ]
    },
    {
        table: 'transaction_details',
        columns: [
            { name: 'cost_each', def: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 } }
        ]
    }
];

/**
 * Syncs models, safely adds new columns on existing SQLite tables without data loss,
 * creates unique indexes, and normalizes legacy role strings.
 */
export const initDatabase = async () => {
    await db.authenticate();
    await db.sync();

    const qi = db.getQueryInterface();
    for (const migration of MISSING_COLUMN_MIGRATIONS) {
        const existing = await qi.describeTable(migration.table);
        for (const col of migration.columns) {
            if (!existing[col.name]) {
                await qi.addColumn(migration.table, col.name, col.def);
            }
        }
    }

    await db.query("CREATE UNIQUE INDEX IF NOT EXISTS idx_users_email ON users(email)");
    await db.query("CREATE UNIQUE INDEX IF NOT EXISTS idx_users_uuid ON users(uuid)");
    await db.query("CREATE UNIQUE INDEX IF NOT EXISTS idx_products_name ON products(name)");
    await db.query("CREATE UNIQUE INDEX IF NOT EXISTS idx_products_sku ON products(sku) WHERE sku IS NOT NULL");
    await db.query("CREATE UNIQUE INDEX IF NOT EXISTS idx_transaction_invoice ON [transaction](invoice_number) WHERE invoice_number IS NOT NULL");

    // Normalize legacy 'kasir' role to 'cashier'
    await db.query("UPDATE users SET role = 'cashier' WHERE role = 'kasir'");
};

export {
    db,
    Users,
    Category,
    Products,
    CashierShifts,
    Transactions,
    TransactionDetails,
    StockMovements
};
