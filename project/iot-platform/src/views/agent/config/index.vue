<template>
  <hmContainer :scrollable="activeTab === 'debug'">
    <!-- Top bar -->
    <div class="top-bar">
      <div class="top-left">
        <a-button type="text" class="back-btn" @click="goBack">
          <template #icon><ArrowLeftOutlined /></template>
          返回
        </a-button>
        <div class="page-header-content">
          <span class="agent-name-display">{{ agentId === 'new' ? '新建 Agent' : (name || '未命名 Agent') }}</span>
          <a-tag
            v-if="agentStatus != null"
            :color="statusColorMap[agentStatus] || 'default'"
            class="status-tag"
          >
            {{ statusMap[agentStatus] || '未知' }}
          </a-tag>
        </div>
      </div>
      <div class="top-right">
        <a-button v-hasPermi="'agent:list:save'" type="primary" size="large" @click="handleSave"><template #icon><SaveOutlined /></template>保存</a-button>
        <a-button v-hasPermi="'agent:list:publish'"
          v-if="agentStatus === 0 && agentId && agentId !== 'new'"
          size="large"
          @click="handlePublish"
        >
          <template #icon><RocketOutlined /></template>发布
        </a-button>
        <a-button
          v-if="agentStatus === 1 && agentId && agentId !== 'new'"
          danger
          size="large"
          @click="handleOffline"
        >
          <template #icon><StopOutlined /></template>下线
        </a-button>
        <a-button v-hasPermi="'agent:list:publish'"
          v-if="agentStatus === 2 && agentId && agentId !== 'new'"
          size="large"
          @click="handleRepublish"
        >
          <template #icon><RocketOutlined /></template>重新发布
        </a-button>
      </div>
    </div>

    <!-- Tabs (仅导航，内容组件平铺在外层，避免 a-tabs 内部滚动容器产生多余滚动条) -->
    <a-tabs v-model:active-key="activeTab" :items="tabItems" class="config-tabs" />

    <div v-show="activeTab === 'config'" class="config-tab-content">
      <AgentConfigTab ref="configTabRef" v-model="configForm" />
    </div>
    <div
      v-if="agentId && agentId !== 'new'"
      v-show="activeTab === 'debug'"
    >
      <AgentDebugTab
        :agent-id="agentId"
        :event-prompt="configForm.eventPrompt"
        :region-models="configForm.regionModels"
      />
    </div>
  </hmContainer>
</template>

<script setup>
import { ref, reactive, computed, onMounted, onBeforeUnmount, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { App } from 'antdv-next'
import { ArrowLeftOutlined, SaveOutlined, RocketOutlined, StopOutlined } from '@antdv-next/icons'
import {
  getAgentDetail,
  createAgent,
  updateAgent,
  publishAgent,
  offlineAgent,
  republishAgent,
} from '@/api/agent/index.js'
import { getPlatformRegionList } from '@/api/agent/models.js'
import AgentConfigTab from './components/AgentConfigTab.vue'
import AgentDebugTab from './components/AgentDebugTab.vue'
import { RECOGNITION_AIIOT_TYPE } from './constants.js'

const route = useRoute()
const router = useRouter()

const { message, modal } = App.useApp()

const agentId = ref('')
const name = ref('')
const agentStatus = ref(null)
const activeTab = ref('config')
const tabItems = computed(() => {
  const items = [{ key: 'config', label: 'Agent 配置' }]
  if (agentId.value && agentId.value !== 'new') {
    items.push({ key: 'debug', label: 'Agent 调试' })
  }
  return items
})
const configTabRef = ref(null)
const originalConfig = ref(null)
const hasUnsavedChanges = ref(false)

const statusMap = { 0: '草稿', 1: '已发布', 2: '已下线' }
const statusColorMap = { 0: 'default', 1: 'success', 2: 'error' }

const configForm = reactive({
  name: '',
  description: '',
  captureMode: 'event',
  captureEventMode: 'all',
  captureEventTypes: [],
  timerInterval: 60,
  captureNum: 1,
  eventEnabled: false,
  eventTemperature: 0.7,
  eventPrompt: '',
  eventOutputPrompt: '',
  recogEventMode: 'specified',
  recogEvents: [],
  customEventList: [],
  searchEnabled: true,
  searchDays: 30,
  searchTopK: 10,
  searchConfidence: 0.8,
  summaryEnabled: false,
  summaryReportType: 'general',
  summaryGenerateMode: 'manual',
  summaryDomesticTime: '08:00',
  summaryOverseasTime: '00:00',
  summaryPrompt: '',
  summaryOutputPrompt: '',
  regionModels: [],
  allRegions: [],
})

function goBack() {
  if (hasUnsavedChanges.value) {
    // The beforeunload handler will handle navigation warning
  }
  router.push('/agent/list')
}

async function fetchDetail() {
  if (agentId.value === 'new') return
  try {
    const res = await getAgentDetail(agentId.value)
    if (res.code === 0 || res.code === 200) {
      const detail = res.data
      name.value = detail.name || detail.agentName || ''
      agentStatus.value = detail.status
      // 后端返回的是 5 个 JSON 配置字符串，解析回扁平字段
      const parseJSON = (str, fallback) => {
        try { return typeof str === 'string' ? JSON.parse(str) : (str || fallback) } catch { return fallback }
      }
      const sc = parseJSON(detail.screenshotConfig, {})
      const ec = parseJSON(detail.eventRecognitionConfig, {})
      const ac = parseJSON(detail.aiSearchConfig, {})
      const smc = parseJSON(detail.summaryConfig, {})

      Object.assign(configForm, {
        name: detail.name || detail.agentName || '',
        description: detail.description || '',
        captureMode: sc.Mode || 'event',
        captureEventMode: 'all',
        captureEventTypes: sc.EventIDList || [],
        timerInterval: sc.TimerInterval || 60,
        eventInterval: sc.EventInterval || 30,
        captureNum: sc.Num || 1,
        eventEnabled: Object.keys(ec).length > 0,
        eventPrompt: ec.EventPrompt || '',
        eventOutputPrompt: ec.OutputPrompt || '',
        eventTemperature: ec.Temperature ?? 0.7,
        recogEventMode: ec.EventMode || 'specified',
        recogEvents: ec.EventIDList || [],
        customEventList: ec.CustomEventList || [],
        searchEnabled: Object.keys(ac).length > 0,
        searchDays: ac.Days ?? 30,
        searchTopK: ac.TopK ?? 10,
        searchConfidence: ac.Confidence ?? 0.8,
        summaryEnabled: Object.keys(smc).length > 0,
        summaryReportType: smc.ReportType || 'general',
        summaryGenerateMode: smc.GenerateMode || 'manual',
        summaryDomesticTime: smc.DomesticTime || '08:00',
        summaryOverseasTime: smc.OverseasTime || '00:00',
        summaryPrompt: smc.SummaryPrompt || '',
        summaryOutputPrompt: smc.OutputPrompt || '',
        regionModels: parseJSON(detail.regionModels, []),
      })
      originalConfig.value = JSON.parse(JSON.stringify(configForm))
    }
  } catch (e) {
    message.error(e.message || e)
  }
}

async function loadRegions() {
  try {
    const res = await getPlatformRegionList()
    configForm.allRegions = Array.isArray(res) ? res : (res?.data || [])
  } catch { /* ignore */ }
}

async function handleSave() {
  try {
    // 校验自定义事件：名称与描述（中文）必填
    if (configForm.eventEnabled && configForm.recogEventMode === 'custom') {
      const list = configForm.customEventList || []
      const invalid = list.find((item) => {
        const name = (item.I18nName && item.I18nName['1'] || '').trim()
        const desc = (item.I18nDesc && item.I18nDesc['1'] || '').trim()
        return !name || !desc
      })
      if (invalid) {
        message.warning(`事件 ${invalid.EventID} 的事件名称和事件描述不能为空`)
        return
      }
    }

    // 校验阶段总结：自动生成方式需配置国内、海外生成时间
    if (configForm.summaryEnabled && configForm.summaryGenerateMode === 'auto') {
      if (!configForm.summaryDomesticTime || !configForm.summaryOverseasTime) {
        message.warning('请配置国内（UTC+8）和海外（UTC）的生成时间')
        return
      }
    }

    // 将扁平字段组装为 5 个 JSON 配置字符串
    const payload = {
      name: configForm.name,
      description: configForm.description,
      screenshotConfig: JSON.stringify({
        Mode: configForm.captureMode,
        Num: configForm.captureNum,
        EventMode: configForm.captureEventMode,
        EventIDList: configForm.captureEventMode === 'specified'
          ? configForm.captureEventTypes : [],
        TimerInterval: configForm.timerInterval,
        EventInterval: configForm.eventInterval,
      }),
      eventRecognitionConfig: configForm.eventEnabled ? JSON.stringify({
        EventPrompt: configForm.eventPrompt,
        OutputPrompt: configForm.eventOutputPrompt,
        Temperature: configForm.eventTemperature,
        EventMode: configForm.recogEventMode,
        EventIDList: configForm.recogEventMode === 'specified'
          ? configForm.recogEvents : [],
        AIIoTType: configForm.recogEventMode === 'specified' ? RECOGNITION_AIIOT_TYPE : 0,
        CustomEventList: configForm.recogEventMode === 'custom'
          ? configForm.customEventList : [],
      }) : '{}',
      aiSearchConfig: configForm.searchEnabled ? JSON.stringify({
        TopK: configForm.searchTopK,
        Confidence: configForm.searchConfidence,
        Days: configForm.searchDays,
      }) : '{}',
      summaryConfig: configForm.summaryEnabled ? JSON.stringify({
        SummaryRange: 'daily',
        ReportType: configForm.summaryReportType,
        GenerateMode: configForm.summaryGenerateMode,
        DomesticTime: configForm.summaryDomesticTime,
        OverseasTime: configForm.summaryOverseasTime,
        SummaryPrompt: configForm.summaryPrompt,
        OutputPrompt: configForm.summaryOutputPrompt,
      }) : '{}',
      regionModels: JSON.stringify(configForm.regionModels),
    }

    let res
    if (agentId.value === 'new') {
      res = await createAgent(payload)
      if (res.code === 0 || res.code === 200) {
        message.success('创建成功')
        const newId = res.data?.agentId || res.data?.id
        if (newId) {
          agentId.value = newId
          originalConfig.value = JSON.parse(JSON.stringify(configForm))
          hasUnsavedChanges.value = false
          router.replace(`/agent/config/${newId}`)
          // 重新拉取详情，刷新状态（status）以显示发布/下线等按钮
          fetchDetail()
        }
      }
    } else {
      res = await updateAgent({ agentId: agentId.value, ...payload })
      if (res.code === 0 || res.code === 200) {
        message.success('保存成功')
        originalConfig.value = JSON.parse(JSON.stringify(configForm))
        hasUnsavedChanges.value = false
      }
    }
    name.value = configForm.name
  } catch (e) {
    message.error(e.message || e)
  }
}

function handlePublish() {
  modal.confirm({
    title: '提示',
    content: '确认发布该 Agent？',
    okText: '确定',
    cancelText: '取消',
    onOk: async () => {
      try {
        const res = await publishAgent({ agentId: agentId.value })
        if (res.code === 0 || res.code === 200) {
          message.success('发布成功')
          agentStatus.value = 1
        }
      } catch (e) {
        message.error(e.message || e)
      }
    },
  })
}

function handleOffline() {
  modal.confirm({
    title: '提示',
    content: '确认下线该 Agent？',
    okText: '确定',
    cancelText: '取消',
    okButtonProps: { danger: true },
    onOk: async () => {
      try {
        const res = await offlineAgent({ agentId: agentId.value })
        if (res.code === 0 || res.code === 200) {
          message.success('已下线')
          agentStatus.value = 2
        }
      } catch (e) {
        message.error(e.message || e)
      }
    },
  })
}

function handleRepublish() {
  modal.confirm({
    title: '提示',
    content: '确认重新发布该 Agent？',
    okText: '确定',
    cancelText: '取消',
    onOk: async () => {
      try {
        const res = await republishAgent({ agentId: agentId.value })
        if (res.code === 0 || res.code === 200) {
          message.success('重新发布成功')
          agentStatus.value = 1
        }
      } catch (e) {
        message.error(e.message || e)
      }
    },
  })
}

// Unsaved changes warning
function checkUnsaved() {
  if (originalConfig.value) {
    hasUnsavedChanges.value = JSON.stringify(configForm) !== JSON.stringify(originalConfig.value)
  } else {
    // new agent with any filled field
    hasUnsavedChanges.value = !!configForm.name || !!configForm.description
  }
}

// Watch for changes
watch(configForm, () => {
  checkUnsaved()
}, { deep: true })

function beforeUnloadHandler(e) {
  if (hasUnsavedChanges.value) {
    e.preventDefault()
    e.returnValue = ''
  }
}

onMounted(() => {
  agentId.value = route.params.id || 'new'
  fetchDetail()
  loadRegions()
  window.addEventListener('beforeunload', beforeUnloadHandler)
})

onBeforeUnmount(() => {
  window.removeEventListener('beforeunload', beforeUnloadHandler)
})
</script>

<style scoped>
.agent-config-page {
  padding: 16px;
}
.top-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16px;
  padding-bottom: 12px;
  border-bottom: 1px solid #ebeef5;
}
.top-left {
  display: flex;
  align-items: center;
  flex: 1;
}
.back-btn {
  margin-right: 4px;
  padding: 0 8px;
}
.top-right {
  display: flex;
  gap: 8px;
  flex-shrink: 0;
}
.page-header-content {
  display: flex;
  align-items: center;
  gap: 10px;
}
.agent-name-display {
  font-size: 16px;
  font-weight: 500;
  color: #303133;
}
.status-tag {
  flex-shrink: 0;
}
.config-tabs {
  margin-top: 0;
  flex-shrink: 0;
}
.config-tab-content {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
}
</style>
