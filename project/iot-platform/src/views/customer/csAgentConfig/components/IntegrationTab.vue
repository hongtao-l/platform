<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { App } from 'antdv-next'
import { CopyOutlined } from '@antdv-next/icons'
import {
  generateAgentApiKey,
  getAgentCallbacks,
  saveAgentCallbacks,
  updateAgent,
} from '@/api/customer/ent/csAgent.js'
import { getWidgetBaseUrl } from '@/api/customer/ent/csSettings.js'
import { normalizeWidgetBaseUrl } from '@/utils/widgetUrl.js'

const props = defineProps({ agent: { type: Object, required: true } })
const { message } = App.useApp()

const widgetBaseUrl = ref('')
const apiKeyPrefix = ref(props.agent.apiKeyPrefix || '')
const generatingKey = ref(false)
const keyOpen = ref(false)
const generatedKey = ref('')

const callbackEnabled = ref(!!props.agent.callbackEnabled)
const callbackTimeout = ref(props.agent.callbackTimeout || 15)
const savingCallback = ref(false)

const regionConfigs = ref([])
const loadingRegions = ref(false)
const savingRegions = ref(false)

watch(
  () => props.agent,
  (agent) => {
    if (!agent) return
    apiKeyPrefix.value = agent.apiKeyPrefix || ''
    callbackEnabled.value = !!agent.callbackEnabled
    callbackTimeout.value = agent.callbackTimeout || 15
  }
)

const baseUrl = computed(() => {
  const fallback = `${window.location.protocol}//${window.location.hostname}:8000`
  return normalizeWidgetBaseUrl(widgetBaseUrl.value) || normalizeWidgetBaseUrl(fallback)
})
const widgetUrl = computed(() => (baseUrl.value ? `${baseUrl.value}/widget/${props.agent.uid}` : ''))
const iframeCode = computed(
  () => `<iframe src="${widgetUrl.value}" width="420" height="600" style="border:none;border-radius:12px;box-shadow:0 4px 24px rgba(0,0,0,0.1);"></iframe>`
)
const sdkCode = computed(
  () =>
    `<script src="${baseUrl.value.replace(/\/$/, '')}/sdk/widget.js"><\/script>\n<div id="chat-box" style="width:420px;height:600px;"></div>\n<script>\n  ChatWidget.init({ agentId: '${props.agent.uid}', container: '#chat-box' });\n<\/script>`
)
const dataSample = computed(
  () => `// 1. 构造用户信息 JSON\nconst userInfo = {\n  UID: "user_12345",\n  CompanyID: "company_1",\n  AppID: "app_ios",\n  AppVersion: "3.2.1",\n  SDKVersion: "1.0.0",\n  OSVersion: "iOS 17.4",\n  OSType: "iOS"\n}\n\n// 2. Base64 编码后拼到 URL\nconst params = btoa(JSON.stringify(userInfo))\nconst url = \`${widgetUrl.value}?data=\${params}\``
)

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text)
    message.success('已复制')
  } catch {
    message.warning('复制失败，请手动复制')
  }
}

onMounted(async () => {
  try {
    const res = await getWidgetBaseUrl()
    if (res.code === 0) widgetBaseUrl.value = res.data?.baseUrl || ''
  } catch {
    widgetBaseUrl.value = ''
  }
  loadRegionConfigs()
})

async function generateKey() {
  generatingKey.value = true
  try {
    const res = await generateAgentApiKey(props.agent.id)
    if (res.code !== 0) return
    generatedKey.value = res.data?.apiKey || ''
    apiKeyPrefix.value = res.data?.prefix || ''
    keyOpen.value = true
  } finally {
    generatingKey.value = false
  }
}

async function saveCallbackSettings() {
  savingCallback.value = true
  try {
    const res = await updateAgent({
      id: props.agent.id,
      callbackEnabled: callbackEnabled.value,
      callbackTimeout: callbackTimeout.value,
    })
    if (res.code !== 0) return
    message.success('回调设置已保存')
  } finally {
    savingCallback.value = false
  }
}

async function loadRegionConfigs() {
  loadingRegions.value = true
  try {
    const res = await getAgentCallbacks(props.agent.id)
    if (res.code !== 0) return
    regionConfigs.value = res.data?.list || []
  } finally {
    loadingRegions.value = false
  }
}

function addRegion() {
  regionConfigs.value.push({ regionCode: '', callbackUrl: '' })
}

function removeRegion(index) {
  regionConfigs.value.splice(index, 1)
}

async function saveRegionConfigs() {
  const configs = regionConfigs.value.filter((item) => String(item.regionCode || '').trim())
  savingRegions.value = true
  try {
    const res = await saveAgentCallbacks(props.agent.id, configs)
    if (res.code !== 0) return
    message.success('区域回调已保存')
    loadRegionConfigs()
  } finally {
    savingRegions.value = false
  }
}
</script>

<template>
  <div style="max-width: 820px">
    <h4 class="section-title">API Key</h4>
    <div class="info-card">
      <div class="info-row">
        <span class="info-label">当前 Key</span>
        <span class="info-value mono">{{ apiKeyPrefix ? `${apiKeyPrefix}****` : '未配置' }}</span>
        <a-button size="small" type="primary" :loading="generatingKey" @click="generateKey">
          {{ apiKeyPrefix ? '重新生成' : '生成 Key' }}
        </a-button>
      </div>
    </div>

    <h4 class="section-title">回调设置</h4>
    <div class="info-card">
      <div class="info-row">
        <span class="info-label">启用回调</span>
        <a-switch v-model:checked="callbackEnabled" />
      </div>
      <div class="info-row">
        <span class="info-label">超时时间</span>
        <a-input-number v-model:value="callbackTimeout" :min="1" :max="30" style="width: 120px" />
        <span class="hint">秒，超时后按回调失败处理</span>
      </div>
      <div class="info-row">
        <span class="info-label"></span>
        <a-button size="small" type="primary" :loading="savingCallback" @click="saveCallbackSettings">保存设置</a-button>
      </div>
    </div>

    <h4 class="section-title">区域回调地址</h4>
    <div class="info-card">
      <div v-for="(region, index) in regionConfigs" :key="index" class="info-row">
        <a-input v-model:value="region.regionCode" placeholder="区域编码（如 cn2）" style="width: 140px" />
        <a-input v-model:value="region.callbackUrl" placeholder="https://example.com/callback" style="flex: 1" />
        <a-button size="small" danger @click="removeRegion(index)">移除</a-button>
      </div>
      <div v-if="!regionConfigs.length && !loadingRegions" class="info-row">
        <span class="hint">暂无区域回调配置</span>
      </div>
      <div class="info-row">
        <a-button size="small" @click="addRegion">添加区域</a-button>
        <a-button size="small" type="primary" :loading="savingRegions" :disabled="!regionConfigs.length" @click="saveRegionConfigs">
          保存全部
        </a-button>
      </div>
    </div>

    <h4 class="section-title">嵌入方式</h4>
    <div class="info-card">
      <div class="info-row">
        <span class="info-label">智能体 UID</span>
        <span class="info-value mono">{{ agent.uid }}</span>
        <a-button size="small" type="link" class="p-0" @click="copyText(agent.uid)">
          <template #icon><CopyOutlined /></template>
          复制
        </a-button>
      </div>
      <div class="info-row">
        <span class="info-label">页面链接</span>
        <a :href="widgetUrl" target="_blank" class="info-link">{{ widgetUrl }}</a>
        <a-button size="small" type="link" class="p-0" @click="copyText(widgetUrl)">
          <template #icon><CopyOutlined /></template>
          复制
        </a-button>
      </div>
    </div>

    <h4 class="section-title">iframe 嵌入</h4>
    <div class="code-block">
      <code>{{ iframeCode }}</code>
      <a-button size="small" type="link" @click="copyText(iframeCode)">复制</a-button>
    </div>

    <h4 class="section-title">SDK 嵌入</h4>
    <div class="code-block">
      <pre>{{ sdkCode }}</pre>
      <a-button size="small" type="link" @click="copyText(sdkCode)">复制</a-button>
    </div>

    <h4 class="section-title">参数说明</h4>
    <div class="param-block">
      <p class="hint" style="margin: 0 0 8px">
        用户信息 JSON 经 Base64 编码后通过 <code>?data=</code> 传入；通过 <code>?language=</code> 指定界面语言（zh/en）。
      </p>
      <div class="code-block">
        <pre>{{ dataSample }}</pre>
        <a-button size="small" type="link" @click="copyText(dataSample)">复制</a-button>
      </div>
    </div>

    <a-modal v-model:open="keyOpen" title="API Key 已生成" :width="560" :mask="{ closable: false }">
      <a-alert type="warning" show-icon message="明文 Key 仅展示一次，请立即复制保存。" style="margin-bottom: 12px" />
      <div class="code-block">
        <code style="word-break: break-all">{{ generatedKey }}</code>
        <a-button size="small" type="link" @click="copyText(generatedKey)">复制</a-button>
      </div>
      <template #footer>
        <a-button type="primary" @click="keyOpen = false">关闭</a-button>
      </template>
    </a-modal>
  </div>
</template>

<style scoped>
.section-title {
  margin: 24px 0 12px;
  font-size: 15px;
  font-weight: 700;
}
.section-title:first-child {
  margin-top: 0;
}
.info-card {
  border: 1px solid #e5e5ea;
  border-radius: 12px;
  padding: 4px 0;
  margin-bottom: 8px;
}
.info-row {
  display: flex;
  align-items: center;
  padding: 10px 16px;
  gap: 12px;
}
.info-row + .info-row {
  border-top: 1px solid #f2f2f7;
}
.info-label {
  font-size: 13px;
  color: #86868b;
  width: 100px;
  flex-shrink: 0;
}
.info-value {
  flex: 1;
  font-size: 14px;
  font-weight: 600;
}
.info-link {
  flex: 1;
  font-size: 13px;
  color: #007aff;
  word-break: break-all;
}
.mono {
  font-family: 'SF Mono', Menlo, monospace;
}
.hint {
  font-size: 12px;
  color: #8a8d93;
}
.code-block {
  background: #1d1d1f;
  color: #f5f5f7;
  border-radius: 10px;
  padding: 14px 18px;
  font-family: 'SF Mono', Menlo, monospace;
  font-size: 12px;
  line-height: 1.6;
  display: flex;
  align-items: flex-start;
  gap: 12px;
  overflow-x: auto;
}
.code-block code,
.code-block pre {
  flex: 1;
  margin: 0;
  white-space: pre-wrap;
  word-break: break-word;
}
.param-block {
  background: #f5f5f7;
  border-radius: 10px;
  padding: 16px;
}
</style>
