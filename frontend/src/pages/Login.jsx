
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../services/api";

function Login() {
    const navigate = useNavigate();

    const [email, setEmail] = useState("");
    const [otp, setOtp] = useState("");
    const [otpSent, setOtpSent] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");

    const sendOTP = async (e) => {
        e.preventDefault();
        setError("");
        setMessage("");
        setLoading(true);

        try {
            const response = await api.post("/auth/send-otp", {
                email,
                mode: "login"
            });

            setOtpSent(true);
            setMessage(response.data.message);

        } catch (err) {
            setError(err.response?.data?.message || "Unable to send OTP");
        } finally {
            setLoading(false);
        }
    };

    const verifyOTP = async (e) => {
        e.preventDefault();
        setError("");
        setLoading(true);

        try {
            await api.post("/auth/verify-otp", {
                email,
                otp
            });

            navigate("/chat");

        } catch (err) {
            setError(err.response?.data?.message || "Invalid OTP");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="auth-page">
            <div className="auth-card">
                <div className="brand">
                    <div className="brand-icon">C</div>
                    <h1>Connect</h1>
                </div>

                <h2>Welcome back</h2>
                <p className="auth-subtitle">
                    Login using your email address.
                </p>

                {!otpSent ? (
                    <form onSubmit={sendOTP}>
                        <label>Email address</label>
                        <input
                            type="email"
                            placeholder="Enter your email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            required
                        />

                        <button disabled={loading}>
                            {loading ? "Sending OTP..." : "Send login OTP"}
                        </button>
                    </form>
                ) : (
                    <form onSubmit={verifyOTP}>
                        <p className="otp-info">
                            Enter the verification code sent to {email}.
                        </p>

                        <label>Verification code</label>
                        <input
                            type="text"
                            inputMode="numeric"
                            maxLength={6}
                            placeholder="000000"
                            value={otp}
                            onChange={(e) =>
                                setOtp(e.target.value.replace(/\D/g, ""))
                            }
                            required
                        />

                        <button disabled={loading}>
                            {loading ? "Verifying..." : "Verify and login"}
                        </button>

                        <button
                            type="button"
                            className="secondary-button"
                            onClick={() => {
                                setOtpSent(false);
                                setOtp("");
                                setMessage("");
                            }}
                        >
                            Back
                        </button>
                    </form>
                )}

                {error && <p className="error-message">{error}</p>}
                {message && <p className="success-message">{message}</p>}

                <p className="auth-footer">
                    New here? <Link to="/signup">Create account</Link>
                </p>
            </div>
        </div>
    );
}

export default Login;
