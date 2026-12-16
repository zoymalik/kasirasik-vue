import { defineStore } from "pinia";
import { ref, computed } from "vue";
import { authService } from "../services/auth.services.js";

const VALID_ROLES = ["admin", "cashier"];

export const useAuthStore = defineStore("auth", () => {
  const user = ref(null);
  const token = ref(localStorage.getItem("token"));

  const loading = ref(false);
  const initialized = ref(false);
  let initPromise = null;

  const isAuthenticated = computed(() => Boolean(user.value && token.value));

  const role = computed(() => user.value?.role ?? null);
  const isAdmin = computed(() => role.value === "admin");
  const isCashier = computed(() => role.value === "cashier");

  function clearSession() {
    localStorage.removeItem("token");

    token.value = null;
    user.value = null;
    initialized.value = true;
  }

  async function login(credentials) {
    loading.value = true;

    try {
      const response = await authService.login(credentials);
      const userData = response?.data || response?.user;

      if (!response?.token || !userData) {
        throw new Error("Respons autentikasi tidak valid.");
      }

      if (!VALID_ROLES.includes(userData.role)) {
        throw new Error("Role pengguna tidak dikenali.");
      }

      localStorage.setItem("token", response.token);

      token.value = response.token;
      user.value = userData;
      initialized.value = true;

      return userData;
    } finally {
      loading.value = false;
    }
  }

  async function logout() {
    try {
      if (token.value) {
        await authService.logout();
      }
    } catch {
      // Tetap bersihkan sesi lokal meskipun token sudah kedaluwarsa di server.
    } finally {
      clearSession();
    }
  }

  async function initializeAuth() {
    if (initialized.value) return;
    if (initPromise) return initPromise;

    if (!token.value) {
      user.value = null;
      initialized.value = true;
      return;
    }

    loading.value = true;

    initPromise = (async () => {
      try {
        const response = await authService.getCurrentUser();
        const currentUser = response?.data || response?.user || response;

        if (!currentUser || !VALID_ROLES.includes(currentUser.role)) {
          clearSession();
          return;
        }

        user.value = currentUser;
        initialized.value = true;
      } catch (error) {
        const status = error.response?.status;
        if (status === 401 || status === 403) {
          clearSession();
        } else {
          initialized.value = false;
          throw error;
        }
      } finally {
        loading.value = false;
        initPromise = null;
      }
    })();

    return initPromise;
  }

  return {
    user,
    token,
    loading,
    initialized,
    role,
    isAuthenticated,
    isAdmin,
    isCashier,
    login,
    logout,
    initializeAuth,
    clearSession,
  };
});
