<script setup>
import { ref, reactive, onMounted } from 'vue'
import { App } from 'antdv-next'
import { useAppStore, ensureHttps } from '@/stores/app'
import { getBrand, saveBrand } from '@/api/brand'
import BrandForm from './components/BrandForm.vue'
import BrandPreview from './components/BrandPreview.vue'
import BrandLink from './components/BrandLink.vue'

const { message } = App.useApp()
const appStore = useAppStore()

const formData = reactive({
  browserTitle: '',
  faviconUrl: '',
  loginLogoUrl: '',
  loginBrandName: '',
  bannerUrl: '',
  heroTitle: '',
  heroHighlight: '',
  heroSubtitle: '',
  headerLogoUrl: '',
  headerTitle: '',
  isEnabled: false
})

const brandCode = ref('')
const loading = ref(false)
const saving = ref(false)

async function fetchBrand() {
  loading.value = true
  try {
    const res = await getBrand()
    if (res && res.code === 0 && res.data && !res.data.isDefault) {
      const d = res.data
      Object.assign(formData, {
        browserTitle: d.browserTitle || '',
        faviconUrl: ensureHttps(d.faviconUrl || ''),
        loginLogoUrl: ensureHttps(d.loginLogoUrl || ''),
        loginBrandName: d.loginBrandName || '',
        bannerUrl: ensureHttps(d.bannerUrl || ''),
        heroTitle: d.heroTitle || '',
        heroHighlight: d.heroHighlight || '',
        heroSubtitle: d.heroSubtitle || '',
        headerLogoUrl: ensureHttps(d.headerLogoUrl || ''),
        headerTitle: d.headerTitle || '',
        isEnabled: !!d.isEnabled
      })
      brandCode.value = d.brandCode || ''
    }
  } finally {
    loading.value = false
  }
}

async function onSave() {
  saving.value = true
  try {
    const res = await saveBrand({ ...formData })
    if (res && res.code === 0) {
      brandCode.value = res.data.brandCode || brandCode.value
      message.success('保存成功')

      // 保存后触发全局品牌查询，获取后端合并默认值后的完整数据
      try {
        const brandRes = await getBrand()
        if (brandRes && brandRes.code === 0 && brandRes.data) {
          const d = brandRes.data
          // 更新全局 store（标准化图片 URL 协议）
          appStore.brand = {
            ...d,
            faviconUrl: ensureHttps(d.faviconUrl),
            loginLogoUrl: ensureHttps(d.loginLogoUrl),
            bannerUrl: ensureHttps(d.bannerUrl),
            headerLogoUrl: ensureHttps(d.headerLogoUrl)
          }
          // 同步刷新本地表单
          Object.assign(formData, {
            browserTitle: d.browserTitle || '',
            faviconUrl: ensureHttps(d.faviconUrl || ''),
            loginLogoUrl: ensureHttps(d.loginLogoUrl || ''),
            loginBrandName: d.loginBrandName || '',
            bannerUrl: ensureHttps(d.bannerUrl || ''),
            heroTitle: d.heroTitle || '',
            heroHighlight: d.heroHighlight || '',
            heroSubtitle: d.heroSubtitle || '',
            headerLogoUrl: ensureHttps(d.headerLogoUrl || ''),
            headerTitle: d.headerTitle || '',
            isEnabled: !!d.isEnabled
          })
        }
      } catch { /* 刷新品牌失败不阻塞，store 已有保存时的数据 */ }
    }
  } catch {
    message.error('保存失败，请重试')
  } finally {
    saving.value = false
  }
}

onMounted(() => fetchBrand())
</script>

<template>
  <div class="brand-settings-page">
    <!-- 页面标题 -->
    <div class="page-header">
      <h2>品牌设置</h2>
      <p>自定义您的企业品牌元素，配置后下级企业登录将展示您的品牌</p>
    </div>

    <!-- 主体区域：表单 + 预览 -->
    <a-spin :spinning="loading">
      <div class="brand-body">
        <!-- 左侧：配置表单 -->
        <div class="brand-form-panel">
          <BrandForm
            :form="formData"
            :saving="saving"
            @save="onSave"
          />
        </div>

        <!-- 右侧：实时预览 -->
        <div class="brand-preview-panel">
          <h3 class="preview-title">实时预览</h3>
          <BrandPreview :form="formData" :is-enabled="formData.isEnabled" />
        </div>
      </div>
    </a-spin>

    <!-- 底部：品牌链接 -->
    <div class="brand-link-wrapper" v-if="brandCode">
      <BrandLink :brand-code="brandCode" :is-enabled="formData.isEnabled" />
    </div>
  </div>
</template>

<style scoped lang="scss">
.brand-settings-page {
  padding: 24px 32px;
  min-height: 100%;
}

.page-header {
  margin-bottom: 24px;

  h2 {
    font-size: 22px;
    font-weight: 600;
    color: #1f2937;
    margin: 0 0 6px 0;
  }

  p {
    font-size: 14px;
    color: #909399;
    margin: 0;
  }
}

.brand-body {
  display: flex;
  gap: 28px;
  align-items: flex-start;
}

.brand-form-panel {
  flex: 1;
  min-width: 0;
  max-width: 580px;
}

.brand-preview-panel {
  flex: 1;
  position: sticky;
  top: 100px;
  min-width: 420px;
}

.preview-title {
  font-size: 15px;
  font-weight: 600;
  color: #1f2937;
  margin: 0 0 12px 0;
}

.brand-link-wrapper {
  margin-top: 32px;
  max-width: 580px;
}
</style>
