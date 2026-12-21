import { useAppStore } from '@/stores/app.js'
import { createRouter, createWebHistory } from 'vue-router'
import NProgress from 'nprogress'
import 'nprogress/nprogress.css'
import { manageRouters } from './manage.js'
import { userRouters } from './company.js'
import { publicRouters } from './publiceMenu.js'
import { thingModelV4Routers } from './thingModelV4.js'
import { dashboardRouters } from './dashboard.js'
import { entDataRouters } from './entData.js'
import { adRouters } from './modules/ad.js'
import { localRouters } from './modules/local.js'
import { verificationRouters } from './modules/verification.js'
import { checkVersionNow } from '@/composables/useVersionCheck.js'

// 配置NProgress
NProgress.configure({
  showSpinner: false, // 是否显示加载ico
  easing: 'ease', // 动画方式
  speed: 500, // 递增进度条的速度
  minimum: 0.3, // 初始化时的最小百分比
  trickleSpeed: 200, // 自动递增间隔
})
export function dynamicUpdateTitle(to, from, next) {
  // 移除前缀（如果存在新增或修改）
  let title = to.meta.title;
  if (title.startsWith('修改')) {
    title = title.substring(2);
  } else if (title.startsWith('新增')) {
    title = title.substring(2);
  } else if (title.startsWith('创建')) {
    title = title.substring(2);
  }

  // 根据是否有id决定添加的前缀
  if (to.query.id) {
    to.meta.title = '修改' + title;
  } else {
    to.meta.title = '新增' + title;
  }
  next();
}

const routerList = [
  ...manageRouters,
  ...publicRouters,
  ...thingModelV4Routers,
  ...userRouters,
  ...dashboardRouters,
  ...entDataRouters,
  ...adRouters,
  ...entDataRouters,
  ...localRouters,
  ...verificationRouters,
]
export function getRoute(permsKey) {
  // console.log(routerList)
  return routerList.find(e => e.meta && e.meta.key === permsKey);
}
const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/login',
      name: 'login',

      component: () => import('@/views/login/index.vue'),
      meta: { guestOnly: true }
    },
    {
      path: "/",
      name: "App",
      component: () => import('@/layouts/index.vue'),
      meta: { title: "首页" },
      redirect: to => {
        // 平台管理员 → 旧首页
        const appStore = useAppStore()
        if (appStore.isPlatform) {
          return '/index'
        }
        // 企业用户：仅认证通过(status=2)才能进看板，其余跳转 index 页展示认证引导
        // companyInfo.status: 0=未认证 1=审核中 2=已认证 3=已驳回
        if (appStore.companyInfo?.status === 2) {
          return '/dashboard'
        }
        return '/index'
      },
      children: [
        ...dashboardRouters,
        {
          path: "index",
          component: () => import("@/views/index/index.vue")
        },
        {
          name: "/user/info",
          path: "/user/info",

          component: () => import("@/views/company/user/info.vue"),
          meta: {
            title: "个人信息",
            key: "userInfo"
          }
        },
        // 公用路由
        {
          name: "/authentication",
          path: "/authentication",

          component: () => import("@/views/authentication/index.vue"),
          meta: {
            title: "企业认证",
            key: "authentication"
          }
        },
        {
          path: "/thing-model/category/:id/capabilities",
          component: () => import("@/views/thingModel/category/capabilityDetail.vue"),
          meta: { key: "iot:category:capabilityDetail" }
        },
        {
          path: "/agent/config/:id",
          component: () => import("@/views/agent/config/index.vue"),
          meta: { key: "agent:config", title: "Agent配置" }
        },

        ...publicRouters,
        ...thingModelV4Routers,
        {
          path: ':pathMatch(.*)*',
          component: () => import('@/views/404.vue'),
        },
      ]
    },
    {
      // 支付宝支付完成后的同步回跳页：仅关闭支付小窗口，避免落到 404
      path: '/cost/fundmanage/recharge',
      name: 'rechargeReturn',
      component: () => import('@/views/cost/fundmanage/recharge/index.vue'),
      meta: { title: '支付结果' }
    },
    {
      path: '/:pathMatch(.*)*',
      component: () => import('@/layouts/index.vue'),
    }
  ],
})

router.beforeEach((to, from, next) => {
  // 版本检查（部署后旧页面切路由即触发静默刷新，不等导航成功——懒加载旧 chunk 会 404 导致
  // 导航失败且 afterEach 不执行，故必须放在导航开始前；内部带 30s 节流）
  // 传入 to.fullPath：刷新时直接定位到本次导航的目标路由，避免地址栏还是旧路由（甚至 /）
  // 导致刷新后落到 /index 而非目标页
  checkVersionNow(to.fullPath)

  // 开启进度条
  NProgress.start()

  const authStore = useAppStore()

  // 检查是否只允许未登录用户访问
  if (to.meta.guestOnly && authStore.isLogin) {
    NProgress.done()
    return next('/') // 已登录用户访问登录页则跳转到首页
  }

  // 路由未匹配（落到 catch-all 兜底路由）时将进入 404，留存日志便于排查：
  // 常见原因是后端菜单 perms 与本地路由 meta.key 不一致导致动态路由未注册
  if (to.matched.some(r => String(r.path).includes(':pathMatch'))) {
    console.warn('[router] 路由未匹配，即将进入 404', {
      fullPath: to.fullPath,
      from: from.fullPath,
      menuPerms: authStore.permissions,
    })
  }

  // createAccountRouter()
  next()
})

// 路由加载完成后关闭进度条
router.afterEach(() => {
  NProgress.done()
})

export default router
