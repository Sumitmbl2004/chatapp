
export const sendOTPEmail = async (email, otp) => {
    try {
        const response = await fetch(
            "https://api.brevo.com/v3/smtp/email",
            {
                method: "POST",
                headers: {
                    accept: "application/json",
                    "api-key": process.env.BREVO_API_KEY,
                    "content-type": "application/json"
                },
                body: JSON.stringify({
                    sender: {
                        name: "Chat App",
                        email: process.env.BREVO_SENDER_EMAIL
                    },
                    to: [{ email }],
                    subject: "Your Chat App OTP",
                    htmlContent: `
                        <div style="font-family:Arial;padding:20px">
                            <h2>Welcome to Chat App!</h2>
                            <p>Your verification code is:</p>
                            <h1 style="letter-spacing:8px">${otp}</h1>
                            <p>This OTP expires in 5 minutes.</p>
                            <p>Never share this code with anyone.</p>
                        </div>
                    `
                })
            }
        );

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message || "Brevo email failed");
        }

        console.log("OTP email sent successfully");

        return result;

    } catch (error) {
        console.error("Email error:", error.message);
        throw error;
    }
};
