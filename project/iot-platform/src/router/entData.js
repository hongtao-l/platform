// 数据 → 经营看板 相关路由（企业端）
// 菜单下发后 createAccountRouter 以 meta.key === menu.perms 匹配并 addRoute
export const entDataRouters = [
  {
    path: '/ent-data/fourg-revenue',
    name: 'FourGRevenue',
    component: () => import('@/views/entData/fourgRevenue/index.vue'),
    meta: {
      key: 'data:fourgRevenue',
      title: '4G流量收益'
    }
  },
  {
    path: "/ent-data/order-dashboard",
    component: () => import("@/views/entData/orderDashboard/index.vue"),
    meta: {
      title: "App云存收益",
      key: "entData:orderDashboard"
    }
  },
  {
    path: '/ent-data/device-brand',
    name: 'DeviceBrand',
    component: () => import('@/views/entData/deviceBrand/index.vue'),
    meta: {
      key: 'data:operationBoard:deviceBrand',
      title: '设备品牌统计'
    }
  },
  {
    path: '/ent-data/device-dashboard',
    name: 'DeviceDashboard',
    component: () => import('@/views/entData/deviceProfit/index.vue'),
    meta: {
      key: 'data:operationBoard:deviceProfit',
      title: '设备盈亏分析'
    }
  }
]
