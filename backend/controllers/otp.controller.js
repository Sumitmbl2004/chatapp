
import crypto, { createHmac, timingSafeEqual } from "crypto";

import { redisClient } from "../config/redis.js";
import { sendOTPEmail } from "../utils/mail.js";

const OTP_EXPIRY = 300;

// Generate and send OTP
export const sendOTP = async (req, res) => {
    try {
        const { email } = req.body;

        if (!email) {
            return res.status(400).json({
                success: false,
                message: "Email is required"
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        const otp = crypto.randomInt(0, 1000000)
            .toString()
            .padStart(6, "0");

        const hashedOTP = createHmac(
            "sha256",
            process.env.JWT_SECRET
        )
            .update(`${normalizedEmail}:${otp}`)
            .digest("hex");

        await redisClient.set(
            `otp:${normalizedEmail}`,
            hashedOTP,
            { EX: OTP_EXPIRY }
        );

        // Send OTP using Brevo
        await sendOTPEmail(normalizedEmail, otp);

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


// Verify OTP
export const verifyOTP = async (req, res) => {
    try {
        const { email, otp } = req.body;

        if (!email || !otp) {
            return res.status(400).json({
                success: false,
                message: "Email and OTP are required"
            });
        }

        if (!/^\d{6}$/.test(otp)) {
            return res.status(400).json({
                success: false,
                message: "OTP must contain six digits"
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        const storedHash = await redisClient.get(
            `otp:${normalizedEmail}`
        );

        if (!storedHash) {
            return res.status(400).json({
                success: false,
                message: "OTP expired or not found"
            });
        }

        const enteredHash = createHmac(
            "sha256",
            process.env.JWT_SECRET
        )
            .update(`${normalizedEmail}:${otp}`)
            .digest("hex");

        const storedBuffer = Buffer.from(storedHash, "hex");
        const enteredBuffer = Buffer.from(enteredHash, "hex");

        if (
            storedBuffer.length !== enteredBuffer.length ||
            !timingSafeEqual(storedBuffer, enteredBuffer)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid OTP"
            });
        }

        await redisClient.del(`otp:${normalizedEmail}`);

        return res.status(200).json({
            success: true,
            message: "Email verified successfully"
        });

    } catch (error) {
        console.error("Verify OTP error:", error.message);

        return res.status(500).json({
            success: false,
            message: "OTP verification failed"
        });
    }
};
