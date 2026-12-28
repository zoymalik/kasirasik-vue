<template>
    <div>
        <!-- Header -->
        <div class="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
                <div class="mb-2 flex items-center gap-2 text-xs font-medium text-slate-400">
                    <span>Workspace</span>
                    <span>/</span>
                    <span>Management</span>
                    <span>/</span>
                    <span class="text-blue-600">Produk</span>
                </div>

                <h1 class="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                    Manajemen Produk
                </h1>

                <p class="mt-2 text-sm text-slate-500">
                    Kelola daftar produk, harga, stok, dan kategori toko.
                </p>
            </div>

            <BaseButton @click="openCreateModal">
                <Plus :size="17" />
                Tambah Produk
            </BaseButton>
        </div>

        <!-- Error notification -->
        <div v-if="pageError" class="mb-5 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4">
            <AlertCircle :size="19" class="mt-0.5 shrink-0 text-red-600" />
            <div class="flex-1">
                <p class="text-sm font-semibold text-red-800">Terjadi kesalahan</p>
                <p class="mt-1 text-sm text-red-700">{{ pageError }}</p>
            </div>
            <button class="text-red-500 hover:text-red-700" aria-label="Tutup pesan" @click="pageError = ''">
                <X :size="18" />
            </button>
        </div>

        <!-- Statistics -->
        <section class="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div class="surface-card flex items-center gap-4 p-5">
                <div class="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                    <Package :size="23" />
                </div>
                <div>
                    <p class="text-sm text-slate-500">Total produk</p>
                    <h2 class="mt-1 text-2xl font-bold text-slate-900">
                        {{ productCount }}
                    </h2>
                </div>
            </div>

            <div class="surface-card flex items-center gap-4 p-5">
                <div class="flex h-12 w-12 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
                    <Tags :size="23" />
                </div>
                <div>
                    <p class="text-sm text-slate-500">Total kategori</p>
                    <h2 class="mt-1 text-2xl font-bold text-slate-900">
                        {{ categories.length }}
                    </h2>
                </div>
            </div>
        </section>

        <!-- Product list -->
        <section class="surface-card overflow-hidden">
            <div class="border-b border-slate-100 p-5 sm:p-6">
                <div class="mb-5">
                    <h2 class="text-base font-bold text-slate-900">Daftar Produk</h2>
                    <p class="mt-1 text-xs text-slate-400">
                        Daftar produk yang terdaftar pada sistem KasirAsik.
                    </p>
                </div>

                <form class="flex flex-col gap-3 md:flex-row" @submit.prevent="applyFilters">
                    <div class="relative flex-1">
                        <Search :size="18" class="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input v-model="searchInput" type="search" placeholder="Cari nama produk..."
                            class="form-input pl-11" />
                    </div>

                    <select v-model="selectedCategory" class="form-input md:w-56" @change="applyFilters">
                        <option value="">Semua kategori</option>
                        <option v-for="category in categories" :key="category.id" :value="category.name">
                            {{ category.name }}
                        </option>
                    </select>

                    <BaseButton type="submit" variant="secondary">
                        <Search :size="16" />
                        Cari
                    </BaseButton>
                </form>
            </div>

            <div class="p-5 sm:p-6">
                <BaseTable :columns="columns" :rows="products" :loading="loading"
                    empty-message="Produk tidak ditemukan">
                    <template #cell-name="{ row }">
                        <div class="flex items-center gap-3">
                            <div
                                class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                                <Package :size="19" />
                            </div>
                            <div>
                                <p class="font-semibold text-slate-800">{{ row.name }}</p>
                                <p class="mt-0.5 text-xs text-slate-400">ID: {{ row.id }}</p>
                            </div>
                        </div>
                    </template>

                    <template #cell-category="{ row }">
                        <span class="rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs font-medium text-slate-600">
                            {{ row.category?.name || "Tanpa kategori" }}
                        </span>
                    </template>

                    <template #cell-price="{ value }">
                        <span class="font-semibold text-slate-800">
                            {{ formatCurrency(value) }}
                        </span>
                    </template>

                    <template #cell-stock="{ value }">
                        <span class="font-medium" :class="value === 0 ? 'text-red-600' : 'text-slate-700'">
                            {{ value }}
                        </span>
                    </template>

                    <template #cell-status="{ row }">
                        <span class="rounded-full px-3 py-1.5 text-xs font-semibold" :class="row.stock > 0
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-red-50 text-red-700'">
                            {{ row.stock > 0 ? "Tersedia" : "Stok habis" }}
                        </span>
                    </template>

                    <template #cell-actions="{ row }">
                        <div class="flex items-center justify-end gap-1">
                            <button
                                class="rounded-lg p-2 text-slate-400 transition hover:bg-blue-50 hover:text-blue-600"
                                title="Edit produk" aria-label="Edit produk" @click="openEditModal(row)">
                                <Pencil :size="17" />
                            </button>

                            <button class="rounded-lg p-2 text-slate-400 transition hover:bg-red-50 hover:text-red-600"
                                title="Hapus produk" aria-label="Hapus produk" @click="openDeleteModal(row)">
                                <Trash2 :size="17" />
                            </button>
                        </div>
                    </template>
                </BaseTable>

                <!-- Pagination -->
                <div class="mt-5 flex flex-col items-center justify-between gap-3 sm:flex-row">
                    <p class="text-xs text-slate-500">
                        Menampilkan
                        <span class="font-semibold text-slate-700">{{ displayStart }}</span>
                        -
                        <span class="font-semibold text-slate-700">{{ displayEnd }}</span>
                        dari
                        <span class="font-semibold text-slate-700">{{ productCount }}</span>
                        produk
                    </p>

                    <div class="flex items-center gap-2">
                        <BaseButton variant="secondary" size="sm" :disabled="offset === 0 || loading"
                            @click="changePage(-1)">
                            <ChevronLeft :size="16" />
                            Sebelumnya
                        </BaseButton>

                        <BaseButton variant="secondary" size="sm" :disabled="!hasNext || loading"
                            @click="changePage(1)">
                            Berikutnya
                            <ChevronRight :size="16" />
                        </BaseButton>
                    </div>
                </div>
            </div>
        </section>

        <!-- Create / Edit Modal -->
        <BaseModal v-model="formModalOpen" :title="isEditing ? 'Edit Produk' : 'Tambah Produk'" :description="isEditing
            ? 'Perbarui informasi produk yang dipilih.'
            : 'Masukkan informasi produk baru ke dalam sistem.'">
            <form id="product-form" class="space-y-4" @submit.prevent="saveProduct">
                <div>
                    <label class="mb-2 block text-sm font-semibold text-slate-700">
                        Nama Produk <span class="text-red-500">*</span>
                    </label>
                    <input v-model.trim="form.name" type="text" class="form-input" placeholder="Contoh: Kopi Arabika"
                        maxlength="200" required />
                </div>

                <div>
                    <label class="mb-2 block text-sm font-semibold text-slate-700">
                        Kategori <span class="text-red-500">*</span>
                    </label>
                    <select v-model="form.id_category" class="form-input" required>
                        <option value="" disabled>Pilih kategori produk</option>
                        <option v-for="category in categories" :key="category.id" :value="String(category.id)">
                            {{ category.name }}
                        </option>
                    </select>

                    <p v-if="!categories.length" class="mt-2 text-xs text-amber-600">
                        Belum ada kategori. Tambahkan kategori terlebih dahulu.
                    </p>
                </div>

                <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                        <label class="mb-2 block text-sm font-semibold text-slate-700">
                            Harga (Rp) <span class="text-red-500">*</span>
                        </label>
                        <input v-model="form.price" type="number" class="form-input" placeholder="25000" min="0"
                            step="1" required />
                    </div>

                    <div>
                        <label class="mb-2 block text-sm font-semibold text-slate-700">
                            Stok <span class="text-red-500">*</span>
                        </label>
                        <input v-model="form.stock" type="number" class="form-input" placeholder="45" min="0" step="1"
                            required />
                    </div>
                </div>

                <div v-if="formError" class="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                    {{ formError }}
                </div>
            </form>

            <template #footer>
                <BaseButton variant="secondary" :disabled="saving" @click="formModalOpen = false">
                    Batal
                </BaseButton>

                <BaseButton type="submit" form="product-form" :loading="saving" :disabled="!categories.length">
                    <Save :size="16" />
                    {{ isEditing ? "Simpan Perubahan" : "Simpan Produk" }}
                </BaseButton>
            </template>
        </BaseModal>

        <!-- Delete confirmation -->
        <BaseModal v-model="deleteModalOpen" title="Hapus Produk" description="Tindakan ini tidak dapat dibatalkan.">
            <div class="flex items-start gap-4">
                <div class="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-red-50 text-red-600">
                    <Trash2 :size="21" />
                </div>

                <div>
                    <p class="text-sm text-slate-700">
                        Apakah Anda yakin ingin menghapus produk
                        <span class="font-bold">{{ selectedProduct?.name }}</span>?
                    </p>
                    <p class="mt-2 text-xs leading-5 text-slate-500">
                        Produk akan dihapus dari daftar produk sistem.
                    </p>
                </div>
            </div>

            <div v-if="deleteError" class="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                {{ deleteError }}
            </div>

            <template #footer>
                <BaseButton variant="secondary" :disabled="deleting" @click="deleteModalOpen = false">
                    Batal
                </BaseButton>

                <BaseButton variant="danger" :loading="deleting" @click="deleteProduct">
                    <Trash2 :size="16" />
                    Hapus Produk
                </BaseButton>
            </template>
        </BaseModal>
    </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from "vue";
import {
  Plus,
  Package,
  Tags,
  Search,
  Pencil,
  Trash2,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
  X,
  Save,
} from "@lucide/vue";

import BaseButton from "../../components/ui/BaseButton.vue";
import BaseTable from "../../components/ui/BaseTable.vue";
import BaseModal from "../../components/ui/BaseModal.vue";
import { productService } from "../../services/product.services.js";
const LIMIT = 10;

const columns = [
  { key: "name", label: "Produk" },
  { key: "category", label: "Kategori" },
  { key: "price", label: "Harga" },
  { key: "stock", label: "Stok" },
  { key: "status", label: "Status" },
  { key: "actions", label: "Aksi", align: "right" },
];

const products = ref([]);
const categories = ref([]);

const loading = ref(false);
const saving = ref(false);
const deleting = ref(false);

const pageError = ref("");
const formError = ref("");
const deleteError = ref("");

const productCount = ref(0);
const offset = ref(0);
const hasNext = ref(false);

const searchInput = ref("");
const searchQuery = ref("");
const selectedCategory = ref("");

const formModalOpen = ref(false);
const deleteModalOpen = ref(false);
const isEditing = ref(false);
const selectedProduct = ref(null);

const form = reactive({
  name: "",
  sku: "",
  price: "",
  cost_price: "",
  stock: "",
  id_category: "",
});

const displayStart = computed(() => {
  return productCount.value === 0 ? 0 : offset.value + 1;
});

const displayEnd = computed(() => {
  return Math.min(offset.value + products.value.length, productCount.value);
});

function formatCurrency(value) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);
}

function getErrorMessage(error) {
  const data = error.response?.data;

  if (!data) {
    return "Tidak dapat menghubungi server. Periksa koneksi backend.";
  }

  if (typeof data === "string") return data;

  if (data.detail) return data.detail;
  if (data.error) return data.error;

  return Object.entries(data)
    .map(([key, value]) => {
      const message = Array.isArray(value) ? value.join(", ") : String(value);
      return `${key}: ${message}`;
    })
    .join(" | ") || "Terjadi kesalahan pada server.";
}

//data yang diterima selalu berbentuk Array.
function normalizeList(data) {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.results)) return data.results;
  return [];
}

async function loadProducts() {
  loading.value = true;
  pageError.value = "";

  try {
    const response = await productService.getProducts({
      limit: LIMIT,
      offset: offset.value,
      ...(searchQuery.value ? { search: searchQuery.value } : {}),
      ...(selectedCategory.value ? { category: selectedCategory.value } : {}),
    });

    products.value = normalizeList(response.data);
    productCount.value = response.count ?? products.value.length;
    hasNext.value = Boolean(response.next);
  } catch (error) {
    pageError.value = getErrorMessage(error);
    products.value = [];
    productCount.value = 0;
    hasNext.value = false;
  } finally {
    loading.value = false;
  }
}

async function loadCategories() {
  try {
    const response = await productService.getCategories();
    categories.value = normalizeList(response);
  } catch (error) {
    pageError.value = `Gagal memuat kategori: ${getErrorMessage(error)}`;
  }
}

async function initializePage() {
  await Promise.all([
    loadCategories(),
    loadProducts(),
  ]);
}

function applyFilters() {
  searchQuery.value = searchInput.value.trim();
  offset.value = 0;
  loadProducts();
}

function changePage(direction) {
  const nextOffset = offset.value + direction * LIMIT;

  if (nextOffset < 0) return;
  if (direction > 0 && !hasNext.value) return;

  offset.value = nextOffset;
  loadProducts();
}

function resetForm() {
  form.name = "";
  form.price = "";
  form.stock = "";
  form.id_category = "";
  formError.value = "";
}

function openCreateModal() {
  resetForm();
  selectedProduct.value = null;
  isEditing.value = false;
  formModalOpen.value = true;
}

function openEditModal(product) {
  resetForm();

  selectedProduct.value = product;
  isEditing.value = true;

  form.name = product.name;
  form.price = String(product.price);
  form.stock = String(product.stock);
  form.id_category = String(product.category?.id ?? "");

  formModalOpen.value = true;
}

function validateForm() {
  if (!form.name.trim()) {
    formError.value = "Nama produk wajib diisi.";
    return false;
  }

  if (!form.id_category) {
    formError.value = "Silakan pilih kategori produk.";
    return false;
  }

  const price = Number(form.price);
  const stock = Number(form.stock);

  if (!Number.isSafeInteger(price) || price < 0) {
    formError.value = "Harga harus berupa bilangan bulat positif atau nol.";
    return false;
  }

  if (!Number.isSafeInteger(stock) || stock < 0) {
    formError.value = "Stok harus berupa bilangan bulat positif atau nol.";
    return false;
  }

  return true;
}

async function saveProduct() {
  formError.value = "";

  if (!validateForm()) return;

  const payload = {
    name: form.name.trim(),
    price: Number(form.price),
    stock: Number(form.stock),
    id_category: Number(form.id_category),
  };

  saving.value = true;

  try {
    if (isEditing.value) {
      await productService.updateProduct(selectedProduct.value.id, payload);
    } else {
      await productService.createProduct(payload);
    }

    formModalOpen.value = false;
    resetForm();

    await loadProducts();
  } catch (error) {
    formError.value = getErrorMessage(error);
  } finally {
    saving.value = false;
  }
}

function openDeleteModal(product) {
  selectedProduct.value = product;
  deleteError.value = "";
  deleteModalOpen.value = true;
}

async function deleteProduct() {
  if (!selectedProduct.value) return;

  deleting.value = true;
  deleteError.value = "";

  try {
    await productService.deleteProduct(selectedProduct.value.id);

    deleteModalOpen.value = false;
    selectedProduct.value = null;

    if (products.value.length === 1 && offset.value > 0) {
      offset.value = Math.max(0, offset.value - LIMIT);
    }

    await loadProducts();
  } catch (error) {
    deleteError.value = getErrorMessage(error);
  } finally {
    deleting.value = false;
  }
}

onMounted(initializePage);
</script>

<style scoped>

</style>