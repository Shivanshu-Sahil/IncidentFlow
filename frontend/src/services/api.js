import axios from "axios";

const api = axios.create({
    baseURL:
        import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api",

    headers: {
        "Content-Type": "application/json",
    },
});

// Store the active JWT in JavaScript memory.
let authToken = null;

// Update or clear the active token.
export const setAuthToken = (token) => {
    authToken = token;
};
let unauthorizedHandler = null;

export const setUnauthorizedHandler = (handler) => {
    unauthorizedHandler = handler;
};

// Automatically attach JWT to protected API requests.
api.interceptors.request.use((config) => {
    if (authToken) {
        config.headers.Authorization = `Bearer ${authToken}`;
    }

    return config;
});
api.interceptors.response.use(
    (response) => response,

    (error) => {
        const requestUrl = error.config?.url || "";

        // Do not treat failed login attempts as expired sessions.
        if (
            error.response?.status === 401 &&
            requestUrl !== "/auth/login" &&
            authToken
        ) {
            setAuthToken(null);

            if (unauthorizedHandler) {
                unauthorizedHandler();
            }
        }

        return Promise.reject(error);
    }
);

// Authentication API
export const loginUser = async (email, password) => {
    const response = await api.post("/auth/login", {
        email,
        password,
    });

    return response.data;
};

// Incident APIs
export const getIncidents = async (params = {}) => {
    const response = await api.get("/incidents", { params });
    return response.data;
};

export const getIncidentStats = async () => {
    const response = await api.get("/incidents/stats");
    return response.data;
};

export const createIncident = async (incidentData) => {
    const response = await api.post("/incidents", incidentData);
    return response.data;
};

export const updateIncident = async (id, incidentData) => {
    const response = await api.put(`/incidents/${id}`, incidentData);
    return response.data;
};

export const updateIncidentStatus = async (id, status) => {
    const response = await api.patch(`/incidents/${id}/status`, { status });
    return response.data;
};

export const deleteIncident = async (id) => {
    const response = await api.delete(`/incidents/${id}`);
    return response.data;
};