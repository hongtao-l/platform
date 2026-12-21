<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { App } from 'antdv-next'
import { ArrowLeftOutlined } from '@antdv-next/icons'
import { getAgentDetail } from '@/api/customer/ent/csAgent.js'
import BasicInfoTab from './components/BasicInfoTab.vue'
import PersonaTab from './components/PersonaTab.vue'
import SystemPromptTab from './components/SystemPromptTab.vue'
import KnowledgeTab from './components/KnowledgeTab.vue'
import ToolTab from './components/ToolTab.vue'
import IntegrationTab from './components/IntegrationTab.vue'
import ConversationTab from './components/ConversationTab.vue'
import AuditLogTab from './components/AuditLogTab.vue'
import CsTodoTag from '@/components/CsTodoTag.vue'

const { message } = App.useApp()
const route = useRoute()
const router = useRouter()

const agentId = Number(route.params.id)
const agent = ref(null)
const loading = ref(false)
const activeTab = ref('basic')

const tabs = [
  { key: 'basic', label: '基本信息' },
  { key: 'persona', label: '人格设定' },
  { key: 'prompt', label: '系统提示词' },
  { key: 'knowledge', label: '知识库' },
  { key: 'tools', label: '工具', todo: '功能开发中' },
  { key: 'integration', label: '接入方式' },
  { key: 'conversation', label: '对话记录', todo: '功能开发中' },
  { key: 'audit', label: '审计日志' },
]

const agentInitial = computed(() => {
  const name = agent.value?.name || ''
  return name ? name.charAt(0).toUpperCase() : '?'
})

async function loadAgent() {
  if (!agentId) {
    message.error('缺少智能体 ID')
    return
  }
  loading.value = true
  try {
    const res = await getAgentDetail(agentId)
    if (res.code !== 0) return
    agent.value = res.data
  } finally {
    loading.value = false
  }
}

function handleRefresh() {
  loadAgent()
}

function goBack() {
  router.push('/customer/cs-agent')
}

onMounted(loadAgent)
</script>

<template>
  <hmContainer>
    <a-spin :spinning="loading">
      <div v-if="agent">
        <div class="config-header">
          <a-button @click="goBack">
            <template #icon><ArrowLeftOutlined /></template>
            返回
          </a-button>
          <div class="agent-avatar">{{ agentInitial }}</div>
          <div>
            <div class="agent-name">{{ agent.name }}</div>
            <div class="agent-uid">UID: {{ agent.uid }}</div>
          </div>
        </div>

        <a-card variant="borderless">
          <a-tabs v-model:active-key="activeTab">
            <a-tab-pane v-for="tab in tabs" :key="tab.key">
              <template #tab>
                {{ tab.label }}
                <CsTodoTag v-if="tab.todo" :note="tab.todo" />
              </template>
            </a-tab-pane>
          </a-tabs>

          <BasicInfoTab v-if="activeTab === 'basic'" :agent="agent" @refresh="handleRefresh" />
          <PersonaTab v-else-if="activeTab === 'persona'" :agent="agent" @refresh="handleRefresh" />
          <SystemPromptTab v-else-if="activeTab === 'prompt'" :agent="agent" @refresh="handleRefresh" />
          <KnowledgeTab v-else-if="activeTab === 'knowledge'" :agent-id="agent.id" />
          <ToolTab v-else-if="activeTab === 'tools'" :agent-id="agent.id" />
          <IntegrationTab v-else-if="activeTab === 'integration'" :agent="agent" />
          <ConversationTab v-else-if="activeTab === 'conversation'" :agent-id="agent.id" />
          <AuditLogTab v-else-if="activeTab === 'audit'" :agent-id="agent.id" />
        </a-card>
      </div>
      <a-empty v-else-if="!loading" description="智能体不存在或无权访问" />
    </a-spin>
  </hmContainer>
</template>

<style scoped>
.config-header {
  display: flex;
  align-items: center;
  gap: 16px;
  margin-bottom: 16px;
}
.agent-avatar {
  width: 44px;
  height: 44px;
  border-radius: 12px;
  background: linear-gradient(135deg, #1677ff, #4096ff);
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 18px;
  font-weight: 800;
}
.agent-name {
  font-size: 20px;
  font-weight: 800;
  line-height: 1.2;
}
.agent-uid {
  font-size: 12px;
  color: #8a8d93;
  font-family: 'SF Mono', Menlo, monospace;
}
</style>
