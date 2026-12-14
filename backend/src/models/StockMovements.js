import { Sequelize } from "sequelize";
import db from "../config/Database.js";

const { DataTypes } = Sequelize;

const StockMovements = db.define('stock_movements', {
    product_id: {
        type: DataTypes.INTEGER,
        allowNull: false
    },
    user_id: {
        type: DataTypes.INTEGER,
        allowNull: false
    },
    reference_type: {
        type: DataTypes.ENUM('sale', 'restock', 'adjustment', 'void_return', 'initial'),
        allowNull: false
    },
    reference_id: {
        type: DataTypes.INTEGER,
        allowNull: true
    },
    quantity_change: {
        type: DataTypes.INTEGER,
        allowNull: false
    },
    stock_before: {
        type: DataTypes.INTEGER,
        allowNull: false
    },
    stock_after: {
        type: DataTypes.INTEGER,
        allowNull: false
    },
    note: {
        type: DataTypes.STRING,
        allowNull: true
    }
}, {
    freezeTableName: true
});

export default StockMovements;
