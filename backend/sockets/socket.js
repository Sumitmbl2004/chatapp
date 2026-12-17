
import { Server } from "socket.io";
import jwt from "jsonwebtoken";
import cookie from "cookie";
import mongoose from "mongoose";

import Message from "../models/message.modal.js";
import User from "../models/user.modal.js";

export const initializeSocket = (httpServer, app) => {
    const io = new Server(httpServer, {
        cors: {
            origin: process.env.FRONTEND_URL,
            credentials: true
        }
    });

    app.set("io", io);

    io.use((socket, next) => {
        try {
            const cookies = cookie.parse(
                socket.handshake.headers.cookie || ""
            );

            const token = cookies.token;

            if (!token) {
                return next(new Error("Authentication required"));
            }

            const decoded = jwt.verify(token, process.env.JWT_SECRET);

            socket.userId = decoded.userId;

            next();

        } catch (error) {
            next(new Error("Invalid authentication"));
        }
    });

    io.on("connection", (socket) => {
        console.log("User connected:", socket.userId);

        socket.join(`user:${socket.userId}`);

        socket.on("send_message", async (data, callback) => {
            try {
                const { recipientId, text } = data || {};

                if (
                    !mongoose.isValidObjectId(recipientId) ||
                    typeof text !== "string" ||
                    !text.trim() ||
                    text.length > 5000
                ) {
                    return callback?.({
                        success: false,
                        message: "Invalid message"
                    });
                }

                if (recipientId === socket.userId.toString()) {
                    return callback?.({
                        success: false,
                        message: "You cannot message yourself"
                    });
                }

                const recipient = await User.findById(recipientId);

                if (!recipient) {
                    return callback?.({
                        success: false,
                        message: "Recipient not found"
                    });
                }

                const message = await Message.create({
                    sender: socket.userId,
                    recipient: recipientId,
                    text: text.trim()
                });

                const messageData = {
                    _id: message._id,
                    sender: message.sender,
                    recipient: message.recipient,
                    text: message.text,
                    attachment: message.attachment,
                    createdAt: message.createdAt
                };

                io.to(`user:${recipientId}`).emit(
                    "receive_message",
                    messageData
                );

                io.to(`user:${socket.userId}`).emit(
                    "receive_message",
                    messageData
                );

                callback?.({
                    success: true,
                    message: messageData
                });

            } catch (error) {
                console.error("Socket message error:", error.message);

                callback?.({
                    success: false,
                    message: "Unable to send message"
                });
            }
        });

        socket.on("disconnect", () => {
            console.log("User disconnected:", socket.userId);
        });
    });

    return io;
};
