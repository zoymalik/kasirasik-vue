import "dotenv/config";
import { db, initDatabase } from "../models/index.js";
import { seedAdmin } from "./seedAdmin.js";
import { seedDemoData } from "./seedDemo.js";

const run = async () => {
    try {
        await initDatabase();
        const { user: admin } = await seedAdmin();
        await seedDemoData(admin.id);
        console.log("[Seeder] All seeders completed successfully.");
        await db.close();
        process.exit(0);
    } catch (error) {
        console.error("[Seeder] Failed:", error);
        process.exit(1);
    }
};

run();
