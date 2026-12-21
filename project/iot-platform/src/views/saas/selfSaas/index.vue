<script setup>
import { PlusOutlined, ReloadOutlined } from '@antdv-next/icons'

import { ref, computed, onMounted, provide } from 'vue'
import { getSaasDetail } from '@/api/saas/selfSaas.js'
import RegisterDrawer from './components/RegisterDrawer.vue'
import BasicInfoCard from './components/BasicInfoCard.vue'
import AkSkCard from './components/AkSkCard.vue'
import TopicCard from './components/TopicCard.vue'
import AuthApplyCard from './components/AuthApplyCard.vue'
import ViewSKModal from './components/ViewSKModal.vue'
import ResetSKModal from './components/ResetSKModal.vue'

const loading = ref(true)
const saasInfo = ref(null)
const fetchError = ref(false)

const registerVisible = ref(false)
const viewSKVisible = ref(false)
const resetSKVisible = ref(false)

const isDisabled = computed(() => saasInfo.value?.status !== 1)

provide('saasInfo', saasInfo)

async function fetchDetail() {
  fetchError.value = false
  try {
    const res = await getSaasDetail()
    if (res.code === 0) {
      saasInfo.value = res.data
    } else if (res.code === 40012 || res.code === 40301) {
      saasInfo.value = null
    }
  } catch {
    fetchError.value = true
  } finally {
    loading.value = false
  }
}

function openRegister() { registerVisible.value = true }
function onRegisterSuccess() { registerVisible.value = false; fetchDetail() }
function handleViewSK() { viewSKVisible.value = true }
function handleResetSK() { resetSKVisible.value = true }
function handleSKRefresh() { fetchDetail() }
function resubmit() { registerVisible.value = true }

onMounted(fetchDetail)
</script>

<template>
  <div class="self-saas-page">
    <!-- 加载态 -->
    <a-skeleton v-if="loading" active :paragraph="{ rows: 8 }" class="skeleton-wrapper" />

    <!-- 错误态 -->
    <a-result
      v-else-if="fetchError"
      status="error"
      title="加载失败"
      sub-title="无法获取SaaS详情，请稍后重试"
    >
      <template #extra>
        <a-button type="primary" @click="fetchDetail"><template #icon><ReloadOutlined /></template>重新加载</a-button>
      </template>
    </a-result>

    <!-- 未注册：引导注册 -->
    <div v-else-if="!saasInfo" class="register-guide">
      <a-empty description="尚未注册SaaS应用">
        <a-button type="primary" size="large" @click="openRegister"><template #icon><PlusOutlined /></template>注册 SaaS 应用</a-button>
      </a-empty>
    </div>

    <!-- 已注册：卡片分区布局 -->
    <div v-else class="saas-cards">
      <!-- 第一行：基本信息 + AK/SK 并排 -->
      <a-row :gutter="16" class="card-row equal-height-row">
        <a-col :xs="24" :lg="12">
          <BasicInfoCard :data="saasInfo" :disabled="isDisabled" @update="fetchDetail" @resubmit="resubmit" />
        </a-col>
        <a-col :xs="24" :lg="12">
          <AkSkCard
            :data="saasInfo"
            :disabled="isDisabled"
            @view-sk="handleViewSK"
            @reset-sk="handleResetSK"
            @save-ip="fetchDetail"
          />
        </a-col>
      </a-row>

      <!-- 第二行：Topic 订阅 -->
      <a-row :gutter="16" class="card-row">
        <a-col :span="24">
          <TopicCard :data="saasInfo" :disabled="isDisabled" @save="fetchDetail" />
        </a-col>
      </a-row>

      <!-- 第三行：产品授权 -->
      <a-row :gutter="16" class="card-row">
        <a-col :span="24">
          <AuthApplyCard :saas-id="saasInfo.saasId" :disabled="isDisabled" />
        </a-col>
      </a-row>
    </div>

    <RegisterDrawer v-model="registerVisible" :initial-data="saasInfo" @success="onRegisterSuccess" />
    <ViewSKModal v-model="viewSKVisible" @success="handleSKRefresh" />
    <ResetSKModal v-model="resetSKVisible" @success="handleSKRefresh" />
  </div>
</template>

<style scoped>
.self-saas-page {
  padding: 20px;
  min-height: 100vh;
  background: #f0f2f5;
}

.skeleton-wrapper {
  max-width: 1200px;
  margin: 0 auto;
  padding: 24px;
  background: #fff;
  border-radius: 8px;
}

.register-guide {
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 500px;
  max-width: 1200px;
  margin: 0 auto;
  background: #fff;
  border-radius: 12px;
}

.saas-cards {
  max-width: 1200px;
  margin: 0 auto;
}

/* 卡片行 */
.card-row {
  margin-bottom: 16px;
}

/* 等高对齐 */
.equal-height-row {
  display: flex;
  align-items: stretch;
  flex-wrap: wrap;
}
.equal-height-row .ant-col {
  display: flex;
  margin-bottom: 16px;
}
.equal-height-row .ant-col > .ant-card {
  flex: 1;
  display: flex;
  flex-direction: column;
  width: 100%;
}
.equal-height-row .ant-col > .ant-card > .ant-card-body {
  flex: 1;
}

@media (max-width: 992px) {
  .self-saas-page { padding: 12px; }
}
</style>
