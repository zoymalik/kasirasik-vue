import api from "./api";

export const authService = {
    async login(credentials) {
        const response = await api.post("/login", credentials);
        return response.data;
    },

    async logout() {
        const response = await api.delete("/logout");
        return response.data;
    },

    async getCurrentUser() {
        const response = await api.get("/me");
        return response.data;
    }
};
