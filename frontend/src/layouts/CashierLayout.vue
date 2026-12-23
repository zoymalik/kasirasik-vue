<template>
    <div class="min-h-screen bg-slate-50">
        <header class="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
            <div class="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
                <div class="flex items-center gap-6">
                    <RouterLink to="/cashier/dashboard" class="flex items-center gap-2.5">
                        <div class="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-white">
                            <ShoppingCart :size="18" />
                        </div>
                        <div>
                            <p class="text-sm font-bold text-slate-900">KasirAsik</p>
                            <p class="text-[11px] font-medium text-slate-400">Cashier Workspace</p>
                        </div>
                    </RouterLink>

                    <nav class="hidden items-center gap-1 sm:flex">
                        <RouterLink
                            to="/cashier/dashboard"
                            class="rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
                            active-class="bg-blue-50 text-blue-700"
                        >
                            Dashboard
                        </RouterLink>
                        <RouterLink
                            to="/cashier/products"
                            class="rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
                            active-class="bg-blue-50 text-blue-700"
                        >
                            Produk
                        </RouterLink>
                        <RouterLink
                            to="/cashier/history"
                            class="rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
                            active-class="bg-blue-50 text-blue-700"
                        >
                            Riwayat
                        </RouterLink>
                    </nav>
                </div>

                <div class="flex items-center gap-3">
                    <div class="flex items-center gap-2.5">
                        <div class="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-100 text-xs font-bold text-blue-700">
                            {{ initials }}
                        </div>
                        <div class="hidden text-left sm:block">
                            <p class="max-w-36 truncate text-sm font-semibold text-slate-800">
                                {{ displayName }}
                            </p>
                            <p class="text-xs capitalize text-slate-400">
                                {{ authStore.user?.role || "cashier" }}
                            </p>
                        </div>
                    </div>

                    <button
                        type="button"
                        class="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
                        @click="handleLogout"
                    >
                        <LogOut :size="15" />
                        <span>Logout</span>
                    </button>
                </div>
            </div>
        </header>

        <main class="mx-auto w-full max-w-7xl p-4 sm:p-6">
            <RouterView />
        </main>
    </div>
</template>

<script setup>
import { computed } from "vue";
import { useRouter } from "vue-router";
import { LogOut, ShoppingCart } from "@lucide/vue";
import { useAuthStore } from "../stores/auth.store.js";

const authStore = useAuthStore();
const router = useRouter();

const displayName = computed(() => {
    return authStore.user?.name || authStore.user?.email || "Kasir";
});

const initials = computed(() => {
    return displayName.value
        .split(/\s+/)
        .slice(0, 2)
        .map((part) => part.charAt(0).toUpperCase())
        .join("");
});

async function handleLogout() {
    await authStore.logout();
    router.replace("/login");
}
</script>
