import { ref, computed, nextTick } from 'vue'
import { defineStore } from 'pinia'
import { getInfo } from '@/api/sync.js';
import { TokenPrefixStr, WhiteList } from '@/utils/enum.js';
import router, { getRoute } from "@/router/index.js";
import { getMenus, getMenuTree } from '@/api/system/menu.js';
import { getCompanyInfo } from '@/api/common.js';
import { refreshToken } from '@/api/login.js';
import { getBrand } from '@/api/brand.js';
import { costOnlyMenuTree } from '@/router/company.js';

// 根据当前页面协议自动升级 HTTP → HTTPS（修复 Mixed Content 警告）
export function ensureHttps(url) {
  if (!url) return url
  if (location.protocol === 'https:' && /^http:\/\//i.test(url)) {
    try {
      const u = new URL(url)
      u.protocol = 'https:'
      return u.href
    } catch { /* URL 解析失败则用正则兜底 */ }
    return url.replace(/^http:\/\//i, 'https://')
  }
  return url
}

// 批量升级品牌数据中的所有图片 URL
function normalizeBrandUrls(brand) {
  if (!brand) return brand
  const urlFields = ['faviconUrl', 'loginLogoUrl', 'bannerUrl', 'headerLogoUrl']
  urlFields.forEach(key => {
    if (brand[key]) brand[key] = ensureHttps(brand[key])
  })
  return brand
}

export const useAppStore = defineStore('appStore', () => {
  const token = ref("");
  const userInfo = ref(null);
  const permissions = ref([]);
  const roles = ref([]);
  const accountStatus = ref("");
  const accountRouters = ref([]);
  const companyInfo = ref();
  const brand = ref({
    isDefault: true,
    brandCode: '',
    faviconUrl: '',
    loginLogoUrl: '',
    bannerUrl: '',
    headerLogoUrl: '',
    browserTitle: '',
    loginBrandName: '',
    heroTitle: '',
    heroHighlight: '',
    heroSubtitle: '',
    headerTitle: '',
    isEnabled: false,
    companyName: ''
  });
  function reset() {
    token.value = "";
    userInfo.value = null;
    permissions.value = [];
    companyInfo.value = null;
    roles.value = [];
    accountStatus.value = "";
    accountRouters.value = [];
    brand.value = {
      isDefault: true,
      brandCode: '',
      faviconUrl: '',
      loginLogoUrl: '',
      bannerUrl: '',
      headerLogoUrl: '',
      browserTitle: '',
      loginBrandName: '',
      heroTitle: '',
      heroHighlight: '',
      heroSubtitle: '',
      headerTitle: '',
      isEnabled: false,
      companyName: ''
    };
  }
  /* 企业用户是否审核通过 */
  /* 登录的token */
  const requestToken = computed(() => token.value ? `${TokenPrefixStr} ${token.value}` : null)
  /* 是否登录 */
  const isLogin = computed(() => Boolean(token.value))
  const isCompany = computed(e => userInfo.value?.companyId !== "0");
  const isPlatform = computed(e => userInfo.value?.companyId === "0");
  /** 平台用户1 企业用户2 */
  const sourceType = computed(e => isPlatform.value ? 1 : 2);
  const superAdminRole = computed(() => isPlatform.value && userInfo.value.accountLevel === 1)
  /** 企业ID 平台0 企业正常返回deptId */
  const companyId = computed(e => {
    if (isPlatform.value) return "0";
    if (userInfo.value && userInfo.value?.companyId) return userInfo.value?.companyId.toString();
    return undefined
  });
  return {
    token,
    userInfo,
    requestToken,
    roles,
    permissions,
    accountStatus,
    accountRouters,
    companyInfo,
    isLogin,
    reset,
    sourceType,
    companyId,
    isCompany,
    isPlatform,
    superAdminRole,
    brand,
  }
}, {
  persist: true
});


/** 同步本地缓存 */
export async function syncLocalCatch(isLogin = false) {
  console.log("触发同步缓存")
  const appStore = useAppStore();
  // 兼容 nginx 二级目录等单独部署：pathname 可能带前缀（如 /subdir/login），改用 endsWith 匹配
  const isWhiteListPath = WhiteList.some(p => location.pathname.endsWith(p));
  console.log(appStore, !appStore.isLogin && !isLogin, isWhiteListPath, location.pathname)
  try {
    if (!isLogin) {
      if (isWhiteListPath) return;
      if (!appStore.isLogin) throw new Error("登录信息失效")
    }
    const userInfo = await getInfo();
    console.log(userInfo, '用户信息')
    if (!userInfo || userInfo.code !== 0) throw new Error("获取用户信息失败")
    appStore.userInfo = userInfo.data;
    await nextTick();
    // appStore.permissions = userInfo.permissions;
    // appStore.roles = userInfo.roles;
    if (appStore.companyId && appStore.isCompany) {
      const accountcompany = await getCompanyInfo(appStore.companyId);
      if (!accountcompany) throw new Error("获取企业审核状态失败");
      if (appStore.companyInfo && appStore.companyInfo.status !== 2 && accountcompany.data.status === 2) {
        console.log("存在旧的企业信息，且状态由非通过变为通过，刷新token")
        const result = await refreshToken(appStore.token);
        appStore.token = result.data.token;
      }
      appStore.companyInfo = accountcompany.data;

      // 获取品牌配置
      try {
        const brandRes = await getBrand()
        if (brandRes && brandRes.code === 0 && brandRes.data) {
          appStore.brand = normalizeBrandUrls(brandRes.data)
        }
      } catch {
        // 品牌获取失败不阻塞后续流程，使用默认品牌
      }
    }
    const accountRouters = await (appStore.superAdminRole ? getMenus() : getMenuTree());

    if (!accountRouters) throw new Error("获取用户菜单失败")
    appStore.accountRouters = accountRouters.data;

    // 当企业服务状态为停用时，直接使用静态费用中心菜单，忽视接口返回
    if (appStore.companyInfo?.serviceStatus === 2) {
      appStore.accountRouters = costOnlyMenuTree
    }

    console.log("添加路由完毕")
  } catch (error) {
    console.error(error)

    const brandCode = appStore.brand?.brandCode
    const isBrandEnabled = appStore.brand?.isEnabled

    appStore.reset();

    const loginPath = { path: '/login' }
    if (brandCode && isBrandEnabled) {
      loginPath.query = { brand: brandCode }
    }
    const routeLocation = router.resolve(loginPath);
    location.href = routeLocation.href;
    console.log(error, '同步缓存失败')
  } finally {
    if (Array.isArray(appStore.accountRouters) && appStore.accountRouters.length > 0) {
      createAccountRouter()
    }
  }
}
const ZeroPage = () => import('@/views/ZeroPage.vue');

/** 筛选构建路由树 */
export function createAccountRouter() {
  console.log("注册路由Tree")
  const appStore = useAppStore();
  const accountRouters = appStore.accountRouters;
  const stack = JSON.parse(JSON.stringify(accountRouters));
  if (stack.length <= 0 || !appStore.isLogin) return []
  const result = [];
  while (stack.length) {
    const current = stack.pop();
    if (current.component !== "Layout") {
      result.push(current);
    }
    if (current.children && current.children.length > 0) {
      stack.push(...current.children);
    }
  }
  console.log(result, '路由扁平化结果')
  // console.log(pageModules)
  // const keys = Object.keys(pageModules);
  const permss = result.map(e => e.perms).filter(e => e);
  appStore.permissions = permss;
  for (let i = 0; i < result.length; i++) {
    const e = result[i];

    if (e.menuType === 1) continue;
    const route = getRoute(e.perms);
    if (route) {
      router.addRoute("App", {
        ...route,
      })
    } else if (e.menuType === 2) {
      // 叶子菜单未匹配到本地路由（meta.key !== perms）：路由不会注册，
      // 点击该菜单会落到 catch-all 进入 404，此处留存日志便于定位配置不一致
      console.warn("[router] 菜单未匹配到本地路由，点击将进入 404", {
        perms: e.perms,
        menuName: e.menuName,
        path: e.path,
      })
    }
  }
  return result;
}