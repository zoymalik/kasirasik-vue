<template>
    <div class="space-y-6">
        <div class="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div class="flex flex-wrap items-center justify-between gap-4">
                <div>
                    <p class="text-xs font-semibold uppercase tracking-wider text-blue-600">
                        Sesi Kasir Aktif
                    </p>
                    <h1 class="mt-1 text-2xl font-bold text-slate-900">
                        Halo, {{ authStore.user?.name || "Kasir" }}
                    </h1>
                    <p class="mt-1 text-sm text-slate-500">
                        Anda masuk sebagai <span class="font-medium text-slate-700">{{ authStore.user?.email }}</span>
                        ({{ authStore.user?.role }}).
                    </p>
                </div>

                <span class="inline-flex items-center rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                    Autentikasi Berhasil
                </span>
            </div>
        </div>

        <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <RouterLink
                to="/cashier/products"
                class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-blue-300 hover:shadow"
            >
                <h2 class="text-base font-semibold text-slate-900">Daftar Produk</h2>
                <p class="mt-1 text-sm text-slate-500">
                    Lihat daftar produk yang tersedia untuk transaksi kasir.
                </p>
            </RouterLink>

            <RouterLink
                to="/cashier/history"
                class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-blue-300 hover:shadow"
            >
                <h2 class="text-base font-semibold text-slate-900">Riwayat Transaksi</h2>
                <p class="mt-1 text-sm text-slate-500">
                    Pantau transaksi yang telah diproses pada akun kasir Anda.
                </p>
            </RouterLink>
        </div>
    </div>
</template>

<script setup>
import { useAuthStore } from "../../stores/auth.store.js";

const authStore = useAuthStore();
</script>
