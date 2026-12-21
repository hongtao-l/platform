<script setup>
import { ref, reactive, onMounted } from 'vue'
import { App } from 'antdv-next'
import { getCsTokenUsageSummary } from '@/api/customer/csBilling.js'

const { message } = App.useApp()
const loading = ref(false)
const range = ref([])
const appId = ref('')
const summary = reactive({
  inputTokens: 0,
  outputTokens: 0,
  totalTokens: 0,
  requestCount: 0,
  estimatedCount: 0,
})

function formatNum(n) {
  return Number(n || 0).toLocaleString()
}

async function fetchSummary() {
  loading.value = true
  try {
    const data = { appId: appId.value || undefined }
    if (range.value && range.value.length === 2) {
      data.startDate = range.value[0].format('YYYY-MM-DD')
      data.endDate = range.value[1].format('YYYY-MM-DD')
    }
    const res = await getCsTokenUsageSummary(data)
    if (res.code !== 0) {
      message.error(res.message || '查询失败')
      return
    }
    Object.assign(summary, res.data || {})
  } finally {
    loading.value = false
  }
}

onMounted(fetchSummary)
</script>

<template>
  <hmContainer>
    <div class="flex items-center gap-8 mb-12 flex-wrap">
      <a-range-picker v-model:value="range" @change="fetchSummary" />
      <a-input
        v-model:value="appId"
        placeholder="AppID（可选）"
        allow-clear
        style="width: 220px"
        @press-enter="fetchSummary"
      />
      <a-button type="primary" :loading="loading" @click="fetchSummary">查询</a-button>
    </div>

    <a-row :gutter="12">
      <a-col :xs="12" :md="6">
        <a-card variant="borderless">
          <a-statistic title="总 Token" :value="summary.totalTokens" :formatter="formatNum" />
        </a-card>
      </a-col>
      <a-col :xs="12" :md="6">
        <a-card variant="borderless">
          <a-statistic title="输入 Token" :value="summary.inputTokens" :formatter="formatNum" />
        </a-card>
      </a-col>
      <a-col :xs="12" :md="6">
        <a-card variant="borderless">
          <a-statistic title="输出 Token" :value="summary.outputTokens" :formatter="formatNum" />
        </a-card>
      </a-col>
      <a-col :xs="12" :md="6">
        <a-card variant="borderless">
          <a-statistic title="请求数" :value="summary.requestCount" :formatter="formatNum" />
        </a-card>
      </a-col>
    </a-row>

    <a-card variant="borderless" class="mt-12">
      <a-alert
        type="info"
        show-icon
        message="只统计客服对话中智能体回复的 Token；摘要、翻译、知识抽取、向量化等旁路 AI 不计入。明细请到「客服账单」查看对应日账单。"
      />
    </a-card>
  </hmContainer>
</template>
