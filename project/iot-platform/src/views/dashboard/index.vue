<script setup>
import { ReloadOutlined } from '@antdv-next/icons'

import { ref, onMounted } from 'vue'
import { getDashboard } from '@/api/dashboard/index'
import AccountingSection from './components/AccountingSection.vue'
import AppOperationSection from './components/AppOperationSection.vue'
import DeviceSection from './components/DeviceSection.vue'
import AiChatPanel from './components/AiChatPanel.vue'

const loading = ref(true)
const error = ref('')
const data = ref(null)
const showAiChat = ref(false)

async function fetchData() {
  loading.value = true
  error.value = ''
  try {
    const res = await getDashboard()
    if (res.code === 0) {
      data.value = res.data
    } else {
      error.value = res.message || '获取看板数据失败'
    }
  } catch (e) {
    error.value = e.message || '网络请求失败'
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  fetchData()
})
</script>

<template>
  <div class="dashboard-container">
    <div v-if="loading" class="dashboard-loading">
      <a-spin :spinning="true" size="32" />
      <p>加载看板数据...</p>
    </div>

    <div v-else-if="error" class="dashboard-error">
      <a-result status="error" title="数据加载失败" :sub-title="error">
        <template #extra>
          <a-button type="primary" @click="fetchData"><template #icon><ReloadOutlined /></template>重新加载</a-button>
        </template>
      </a-result>
    </div>

    <template v-else-if="data">
      <div class="dashboard-header">
        <h1 class="dashboard-title">昨日数据统计</h1>
      </div>
      <AccountingSection :data="data.accounting" :gift-count="data.appOperation?.orderGiftCount || 0" />
      <AppOperationSection :data="data.appOperation" />
      <DeviceSection :data="data.device" />
    </template>

    <!-- AI 对话助手 --><AiChatPanel v-model:visible="showAiChat" />
  </div>
</template>

<style scoped>
.dashboard-container {
  padding: 16px 20px;
  min-height: 100vh;
}

.dashboard-header {
  margin-bottom: 20px;
}

.dashboard-title {
  font-size: 20px;
  font-weight: 600;
  color: #303133;
  margin: 0;
}

.dashboard-loading {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 400px;
  color: #909399;
  gap: 12px;
}

.dashboard-error {
  display: flex;
  justify-content: center;
  padding-top: 80px;
}
</style>
