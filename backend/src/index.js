import "dotenv/config";
import express from "express";
import cors from "cors";
import { pathToFileURL } from "url";
import { initDatabase } from "./models/index.js";
import { seedAdmin } from "./seeders/seedAdmin.js";
import UserRoute from "./routes/UserRoute.js";
import ProductRoute from "./routes/ProductRoute.js";
import CategoryRoute from "./routes/CategoryRoute.js";
import AuthRoute from "./routes/AuthRoute.js";
import ShiftRoute from "./routes/ShiftRoute.js";
import TransactionRoute from "./routes/TransactionRoute.js";
import TransactionDetailRoute from "./routes/TransactionDetailRoute.js";
import ReportRoute from "./routes/ReportRoute.js";

const app = express();

const allowedOrigins = (process.env.APP_ORIGIN || "")
    .split(",")
    .map((o) => o.trim())
    .filter(Boolean);

app.use(cors({
    origin: allowedOrigins.length > 0 ? allowedOrigins : true,
    credentials: true
}));
app.use(express.json());

app.get("/", (req, res) => {
    res.status(200).json({
        success: true,
        message: "KasirAsik Backend API is running"
    });
});

app.use(AuthRoute);
app.use(UserRoute);
app.use(CategoryRoute);
app.use(ProductRoute);
app.use(ShiftRoute);
app.use(TransactionRoute);
app.use(TransactionDetailRoute);
app.use(ReportRoute);

// 404 handler
app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: `Endpoint ${req.method} ${req.originalUrl} tidak ditemukan`
    });
});

// Global error handler
app.use((err, req, res, next) => {
    if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
        return res.status(400).json({
            success: false,
            message: "Format JSON pada request body tidak valid"
        });
    }

    if (err.name === "SequelizeUniqueConstraintError") {
        const fields = err.errors?.map((e) => e.path).join(", ") || "data";
        return res.status(409).json({
            success: false,
            message: `Data duplikat pada field: ${fields}`
        });
    }

    if (err.name === "SequelizeValidationError") {
        const messages = err.errors?.map((e) => e.message) || ["Validasi data gagal"];
        return res.status(400).json({
            success: false,
            message: messages.join("; ")
        });
    }

    const statusCode = err.statusCode || 500;
    if (statusCode >= 500) {
        console.error("[Server Error]", err);
    }

    return res.status(statusCode).json({
        success: false,
        message: statusCode >= 500 ? "Internal Server Error" : err.message
    });
});

export const startServer = async () => {
    await initDatabase();
    await seedAdmin();

    const port = Number(process.env.APP_PORT) || 5000;
    return app.listen(port, () => {
        console.log(`Server up and running on port ${port} !!`);
    });
};

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
    startServer().catch((error) => {
        console.error("Failed to start server:", error);
        process.exit(1);
    });
}

export default app;
