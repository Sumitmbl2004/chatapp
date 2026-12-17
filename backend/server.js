
import "dotenv/config";
import http from "http";

import app from "./application.js";
import connectDB from "./config/db.js";
import { connectRedis } from "./config/redis.js";
import { initializeSocket } from "./sockets/socket.js";

const PORT = process.env.PORT || 3000;

const startServer = async () => {
    try {
        if (!process.env.JWT_SECRET) {
            throw new Error("JWT_SECRET is missing from .env");
        }

        if (!process.env.MONGO_URI || !process.env.REDIS_URL) {
            throw new Error("Database configuration is missing");
        }

        await connectDB();
        await connectRedis();

        const httpServer = http.createServer(app);

        initializeSocket(httpServer, app);

        httpServer.listen(PORT, () => {
            console.log(`Server running on port ${PORT}`);
        });

    } catch (error) {
        console.error("Server startup error:", error.message);
        process.exit(1);
    }
};

startServer();
