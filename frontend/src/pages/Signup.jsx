
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../services/api";

function Signup() {
    const navigate = useNavigate();

    const [name, setName] = useState("");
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
                name,
                email,
                mode: "signup"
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
            setError(err.response?.data?.message || "OTP verification failed");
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

                <h2>Create your account</h2>
                <p className="auth-subtitle">
                    Join your friends and start chatting.
                </p>

                {!otpSent ? (
                    <form onSubmit={sendOTP}>
                        <label>Full name</label>
                        <input
                            type="text"
                            placeholder="Enter your full name"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            required
                        />

                        <label>Email address</label>
                        <input
                            type="email"
                            placeholder="Enter your email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            required
                        />

                        <button disabled={loading}>
                            {loading ? "Sending OTP..." : "Create account"}
                        </button>
                    </form>
                ) : (
                    <form onSubmit={verifyOTP}>
                        <p className="otp-info">
                            Enter the six-digit code sent to {email}.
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
                            {loading ? "Verifying..." : "Verify and continue"}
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
                    Already have an account? <Link to="/login">Login</Link>
                </p>
            </div>
        </div>
    );
}

export default Signup;
