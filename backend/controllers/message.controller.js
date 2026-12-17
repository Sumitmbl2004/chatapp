
import mongoose from "mongoose";
import { Readable } from "stream";

import Message from "../models/message.modal.js";
import User from "../models/user.modal.js";
import cloudinary from "../config/cloudinary.js";

const uploadToCloudinary = (file) => {
    return new Promise((resolve, reject) => {
        const uploadStream = cloudinary.uploader.upload_stream(
            {
                resource_type: "auto",
                type: "authenticated",
                folder: "chat_app"
            },
            (error, result) => {
                if (error) return reject(error);
                resolve(result);
            }
        );

        Readable.from(file.buffer).pipe(uploadStream);
    });
};

export const getMessages = async (req, res) => {
    try {
        const { userId } = req.params;

        if (!mongoose.isValidObjectId(userId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid user ID"
            });
        }

        const otherUser = await User.findById(userId);

        if (!otherUser) {
            return res.status(404).json({
                success: false,
                message: "User not found"
            });
        }

        const messages = await Message.find({
            $or: [
                { sender: req.userId, recipient: userId },
                { sender: userId, recipient: req.userId }
            ]
        }).sort({ createdAt: 1 });

        return res.status(200).json({
            success: true,
            messages
        });

    } catch (error) {
        console.error("Get messages error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Unable to load messages"
        });
    }
};

export const uploadMessage = async (req, res) => {
    let uploadedAsset = null;

    try {
        const { recipient, text } = req.body;

        if (!mongoose.isValidObjectId(recipient)) {
            return res.status(400).json({
                success: false,
                message: "Invalid recipient ID"
            });
        }

        if (recipient === req.userId.toString()) {
            return res.status(400).json({
                success: false,
                message: "You cannot message yourself"
            });
        }

        const otherUser = await User.findById(recipient);

        if (!otherUser) {
            return res.status(404).json({
                success: false,
                message: "Recipient not found"
            });
        }

        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: "Please select a file"
            });
        }

        uploadedAsset = await uploadToCloudinary(req.file);

        const isImage = req.file.mimetype.startsWith("image/");

        const message = await Message.create({
            sender: req.userId,
            recipient,
            text: (text || "").trim(),
            attachment: {
                url: null,
                publicId: uploadedAsset.public_id,
                resourceType: uploadedAsset.resource_type,
                format: uploadedAsset.format,
                type: isImage ? "image" : "file",
                filename: req.file.originalname,
                size: req.file.size,
                mimetype: req.file.mimetype
            }
        });

        const messageData = {
            _id: message._id,
            sender: message.sender,
            recipient: message.recipient,
            text: message.text,
            attachment: message.attachment,
            createdAt: message.createdAt
        };

        const io = req.app.get("io");

        if (io) {
            io.to(`user:${recipient}`).emit(
                "receive_message",
                messageData
            );

            io.to(`user:${req.userId}`).emit(
                "receive_message",
                messageData
            );
        }

        return res.status(201).json({
            success: true,
            message: "File uploaded successfully",
            data: messageData
        });

    } catch (error) {
        if (uploadedAsset?.public_id) {
            await cloudinary.uploader.destroy(
                uploadedAsset.public_id,
                {
                    resource_type: uploadedAsset.resource_type,
                    type: "authenticated"
                }
            ).catch(() => {});
        }

        console.error("Upload message error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Unable to upload file"
        });
    }
};

export const getAttachmentUrl = async (req, res) => {
    try {
        const { messageId } = req.params;

        if (!mongoose.isValidObjectId(messageId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid message ID"
            });
        }

        const message = await Message.findById(messageId);

        if (!message || !message.attachment?.publicId) {
            return res.status(404).json({
                success: false,
                message: "Attachment not found"
            });
        }

        const isParticipant =
            message.sender.toString() === req.userId.toString() ||
            message.recipient.toString() === req.userId.toString();

        if (!isParticipant) {
            return res.status(403).json({
                success: false,
                message: "You are not allowed to access this attachment"
            });
        }

        const url = cloudinary.utils.private_download_url(
            message.attachment.publicId,
            message.attachment.format,
            {
                resource_type: message.attachment.resourceType,
                type: "authenticated",
                expires_at: Math.floor(Date.now() / 1000) + 300,
                attachment: message.attachment.type !== "image"
            }
        );

        return res.status(200).json({
            success: true,
            url
        });

    } catch (error) {
        console.error("Attachment URL error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Unable to access attachment"
        });
    }
};
