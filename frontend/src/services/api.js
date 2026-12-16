import axios from "axios";

let unauthorizedHandler = null;

export function setUnauthorizedHandler(handler) {
    unauthorizedHandler = handler;
}

const api = axios.create({
    baseURL: import.meta.env.VITE_API_BASE_URL,
    headers: {
        "Content-Type": "application/json"
    }
});

api.interceptors.request.use((config) => {
    const token = localStorage.getItem("token");
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

api.interceptors.response.use(
    (response) => response,
    (error) => {
        const status = error.response?.status;
        const requestUrl = error.config?.url || "";
        const isLoginRequest = requestUrl.includes("/login");
        const isMeRequest = requestUrl.includes("/me");

        if (status === 401 && !isLoginRequest && !isMeRequest) {
            localStorage.removeItem("token");
            if (typeof unauthorizedHandler === "function") {
                unauthorizedHandler();
            }
        }
        return Promise.reject(error);
    }
);

export default api;
