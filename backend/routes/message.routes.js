
import express from "express";

import {
    getMessages,
    uploadMessage,
    getAttachmentUrl
} from "../controllers/message.controller.js";

import { protect } from "../middleware/auth.middleware.js";
import upload from "../middleware/upload.middleware.js";

const router = express.Router();

router.get(
    "/conversations/:userId",
    protect,
    getMessages
);

router.post(
    "/upload",
    protect,
    upload.single("file"),
    uploadMessage
);

router.get(
    "/attachments/:messageId",
    protect,
    getAttachmentUrl
);

export default router;
