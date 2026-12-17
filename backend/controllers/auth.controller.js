
import crypto, { createHmac, timingSafeEqual } from "crypto";
import jwt from "jsonwebtoken";

import User from "../models/user.modal.js";
import { redisClient } from "../config/redis.js";
import { sendOTPEmail } from "../utils/mail.js";

const OTP_EXPIRY = 300;
const OTP_COOLDOWN = 60;
const MAX_ATTEMPTS = 5;

const normalizeEmail = (email) => email.trim().toLowerCase();

const createOTPHash = (email, otp) => {
    return createHmac("sha256", process.env.JWT_SECRET)
        .update(`${email}:${otp}`)
        .digest("hex");
};

const setAuthCookie = (res, token) => {
    res.cookie("token", token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        maxAge: 7 * 24 * 60 * 60 * 1000
    });
};

const createToken = (user) => {
    return jwt.sign(
        { userId: user._id },
        process.env.JWT_SECRET,
        { expiresIn: "7d" }
    );
};


// SEND OTP
export const sendOTP = async (req, res) => {
    try {
        const { email, name, mode } = req.body;

        if (!email || !["signup", "login"].includes(mode)) {
            return res.status(400).json({
                success: false,
                message: "Email and valid mode are required"
            });
        }

        const normalizedEmail = normalizeEmail(email);

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
            return res.status(400).json({
                success: false,
                message: "Enter a valid email address"
            });
        }

        if (mode === "signup" && (!name || !name.trim())) {
            return res.status(400).json({
                success: false,
                message: "Full name is required"
            });
        }

        if (mode === "signup" && name.trim().length > 80) {
            return res.status(400).json({
                success: false,
                message: "Name is too long"
            });
        }

        const existingUser = await User.findOne({
            email: normalizedEmail
        });

        if (mode === "signup" && existingUser) {
            return res.status(409).json({
                success: false,
                message: "Account already exists. Please log in."
            });
        }

        if (mode === "login" && !existingUser) {
            return res.status(404).json({
                success: false,
                message: "Account not found. Please sign up."
            });
        }

        const cooldownKey = `otp-cooldown:${normalizedEmail}`;

        const cooldown = await redisClient.set(
            cooldownKey,
            "1",
            { NX: true, EX: OTP_COOLDOWN }
        );

        if (cooldown !== "OK") {
            return res.status(429).json({
                success: false,
                message: "Please wait before requesting another OTP"
            });
        }

        const otp = crypto.randomInt(0, 1000000)
            .toString()
            .padStart(6, "0");

        const otpData = {
            hash: createOTPHash(normalizedEmail, otp),
            mode,
            name: mode === "signup" ? name.trim() : null,
            attempts: 0
        };

        await redisClient.set(
            `otp:${normalizedEmail}`,
            JSON.stringify(otpData),
            { EX: OTP_EXPIRY }
        );

        try {
            await sendOTPEmail(normalizedEmail, otp);
        } catch (error) {
            await redisClient.del(`otp:${normalizedEmail}`);
            await redisClient.del(cooldownKey);
            throw error;
        }

        return res.status(200).json({
            success: true,
            message: "OTP sent successfully"
        });

    } catch (error) {
        console.error("Send OTP error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Unable to send OTP"
        });
    }
};


// VERIFY OTP
export const verifyOTP = async (req, res) => {
    try {
        const { email, otp } = req.body;

        if (!email || !otp || !/^\d{6}$/.test(otp)) {
            return res.status(400).json({
                success: false,
                message: "Enter your email and valid six-digit OTP"
            });
        }

        const normalizedEmail = normalizeEmail(email);
        const otpKey = `otp:${normalizedEmail}`;

        const storedData = await redisClient.get(otpKey);

        if (!storedData) {
            return res.status(400).json({
                success: false,
                message: "OTP expired or not found"
            });
        }

        const otpData = JSON.parse(storedData);

        const enteredHash = createOTPHash(normalizedEmail, otp);

        const storedBuffer = Buffer.from(otpData.hash, "hex");
        const enteredBuffer = Buffer.from(enteredHash, "hex");

        const isValid =
            storedBuffer.length === enteredBuffer.length &&
            timingSafeEqual(storedBuffer, enteredBuffer);

        if (!isValid) {
            otpData.attempts += 1;

            if (otpData.attempts >= MAX_ATTEMPTS) {
                await redisClient.del(otpKey);
            } else {
                const remainingTTL = await redisClient.ttl(otpKey);

                if (remainingTTL > 0) {
                    await redisClient.set(
                        otpKey,
                        JSON.stringify(otpData),
                        { EX: remainingTTL }
                    );
                }
            }

            return res.status(400).json({
                success: false,
                message: otpData.attempts >= MAX_ATTEMPTS
                    ? "Too many incorrect attempts. Request a new OTP."
                    : "Invalid OTP"
            });
        }

        await redisClient.del(otpKey);
        await redisClient.del(`otp-cooldown:${normalizedEmail}`);

        let user;

        if (otpData.mode === "signup") {
            user = await User.findOne({ email: normalizedEmail });

            if (user) {
                return res.status(409).json({
                    success: false,
                    message: "Account already exists. Please log in."
                });
            }

            user = await User.create({
                name: otpData.name,
                email: normalizedEmail,
                isEmailVerified: true
            });
        } else {
            user = await User.findOne({
                email: normalizedEmail,
                isEmailVerified: true
            });

            if (!user) {
                return res.status(404).json({
                    success: false,
                    message: "User account not found"
                });
            }
        }

        const token = createToken(user);

        setAuthCookie(res, token);

        return res.status(200).json({
            success: true,
            message: "Authentication successful",
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                profilePicture: user.profilePicture
            }
        });

    } catch (error) {
        console.error("Verify OTP error:", error.message);

        return res.status(500).json({
            success: false,
            message: "OTP verification failed"
        });
    }
};


// GET CURRENT USER
export const getCurrentUser = async (req, res) => {
    try {
        const user = await User.findById(req.userId).select(
            "name email profilePicture"
        );

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found"
            });
        }

        return res.status(200).json({
            success: true,
            user
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Unable to get user"
        });
    }
};


// LOGOUT
export const logout = (req, res) => {
    res.clearCookie("token", {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax"
    });

    return res.status(200).json({
        success: true,
        message: "Logged out successfully"
    });
};
