<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import loginForm from "./loginForm.vue";
import { AppstoreOutlined, CloudServerOutlined, DownloadOutlined, SettingOutlined, MoneyCollectOutlined, SendOutlined } from '@antdv-next/icons'
import { useAppStore, ensureHttps } from '@/stores/app'
import { getPublicBrand } from '@/api/brand'
import FlowFieldBackground from '@/components/FlowFieldBackground/index.vue'
import defaultLogo from '@/assets/images/logo.png'

const route = useRoute()
const appStore = useAppStore()
const defaultLogoSrc = defaultLogo

const brand = ref({
  loginLogoUrl: '',
  loginBrandName: '鹤梦云',
  bannerUrl: '',
  heroTitle: '为行业领导者打造的',
  heroHighlight: '一站式物联网生态系统',
  heroSubtitle: '赋能制造商、解决方案提供商和分销商',
  isDefault: true
})

const bannerBgStyle = computed(() => {
  if (!brand.value.bannerUrl) return {}
  return {
    backgroundImage: `url(${ensureHttps(brand.value.bannerUrl)})`,
    backgroundSize: 'cover',
    backgroundPosition: 'center',
    backgroundRepeat: 'no-repeat'
  }
})

/**
 * 是否通过品牌链接打开（URL 带 ?brand=xxx）。
 * 品牌链接场景下，登录/注册表单不再展示「鹤梦云 + 用户协议 + 隐私政策」整行。
 */
const isBrandLink = computed(() => Boolean(route.query.brand))

function onLogoError(e) {
  if (e.target.dataset.retried) return
  e.target.dataset.retried = '1'
  e.target.src = defaultLogoSrc
}

onMounted(async () => {
  // 已登录用户：优先使用 appStore 中的品牌数据
  if (appStore.isLogin && !appStore.brand.isDefault) {
    brand.value = {
      loginLogoUrl: appStore.brand.loginLogoUrl || '',
      loginBrandName: appStore.brand.loginBrandName || '鹤梦云',
      bannerUrl: appStore.brand.bannerUrl || '',
      heroTitle: appStore.brand.heroTitle || '为行业领导者打造的',
      heroHighlight: appStore.brand.heroHighlight || '一站式物联网生态系统',
      heroSubtitle: appStore.brand.heroSubtitle || '赋能制造商、解决方案提供商和分销商',
      isDefault: false
    }
    return
  }

  // 未认证用户：读取 URL 参数 ?brand=xxx
  const brandCode = route.query.brand
  if (!brandCode) return

  try {
    const res = await getPublicBrand(brandCode)
    if (res && res.code === 0 && res.data && !res.data.isDefault) {
      const d = res.data
      brand.value = {
        loginLogoUrl: d.loginLogoUrl || '',
        loginBrandName: d.loginBrandName || '鹤梦云',
        bannerUrl: d.bannerUrl || '',
        heroTitle: d.heroTitle || '为行业领导者打造的',
        heroHighlight: d.heroHighlight || '一站式物联网生态系统',
        heroSubtitle: d.heroSubtitle || '赋能制造商、解决方案提供商和分销商',
        isDefault: false
      }
      // 同步 favicon 和浏览器标题到全局 store，触发 App.vue 中的 watcher（自动升级 HTTP→HTTPS）
      appStore.brand.faviconUrl = ensureHttps(d.faviconUrl || '')
      appStore.brand.browserTitle = d.browserTitle || ''
      appStore.brand.isEnabled = true
    }
  } catch {
    // 获取失败 → 使用默认品牌（不报错，RULE-008）
  }
})
</script>

<template>

  <main class="mainPage relative">
    <!-- 品牌自定义 banner：保持原左半屏铺图 -->
    <div v-if="brand.bannerUrl" class="leftCard-background" :style="bannerBgStyle"></div>
    <!-- 未配置 banner：整屏动态流体背景 -->
    <FlowFieldBackground
      v-else
      class="page-flow"
      :colors="['#C9D7E9', '#E7EFF9', '#F7FAFE']"
      :proportion="45"
      mask="linear-gradient(#000000 0%, #000000 88%, rgba(0, 0, 0, 0.85) 100%)"
    />

    <div class="topCard absolute">
      <img :src="brand.loginLogoUrl || defaultLogoSrc" alt="logo" @error="onLogoError" />
      {{ brand.loginBrandName }}
    </div>
    <div class="leftCard">
      <div class="ecosystem-content">

        <h1 class="ecosystem-title">{{ brand.heroTitle }} </h1>
        <p class="titlexxd">{{ brand.heroHighlight }}</p>
        <p class="ecosystem-subtitle">
          {{ brand.heroSubtitle }}
        </p>

        <div class="feature-list" v-if="!brand.bannerUrl">
          <div class="feature-item">
            <div class="feature-icon">
              <AppstoreOutlined style="font-size: 22px" />
            </div>
            <div class="feature-content">
              <h3 class="feature-title">产品生命周期管理</h3>
              <p class="feature-description">从产品构思到生命周期结束进行全面管理</p>
            </div>
          </div>

          <div class="feature-item">
            <div class="feature-icon">
              <CloudServerOutlined style="font-size: 22px" />
            </div>
            <div class="feature-content">
              <h3 class="feature-title">无缝设备云集成</h3>
              <p class="feature-description">将您的设备与我们强大的云基础设施集成</p>
            </div>
          </div>

          <div class="feature-item">
            <div class="feature-icon">
              <DownloadOutlined style="font-size: 22px" />
            </div>
            <div class="feature-content">
              <h3 class="feature-title">安全的空中下载(OTA)更新</h3>
              <p class="feature-description">安全高效地为您的所有设备部署更新</p>
            </div>
          </div>

          <div class="feature-item">
            <div class="feature-icon">
              <SettingOutlined style="font-size: 22px" />
            </div>
            <div class="feature-content">
              <h3 class="feature-title">自定义APP应用管理</h3>
              <p class="feature-description">为您的生态开发和管理自定义应用程序</p>
            </div>
          </div>

          <div class="feature-item">
            <div class="feature-icon">
              <MoneyCollectOutlined style="font-size: 22px" />
            </div>
            <div class="feature-content">
              <h3 class="feature-title">分销商自动收益分成</h3>
              <p class="feature-description">与您的分销合作伙伴自动分享收益</p>
            </div>
          </div>

          <div class="feature-item">
            <div class="feature-icon">
              <SendOutlined style="font-size: 22px" />
            </div>
            <div class="feature-content">
              <h3 class="feature-title">精准APP营销运营</h3>
              <p class="feature-description">直接通过平台开展营销活动</p>
            </div>
          </div>
        </div>
      </div>
    </div>
    <div class="login-card">
      <loginForm :hide-agreement="isBrandLink" />
    </div>
  </main>
</template>

<style scoped lang="scss">
.mainPage {
  display: flex;
  justify-content: flex-end;
  align-items: center;
  height: 100vh;
  overflow: hidden;
}

.titlexxd {
  animation: 3s linear infinite b;
  background: linear-gradient(90deg, #833ab4, #fd1d1d 33.3%, #fcb045 66.6%, #833ab4);
  background-clip: text;
  -webkit-background-clip: text;
  background-size: 300% 100%;
  color: #0000;
  font-size: clamp(28px, 3.5vw, 48px);
  font-weight: 600;
  margin-bottom: clamp(12px, 1.2vw, 20px);
}

@keyframes b {
  0% {
    background-position: 0 0;
  }

  100% {
    background-position: -150% 0;
  }
}

// 整屏动态背景（未配置品牌 banner 时）
.page-flow {
  position: absolute;
  inset: 0;
  z-index: 0;
}

.leftCard-background {
  position: absolute;
  top: 0;
  left: 0;
  right: 50%;
  bottom: 0;
  background: radial-gradient(circle at center, rgb(196, 214, 234) 0%, rgb(213 229 255) 37%, rgb(255, 255, 255) 76%);
  overflow: hidden;
  z-index: 0;
  pointer-events: none;
}

.leftCard {
  position: relative;
  flex: 1;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: clamp(30px, 5vw, 80px) clamp(30px, 6vw, 100px);
  overflow-y: auto;
  z-index: 1;
}

.ecosystem-content {
  max-width: min(90%, 800px);
  width: 100%;
}

.ecosystem-title {
  font-size: clamp(28px, 3vw, 42px);
  font-weight: 700;
  color: #1a1a1a;
  margin: 0 0 0px 0;
  line-height: 1.3;
}

.ecosystem-subtitle {
  font-size: clamp(14px, 1.3vw, 18px);
  color: #666666;
  margin: 0 0 clamp(24px, 3vw, 44px) 0;
  line-height: 1.6;
}

.feature-list {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 280px), 1fr));
  gap: clamp(20px, 2vw, 32px);
}

.feature-item {
  display: flex;
  gap: clamp(12px, 1.2vw, 18px);
  align-items: flex-start;
}

.feature-icon {
  width: clamp(40px, 3.5vw, 52px);
  height: clamp(40px, 3.5vw, 52px);
  background: rgba(64, 158, 255, 0.12);
  border-radius: clamp(8px, 0.8vw, 12px);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  color: #409eff;

  :deep(.anticon) {
    font-size: clamp(18px, 1.6vw, 24px);
  }
}

.feature-content {
  flex: 1;
}

.feature-title {
  font-size: clamp(15px, 1.2vw, 18px);
  font-weight: 600;
  color: #1a1a1a;
  margin: 0 0 6px 0;
}

.feature-description {
  font-size: clamp(13px, 1vw, 15px);
  color: #777777;
  margin: 0;
  line-height: 1.6;
}

.topCard {
  display: flex;
  align-items: center;
  top: clamp(12px, 1.2vw, 20px);
  left: clamp(12px, 1.2vw, 20px);
  padding: 0 clamp(16px, 1.5vw, 24px);
  font-size: clamp(18px, 1.6vw, 24px);
  font-weight: 600;
  z-index: 10;

  img {
    margin-right: clamp(10px, 1vw, 16px);
    height: clamp(24px, 2.2vw, 36px);
    object-fit: cover;
  }
}

.login-card {
  background-color: #fff;
  margin: 0 clamp(20px, 5vw, 100px);
  width: clamp(360px, 30vw, 500px);
  min-height: 500px;
  max-height: 90vh;
  display: flex;
  align-items: center;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.08);
  border-radius: 12px;
  padding: clamp(24px, 3vw, 40px);
  overflow-y: auto;
  z-index:1;
}

// 移动端 - 小于768px
@media (max-width: 848px) {
  .mainPage {
    flex-direction: column;
    justify-content: flex-start;
  }

  .leftCard-background {
    display: none; // 移动端隐藏背景
  }

  .topCard {
    position: relative;
    top: 0;
    left: 0;
    width: 100%;
    padding: 20px;
    justify-content: center;
    background: rgba(255, 255, 255, 0.95);
  }

  .leftCard {
    display: none; // 移动端隐藏左侧内容
  }

  .login-card {
    width: 100%;
    max-width: 100%;
    margin: 0;
    border-radius: 0;
    flex: 1;
    box-shadow: none;
  }

  .feature-list {
    grid-template-columns: 1fr;
  }
}

// 平板 - 768px到1024px
@media (min-width: 768px) and (max-width: 1024px) {
  .leftCard {
    padding: 40px;
  }

  .ecosystem-content {
    max-width: 600px;
  }

  .feature-list {
    grid-template-columns: 1fr;
    gap: 20px;
  }

  .login-card {
    width: 420px;
    margin: 0 40px;
  }
}

// 桌面 - 1025px到1920px (标准桌面)
@media (min-width: 1025px) and (max-width: 1920px) {
  .ecosystem-content {
    max-width: 720px;
  }

  .feature-list {
    grid-template-columns: repeat(2, 1fr);
  }
}

// 2K分辨率 - 1921px到2560px
@media (min-width: 1921px) and (max-width: 2560px) {
  .leftCard {
    padding: 80px 120px;
  }

  .ecosystem-content {
    max-width: 900px;
  }

  .ecosystem-title {
    font-size: 48px;
  }

  .titlexxd {
    font-size: 52px;
  }

  .ecosystem-subtitle {
    font-size: 20px;
  }

  .feature-list {
    grid-template-columns: repeat(2, 1fr);
    gap: 36px 48px;
  }

  .feature-title {
    font-size: 19px;
  }

  .feature-description {
    font-size: 16px;
  }

  .login-card {
    width: 520px;
    padding: 48px;
  }

  .topCard {
    font-size: 26px;

    img {
      height: 38px;
    }
  }
}

// 4K分辨率 - 2561px以上
@media (min-width: 2561px) {
  .leftCard {
    padding: 100px 160px;
  }

  .ecosystem-content {
    max-width: 1200px;
  }

  .ecosystem-title {
    font-size: 56px;
  }

  .titlexxd {
    font-size: 64px;
  }

  .ecosystem-subtitle {
    font-size: 24px;
    margin-bottom: 60px;
  }

  .feature-list {
    grid-template-columns: repeat(2, 1fr);
    gap: 48px 64px;
  }

  .feature-icon {
    width: 64px;
    height: 64px;

    :deep(.anticon) {
      font-size: 32px;
    }
  }

  .feature-title {
    font-size: 22px;
  }

  .feature-description {
    font-size: 18px;
  }

  .login-card {
    width: 600px;
    padding: 64px;
    border-radius: 16px;
  }

  .topCard {
    font-size: 32px;
    top: 32px;
    left: 32px;

    img {
      height: 48px;
    }
  }
}

// 超宽屏优化
@media (min-width: 3840px) {
  .ecosystem-content {
    max-width: 1600px;
  }

  .feature-list {
    grid-template-columns: repeat(3, 1fr);
  }
}
</style>
