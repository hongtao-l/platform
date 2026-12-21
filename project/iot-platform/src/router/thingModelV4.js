export const thingModelV4Routers = [
  {
    path: '/thing-model-v4/capability',
    component: () => import('@/views/thingModelV4/capability/index.vue'),
    meta: { key: 'iotV4:capability', title: '能力库（新）' }
  },
  {
    path: '/thing-model-v4/category',
    component: () => import('@/views/thingModelV4/category/index.vue'),
    meta: { key: 'iotV4:category', title: '物模型类目（新）' }
  },
  {
    path: '/thing-model-v4/category/:id/capabilities',
    redirect: to => ({
      path: `/thing-model-v4/category/${to.params.id}`,
      query: { tab: 'capability' }
    }),
    meta: { key: 'iotV4:category:capabilityDetail', title: '类目能力详情（新）', hidden: true }
  },
  {
    path: '/thing-model-v4/category/:id',
    component: () => import('@/views/thingModelV4/category/detail.vue'),
    meta: { key: 'iotV4:category:detail', title: '类目配置详情（新）', hidden: true }
  },
  {
    path: '/product-v4/develop/list',
    component: () => import('@/views/productManage/product/index.vue'),
    props: { fixedModelVersion: 2 },
    meta: { key: 'productV4:develop', title: '整机产品（新）' }
  },
  {
    path: '/product-v4/develop',
    component: () => import('@/views/productManageV4/develop/index.vue'),
    meta: { key: 'productV4:develop:config', title: '整机产品配置（新）', hidden: true }
  },
  {
    path: '/product-v4/audit/list',
    component: () => import('@/views/productManage/product/audit/index.vue'),
    props: { fixedModelVersion: 2 },
    meta: { key: 'productV4:audit', title: '产品审核（新）' }
  },
  {
    path: '/product-v4/audit/detail',
    component: () => import('@/views/productManageV4/audit/detail/index.vue'),
    meta: { key: 'productV4:audit:detail', title: '管理产品（新）', hidden: true }
  }
]
