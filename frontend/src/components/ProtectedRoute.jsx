
import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import api from "../services/api";

function ProtectedRoute({ children }) {
    const [authenticated, setAuthenticated] = useState(null);

    useEffect(() => {
        const checkAuth = async () => {
            try {
                await api.get("/auth/me");
                setAuthenticated(true);
            } catch {
                setAuthenticated(false);
            }
        };

        checkAuth();
    }, []);

    if (authenticated === null) {
        return <div className="loading-screen">Checking session...</div>;
    }

    return authenticated
        ? children
        : <Navigate to="/login" replace />;
}

export default ProtectedRoute;
