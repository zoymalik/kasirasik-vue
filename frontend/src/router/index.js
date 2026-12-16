import {
    createRouter,
    createWebHistory
} from 'vue-router'

import { useAuthStore } from '../stores/auth.store.js'
import { pinia } from '../stores/pinia.js';
import { createAuthGuard } from './guards.js';
import { setUnauthorizedHandler } from '../services/api.js';




const routes = [
    {
        path:"/",
        component:() => import("../layouts/PublicLayout.vue"),
        children:[
            {
                path:"",
                name: "landing",
                component: ()=> import("../views/public/LandingPage.vue")
            },
            {
                path:"login",
                name:"login",
                component: ()=> import("../views/auth/LoginView.vue"),
                meta:{
                    guestOnly:true
                }
            }
        ]
    },
    {
        path:"/admin",
        component: ()=> import("../layouts/AdminLayout.vue"),
        meta:{
            requiresAuth: true,
            roles: ["admin"]
        },
        children:[
            {
                path:"dashboard",
                name:"admin-dashboard",
                component: ()=> import("../views/admin/DashboardView.vue")
            },
            {
                path:"products",
                name:"admin-products",
                component:()=> import("../views/admin/ProductsView.vue")
            },
            {
                path:"categories",
                name:"admin-categories",
                component: ()=> import("../views/admin/CategoriesView.vue")
            },
            {
                path:"users",
                name:"admin-users",
                component: ()=> import("../views/admin/UsersView.vue")
            },
            {
                path:"history-transaction",
                name:"admin-history",
                component: ()=> import("../views/admin/TransactionReportView.vue")
            }
        ]

    },
    {
        path:"/cashier",
        component: ()=> import("../layouts/CashierLayout.vue"),
        meta:{
            requiresAuth:true,
            roles: ["cashier"]
        },
        children:[
            {
                path:"dashboard",
                name:"cashier-dashboard",
                component: ()=>import("../views/cashier/DashboardView.vue")
            },
            {
                path:"products",
                name:"cashier-products",
                component: ()=>import("../views/cashier/ProductsView.vue")
            },
            {
                path:"history",
                name:"cashier-history",
                component: ()=>import("../views/cashier/HistoryView.vue")
            },
            {
            path: "about",
            name: "cashier-about",
            component: () => import("../views/cashier/AboutView.vue")
            },
        ]
    },
    {
        path:"/403",
        name:"forbidden",
        component:()=>import("../views/errors/ForbiddenView.vue")
    },
    {
        path:"/service-unavailable",
        name:"service-unavailable",
        component:()=>import("../views/errors/ServiceUnavailableView.vue")
    },
    {
        path:"/:pathMatch(.*)*",
        name:"not-found",
        component:()=>import("../views/errors/NotFoundView.vue")
    },
];

const router = createRouter({
    history:createWebHistory(),
    routes,
    scrollBehavior () {
        return {
            top: 0
        }
    }
});

const authStore = useAuthStore(pinia);

setUnauthorizedHandler(() => {
    authStore.clearSession();
    if (router.currentRoute.value.meta?.requiresAuth) {
        router.replace({
            name: "login",
            query: { redirect: router.currentRoute.value.fullPath }
        });
    }
});

router.beforeEach(
    createAuthGuard(authStore)
);

export default router