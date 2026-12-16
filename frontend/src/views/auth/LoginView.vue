<template>
        <div class="flex min-h-screen items-center justify-center bg-slate-50 px-4">
            <div class="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">

                <div class="mb-8 text-center">
                    <h1 class="text-3xl font-bold text-slate-900">
                        KasirAsik
                    </h1>

                    <p class="mt-2 text-sm text-slate-500">
                        Masuk untuk melanjutkan ke dashboard.
                    </p>
                </div>

                <form @submit.prevent="handleLogin" class="space-y-5">

                    <div>
                        <label class="mb-2 block text-sm font-medium text-slate-700">
                            Email
                        </label>

                        <input v-model.trim="email" type="email" autocomplete="email"
                            placeholder="Masukkan Email"
                            class="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100" />
                    </div>

                    <div>
                        <label class="mb-2 block text-sm font-medium text-slate-700">
                            Password
                        </label>

                        <input v-model="password" type="password" autocomplete="current-password"
                            placeholder="Masukkan password"
                            class="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100" />
                    </div>

                    <div v-if="errorMessage" role="alert" class="rounded-lg bg-red-50 p-3 text-sm text-red-600">
                        {{ errorMessage }}
                    </div>

                    <button type="submit" :disabled="authStore.loading"
                        class="w-full rounded-lg bg-blue-600 py-3 font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60">
                        {{ authStore.loading ? "Memproses..." : "Sign In" }}
                    </button>

                </form>
            </div>
        </div>
</template>

<script setup>
import { useRoute, useRouter } from 'vue-router';
import { useAuthStore } from '../../stores/auth.store';
import { ref } from 'vue';

const router = useRouter();
const route = useRoute();
const authStore = useAuthStore();

const email = ref("")
const password = ref("")
const errorMessage = ref("")

function getSafeRedirect(redirectParam, role) {
    if (typeof redirectParam !== "string" || !redirectParam.startsWith("/") || redirectParam.startsWith("//")) {
        return null;
    }
    if (role === "admin" && redirectParam.startsWith("/admin")) {
        return redirectParam;
    }
    if (role === "cashier" && redirectParam.startsWith("/cashier")) {
        return redirectParam;
    }
    return null;
}

async function handleLogin() {
    errorMessage.value = "";
    if (!email.value || !password.value) {
        errorMessage.value = "Email dan password wajib diisi"
        return;
    }

    try {
        const user = await authStore.login({
            email: email.value,
            password: password.value
        });

        const safeRedirect = getSafeRedirect(route.query.redirect, user.role);

        if (user.role === "admin") {
            await router.replace(safeRedirect || { name: "admin-dashboard" });
        } else if (user.role === "cashier") {
            await router.replace(safeRedirect || { name: "cashier-dashboard" });
        } else {
            authStore.clearSession();
            errorMessage.value = "Role pengguna tidak dikenali";
        }

    } catch (error) {
        errorMessage.value =
            error.response?.data?.message ||
            error.response?.data?.error ||
            error.response?.data?.detail ||
            error.message ||
            "Login gagal. Periksa email dan password";
    }
}


</script>

<style scoped>

</style>