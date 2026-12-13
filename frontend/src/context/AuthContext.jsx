import { createContext, useContext, useEffect, useState } from "react";

import {
    loginUser,
    setAuthToken,
    setUnauthorizedHandler
} from "../services/api";


const AuthContext = createContext(null);

export function AuthProvider({ children }) {
    const [token, setToken] = useState(null);
    const [user, setUser] = useState(null);

    const login = async (email, password) => {
        const response = await loginUser(email, password);

        setAuthToken(response.token);
        setToken(response.token);
        setUser(response.user);
    };

    const logout = () => {
        setAuthToken(null);
        setToken(null);
        setUser(null);
    };

    useEffect(() => {
    setUnauthorizedHandler(logout);

    return () => {
        setUnauthorizedHandler(null);
    };
    }, []);

    const value = {
        token,
        user,
        isAuthenticated: Boolean(token),
        login,
        logout
    };

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
    return useContext(AuthContext);
}