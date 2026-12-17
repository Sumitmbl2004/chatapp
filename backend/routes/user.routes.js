
import express from "express";

import {
    searchUsers,
    getRecentUsers
} from "../controllers/user.controller.js";

import { protect } from "../middleware/auth.middleware.js";

const router = express.Router();

router.get("/search", protect, searchUsers);
router.get("/recent", protect, getRecentUsers);

export default router;
