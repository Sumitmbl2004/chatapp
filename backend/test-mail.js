import "dotenv/config";

console.log("API key loaded:", !!process.env.BREVO_API_KEY);
console.log("API key length:", process.env.BREVO_API_KEY?.length);
console.log("Sender loaded:", !!process.env.BREVO_SENDER_EMAIL);
import "dotenv/config";
import { sendOTPEmail } from "./utils/mail.js";

const testEmail = async () => {
  try {
    await sendOTPEmail("YOUR_RECEIVER_EMAIL@gmail.com", "123456");
    console.log("Test email sent successfully!");
  } catch (error) {
    console.error("Email error:", error);
  }
};

testEmail();
