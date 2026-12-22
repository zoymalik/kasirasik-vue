import api from "./api"


export const categoryServices = {
    async getCategory(){
        const response = await api.get("/category")
        return response.data;
    },
    async createCategory(payload){
        const response = await api.post('/category', payload)
        return response.data
    },
    async deleteCategory(id){
        const response = await api.delete(`/category/${id}`)
        return response.data
    }
}