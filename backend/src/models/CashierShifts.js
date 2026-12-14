import { Sequelize } from "sequelize";
import db from "../config/Database.js";

const { DataTypes } = Sequelize;

const CashierShifts = db.define('cashier_shifts', {
    user_id: {
        type: DataTypes.INTEGER,
        allowNull: false
    },
    opened_at: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW
    },
    closed_at: {
        type: DataTypes.DATE,
        allowNull: true
    },
    opening_cash: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 0,
        validate: {
            min: 0
        }
    },
    expected_cash: {
        type: DataTypes.INTEGER,
        allowNull: true
    },
    actual_cash: {
        type: DataTypes.INTEGER,
        allowNull: true
    },
    discrepancy: {
        type: DataTypes.INTEGER,
        allowNull: true
    },
    status: {
        type: DataTypes.ENUM('open', 'closed'),
        allowNull: false,
        defaultValue: 'open'
    },
    note: {
        type: DataTypes.STRING,
        allowNull: true
    }
}, {
    freezeTableName: true
});

export default CashierShifts;
