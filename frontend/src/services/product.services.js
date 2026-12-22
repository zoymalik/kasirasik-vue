import api from "./api";

export const productService = {
  async getProducts(params = {}) {
    const response = await api.get("/products", { params });
    return response.data;
  },

  async getProduct(id) {
    const response = await api.get(`/products/${id}/`);
    return response.data;
  },

  async createProduct(payload) {
    const response = await api.post("/products", payload);
    return response.data;
  },

  // Adjust / Restock Product (Admin Only)
  async updateProduct(id, payload) {
    const response = await api.put(`/products/${id}/adjust-stock`, payload);
    return response.data;
  },

  async deleteProduct(id) {
    const response = await api.delete(`/products/${id}/`);
    return response.data;
  }
};
