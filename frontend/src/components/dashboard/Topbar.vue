<template>
    <header class="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur-xl">
        <div class="flex h-20 items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
            <div class="flex min-w-0 items-center gap-3">
                <button class="rounded-xl border border-slate-200 p-2.5 text-slate-600 hover:bg-slate-50 lg:hidden"
                    aria-label="Buka menu" @click="$emit('toggle-sidebar')">
                    <Menu :size="20" />
                </button>

                <div class="min-w-0">
                    <p class="text-xs font-medium text-slate-400">Workspace / Admin</p>
                    <h1 class="truncate text-sm font-bold text-slate-800 sm:text-base">
                        KasirAsik Dashboard
                    </h1>
                </div>
            </div>

            <div class="flex items-center gap-2 sm:gap-4">
                <div class="relative hidden md:block">
                    <Search :size="17" class="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input type="search" placeholder="Cari sesuatu..."
                        class="w-52 rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm outline-none transition focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-500/10 lg:w-64" />
                </div>

                <button
                    class="relative rounded-xl border border-slate-200 p-2.5 text-slate-500 transition hover:bg-slate-50"
                    aria-label="Notifikasi">
                    <Bell :size="19" />
                    <span class="absolute right-2 top-2 h-2 w-2 rounded-full border-2 border-white bg-red-500" />
                </button>

                <div class="hidden h-8 w-px bg-slate-200 sm:block" />

                <div class="flex items-center gap-2 sm:gap-3">
                    <div
                        class="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-100 text-sm font-bold text-blue-700">
                        {{ initials }}
                    </div>

                    <div class="hidden min-w-0 sm:block">
                        <p class="max-w-32 truncate text-sm font-semibold text-slate-800">
                            {{ displayName }}
                        </p>
                        <p class="text-xs text-slate-400">Administrator</p>
                    </div>

                    <button class="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                        title="Logout" aria-label="Logout" @click="handleLogout">
                        <LogOut :size="18" />
                    </button>
                </div>
            </div>
        </div>
    </header>
</template>

<script setup>
import { useAuthStore } from '../../stores/auth.store';
import { computed } from 'vue';
import { useRouter } from 'vue-router';
import {
  Menu,
  Search,
  Bell,
  LogOut,
} from "@lucide/vue";

defineEmits(["toggle-sidebar"])

const authStore = useAuthStore();
const router = useRouter();

const displayName = computed(() => {
    return authStore.user?.name || authStore.user?.email || "Administrator";
});

const initials = computed(()=>{
    return displayName.value
        .split(/\s+/)
        .slice(0,2)
        .map((part)=> part.charAt(0).toUpperCase())
        .join("")
})

async function handleLogout() {
    await authStore.logout();
    router.replace("/login")
}

</script>

<style scoped>

</style>