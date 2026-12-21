export const dashboardRouters = [
  {
    name: "/dashboard",
    path: "/dashboard",
    component: () => import("@/views/dashboard/index.vue"),
    meta: {
      title: "首页看板",
      key: "dashboard"
    }
  }
]
