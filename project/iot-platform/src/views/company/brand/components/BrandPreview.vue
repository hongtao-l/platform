<script setup>
import { ref, watch } from 'vue'
import { useDebounceFn } from '@vueuse/core'
import defaultLogo from '@/assets/images/logo.png'

const props = defineProps({
  form: { type: Object, required: true },
  isEnabled: { type: Boolean, default: false }
})

const activeTab = ref('login')
const tabItems = [
  { key: 'login', label: '登录页' },
  { key: 'main', label: '主界面' },
]
const defaultLogoSrc = defaultLogo

const previewData = ref({ ...props.form })
const updatePreview = useDebounceFn((newForm) => {
  previewData.value = { ...newForm }
}, 500)

watch(() => props.form, (newVal) => updatePreview(newVal), { deep: true })

function onImgError(e) {
  if (e.target.dataset.retried) return
  e.target.dataset.retried = '1'
  e.target.src = defaultLogoSrc
}
</script>

<template>
  <div class="brand-preview">
    <!-- 品牌停用提示 -->
    <div v-if="!isEnabled" class="preview-disabled-tip">
      当前品牌已停用，下级企业将看到平台默认品牌
    </div>

    <a-tabs v-model:active-key="activeTab" :items="tabItems" />

    <!-- 登录页预览 -->
    <div v-show="activeTab === 'login'" class="preview-frame preview-frame--login">
      <!-- 左侧品牌区 -->
      <div
        class="preview-login-left"
        :style="previewData.bannerUrl
          ? { backgroundImage: `url(${previewData.bannerUrl})`, backgroundSize: 'cover', backgroundPosition: 'center' }
          : {}"
      >
        <!-- 顶部品牌标识 -->
        <div class="preview-login-brand">
          <img :src="previewData.loginLogoUrl || defaultLogoSrc" @error="onImgError" />
          <span>{{ previewData.loginBrandName || '鹤梦云' }}</span>
        </div>

        <!-- Hero 文案 -->
        <div class="preview-login-hero">
          <h1>{{ previewData.heroTitle || '为行业领导者打造的' }}</h1>
          <p class="highlight-text">{{ previewData.heroHighlight || '一站式物联网生态系统' }}</p>
          <p class="subtitle-text">{{ previewData.heroSubtitle || '赋能制造商、解决方案提供商和分销商' }}</p>
        </div>

        <!-- 功能卡片（有 Banner 时隐藏） -->
        <div v-if="!previewData.bannerUrl" class="preview-feature-grid">
          <div class="preview-feature-item" v-for="i in 6" :key="i">
            <span class="feature-icon" />
            <div class="feature-info">
              <span class="feature-name">功能名称</span>
              <span class="feature-desc">功能简要描述说明</span>
            </div>
          </div>
        </div>
      </div>

      <!-- 右侧登录表单 -->
      <div class="preview-login-right">
        <div class="mock-login-form">
          <div class="mock-title">欢迎登录</div>
          <div class="mock-input" />
          <div class="mock-input" />
          <div class="mock-btn" />
        </div>
      </div>
    </div>

    <!-- 主界面预览 -->
    <div v-show="activeTab === 'main'" class="preview-frame preview-frame--main">
      <div class="preview-main-header">
        <img :src="previewData.headerLogoUrl || defaultLogoSrc" @error="onImgError" />
        <span>{{ previewData.headerTitle || '鹤梦云生态平台' }}</span>
        <div class="header-avatar" />
      </div>
      <div class="preview-main-body">
        <div class="preview-main-sidebar">
          <div class="sidebar-item" v-for="i in 5" :key="i">
            <span class="sidebar-icon" />
            <span class="sidebar-label">菜单项</span>
          </div>
        </div>
        <div class="preview-main-content">
          <div class="content-card" />
          <div class="content-card short" />
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
.brand-preview {
  background: #fff;
  border: 1px solid #e5e7eb;
  border-radius: 12px;
  padding: 20px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.06);
}

.preview-disabled-tip {
  background: #fef3c7;
  color: #92400e;
  font-size: 13px;
  padding: 10px 14px;
  border-radius: 8px;
  margin-bottom: 14px;
  display: flex;
  align-items: center;
  gap: 8px;

  &::before {
    content: '⚠';
    font-size: 16px;
  }
}

// ========== 预览框体 ==========
.preview-frame {
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  overflow: hidden;
  margin-top: 4px;
}

.preview-frame--login {
  display: flex;
  min-height: 420px;
}

.preview-frame--main {
  min-height: 320px;
}

// ========== 登录页 — 左侧品牌区 ==========
.preview-login-left {
  flex: 1;
  background: radial-gradient(circle at 30% 40%, #dbe8fa 0%, #e8f0fe 40%, #f8fafc 80%);
  padding: 28px 32px;
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 20px;
}

.preview-login-brand {
  display: flex;
  align-items: center;
  gap: 10px;

  img {
    height: 30px;
    object-fit: contain;
  }

  span {
    font-size: 18px;
    font-weight: 600;
    color: #1f2937;
  }
}

.preview-login-hero {
  h1 {
    font-size: 24px;
    font-weight: 700;
    color: #111827;
    margin: 0;
    line-height: 1.3;
  }

  .highlight-text {
    font-size: 26px;
    font-weight: 700;
    background: linear-gradient(90deg, #6366f1, #8b5cf6, #a855f7);
    background-clip: text;
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    margin: 4px 0;
    line-height: 1.3;
  }

  .subtitle-text {
    font-size: 14px;
    color: #6b7280;
    margin: 6px 0 0 0;
    line-height: 1.5;
  }
}

// ========== 功能卡片网格 ==========
.preview-feature-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px 16px;
}

.preview-feature-item {
  display: flex;
  align-items: flex-start;
  gap: 10px;

  .feature-icon {
    width: 28px;
    height: 28px;
    background: rgba(99, 102, 241, 0.1);
    border-radius: 8px;
    flex-shrink: 0;
  }

  .feature-info {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  .feature-name {
    font-size: 12px;
    font-weight: 600;
    color: #374151;
  }

  .feature-desc {
    font-size: 11px;
    color: #9ca3af;
  }
}

// ========== 登录页 — 右侧表单区 ==========
.preview-login-right {
  width: 38%;
  background: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
  border-left: 1px solid #f3f4f6;
}

.mock-login-form {
  width: 100%;
  max-width: 200px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  align-items: center;
}

.mock-title {
  font-size: 16px;
  font-weight: 600;
  color: #374151;
  margin-bottom: 8px;
}

.mock-input {
  width: 100%;
  height: 34px;
  background: #f3f4f6;
  border-radius: 6px;
}

.mock-btn {
  width: 100%;
  height: 36px;
  background: #6366f1;
  border-radius: 6px;
  margin-top: 4px;
}

// ========== 主界面预览 ==========
.preview-main-header {
  display: flex;
  align-items: center;
  padding: 10px 20px;
  background: #fff;
  border-bottom: 1px solid #f3f4f6;
  gap: 10px;

  img {
    height: 26px;
    object-fit: contain;
  }

  span {
    font-size: 15px;
    font-weight: 600;
    color: #1f2937;
    flex: 1;
  }

  .header-avatar {
    width: 30px;
    height: 30px;
    border-radius: 50%;
    background: #e5e7eb;
  }
}

.preview-main-body {
  display: flex;
}

.preview-main-sidebar {
  width: 140px;
  background: #f9fafb;
  border-right: 1px solid #f3f4f6;
  padding: 16px 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.sidebar-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 16px;

  .sidebar-icon {
    width: 16px;
    height: 16px;
    background: #d1d5db;
    border-radius: 4px;
    flex-shrink: 0;
  }

  .sidebar-label {
    font-size: 12px;
    color: #6b7280;
  }
}

.preview-main-content {
  flex: 1;
  padding: 20px;
  background: #fff;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.content-card {
  width: 100%;
  height: 80px;
  background: #f9fafb;
  border: 1px solid #f3f4f6;
  border-radius: 8px;

  &.short {
    height: 50px;
  }
}
</style>
