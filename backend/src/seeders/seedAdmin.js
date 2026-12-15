import argon2 from "argon2";
import { Users } from "../models/index.js";

export const seedAdmin = async () => {
    const name = process.env.SEED_ADMIN_NAME;
    const email = (process.env.SEED_ADMIN_EMAIL).trim().toLowerCase();
    const password = process.env.SEED_ADMIN_PASSWORD;

    const existingByEmail = await Users.findOne({ where: { email } });
    if (existingByEmail) {
        if (existingByEmail.role !== "admin" || !existingByEmail.is_active) {
            await existingByEmail.update({ role: "admin", is_active: true });
        }
        return { created: false, user: existingByEmail };
    }

    const existingAnyAdmin = await Users.findOne({ where: { role: "admin" } });
    if (existingAnyAdmin) {
        return { created: false, user: existingAnyAdmin };
    }

    const hashedPassword = await argon2.hash(password);
    const admin = await Users.create({
        name,
        email,
        password: hashedPassword,
        role: "admin",
        is_active: true,
        token_version: 0
    });

    console.log(`[Seeder] Admin user created: ${email}`);
    return { created: true, user: admin };
};
