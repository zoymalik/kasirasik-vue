import { Sequelize } from "sequelize";
import db from "../config/Database.js";

const { DataTypes } = Sequelize;

const Transactions = db.define('transaction', {
    invoice_number: {
        type: DataTypes.STRING,
        allowNull: true
    },
    user_id: {
        type: DataTypes.INTEGER,
        allowNull: false
    },
    shift_id: {
        type: DataTypes.INTEGER,
        allowNull: true
    },
    subtotal: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 0
    },
    discount_amount: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 0
    },
    tax_amount: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 0
    },
    total_price: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 0
    },
    paid_amount: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 0
    },
    change_amount: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 0
    },
    payment_method: {
        type: DataTypes.ENUM('cash', 'qris', 'transfer', 'debit'),
        allowNull: false,
        defaultValue: 'cash'
    },
    status: {
        type: DataTypes.ENUM('completed', 'voided'),
        allowNull: false,
        defaultValue: 'completed'
    },
    void_reason: {
        type: DataTypes.STRING,
        allowNull: true
    },
    voided_by: {
        type: DataTypes.INTEGER,
        allowNull: true
    },
    voided_at: {
        type: DataTypes.DATE,
        allowNull: true
    },
    note: {
        type: DataTypes.STRING,
        allowNull: true
    }
}, {
    freezeTableName: true
});

export default Transactions;
