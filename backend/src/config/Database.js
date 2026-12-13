import { Sequelize } from "sequelize";

const db = new Sequelize({
    dialect: "sqlite",
    storage: process.env.DB_STORAGE || "./database.sqlite",
    logging: false
});

export { db };
export default db;
