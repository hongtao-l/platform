<template>
  <div class="product-config-editor">
    <div class="main-layout">
      <aside class="section-nav">
        <div
          v-for="menu in menus"
          :key="menu.key"
          class="menu-item"
          :class="{ 'is-active': activeSection === menu.key }"
          @click="activeSection = menu.key"
        >
          <div class="menu-label">{{ menu.label }}</div>
          <div class="menu-desc">{{ menu.desc }}</div>
        </div>
      </aside>

      <section class="section-content">
        <template v-if="activeSection === 'network'">
          <div class="section-title">通讯方式<span class="section-desc">决定设备与平台通讯的方式和协议</span></div>
          <a-form :label-col="{ flex: '100px' }">
            <a-form-item label="通讯方式">
              <a-checkbox-group v-model:value="config.commModes" :options="commModeOptions" @change="syncPairing" />
            </a-form-item>
          </a-form>

          <template v-if="config.commModes.length">
            <a-divider />
            <div class="section-title">配网方式<span class="section-desc">自定义配置在APP端应用的配网方式</span></div>
            <a-tabs v-model:active-key="activeCommMode" :items="commTabItems">
              <template #contentRender="{ item }">
                <div v-if="supportsPairing(Number(item.key))" class="pairing-panel">
                  <a-form v-if="config.pairing[item.key]" :label-col="{ flex: '120px' }">
                    <a-form-item label="配网方式">
                      <a-checkbox-group
                        v-model:value="config.pairing[item.key].configModes"
                        :options="configModeOptionsForMode(item.key)"
                        @change="syncConfigModes(item.key)"
                      />
                    </a-form-item>
                    <a-form-item label="默认配网方式">
                      <a-select
                        v-model:value="config.pairing[item.key].priorMode"
                        :options="priorModeOptions(item.key)"
                        placeholder="只能是已选配网方式中的一个"
                        allow-clear
                        style="width: 260px"
                      />
                    </a-form-item>
                    <a-form-item v-if="Number(item.key) === 2" label="5GHz 双频">
                      <a-radio-group v-model:value="config.pairing[item.key].dualBand">
                        <a-radio :value="1">支持</a-radio>
                        <a-radio :value="0">不支持</a-radio>
                      </a-radio-group>
                      <div class="tip">支持后可搜索到 5GHz 频段的 Wi-Fi</div>
                    </a-form-item>
                  </a-form>
                  <a-empty v-else description="暂无配网配置" />
                </div>
                <a-empty v-else description="该通讯方式无需配置配网方式" />
              </template>
            </a-tabs>
          </template>

          <a-divider />
          <div class="steps-layout">
            <div class="steps-main">
              <div class="section-title">配网步骤</div>
              <div class="network-steps">
                <div
                  v-for="(step, index) in config.networkSteps"
                  :key="index"
                  class="network-step-card"
                  :class="{ 'is-active': previewStepIndex === index }"
                  @click="previewStepIndex = index"
                >
                  <div class="network-step-head">
                    <span class="step-index">步骤 {{ index + 1 }}</span>
                    <a-input
                      v-model:value="step.title"
                      :maxlength="50"
                      placeholder="步骤标题，如：请先给设备通电"
                      class="step-title"
                    />
                    <a-button type="link" danger size="small" @click.stop="removeNetworkStep(index)">删除</a-button>
                  </div>
                  <div class="network-step-body">
                    <div class="step-media">
                      <div class="field-label">配图 / 视频 <InfoCircleOutlined /></div>
                      <uploadDragOnceFile
                        v-model="step.mediaUrl"
                        accept="image/*,video/*"
                        label="上传配图 / GIF / 视频"
                      />
                    </div>
                    <div class="step-text">
                      <div class="step-textarea-with-lang">
                        <a-textarea
                          v-model:value="step.textZh"
                          :rows="3"
                          :maxlength="255"
                          placeholder="配网引导文案（中文）"
                        />
                        <a-tooltip title="配置多语言文案">
                          <a-button
                            type="text"
                            size="small"
                            class="step-lang-btn"
                            @click.stop="openNetworkI18n(index)"
                          >
                            <template #icon><GlobalOutlined /></template>
                          </a-button>
                        </a-tooltip>
                      </div>
                      <div class="step-hint">中文、英文为必填，其余语言可选</div>
                      <a-textarea
                        v-model:value="step.textEn"
                        :rows="2"
                        :maxlength="255"
                        placeholder="配网引导文案（英文）"
                      />
                    </div>
                  </div>
                </div>
                <a-button type="dashed" block @click="addNetworkStep">+ 添加步骤</a-button>
              </div>
            </div>
            <aside class="preview-panel">
              <div class="preview-title">APP 效果预览</div>
              <div class="phone-frame">
                <div class="phone-head">
                  <LeftOutlined />
                  <span>添加设备</span>
                </div>
                <div class="phone-body">
                  <template v-if="previewStep">
                    <video
                      v-if="previewStep.mediaUrl && isVideoUrl(previewStep.mediaUrl)"
                      :src="previewStep.mediaUrl"
                      class="preview-media"
                      controls
                    />
                    <img
                      v-else-if="previewStep.mediaUrl"
                      :src="previewStep.mediaUrl"
                      class="preview-media"
                    />
                    <div v-else class="preview-placeholder">步骤配图</div>
                    <div class="preview-step-text">{{ previewStep.textZh || '配网引导文案会展示在这里' }}</div>
                  </template>
                  <a-empty v-else description="暂无配网步骤" />
                </div>
                <div class="phone-footer">
                  <div class="step-dots">
                    <span
                      v-for="(step, index) in config.networkSteps"
                      :key="index"
                      class="step-dot"
                      :class="{ active: index === previewStepIndex }"
                    />
                  </div>
                  <a-button
                    type="primary"
                    block
                    :disabled="!config.networkSteps.length"
                    @click="nextPreviewStep"
                  >
                    下一步
                  </a-button>
                </div>
              </div>
              <div class="preview-note">示例效果，实际以 APP 内展示为准</div>
            </aside>
          </div>
        </template>

        <template v-else>
          <div class="section-title">安装指引</div>
          <a-alert
            type="info"
            show-icon
            class="guide-alert"
            title="安装指引会在 APP 设备激活页面展示，请确保文案准确且配图清晰。"
          />
          <div class="guide-layout">
            <aside class="guide-step-list">
              <div class="guide-list-head">
                <span>指引步骤</span>
                <a-button type="primary" shape="circle" size="small" @click="addGuideStep">
                  <template #icon><PlusOutlined /></template>
                </a-button>
              </div>
              <div
                v-for="(step, index) in config.installGuideSteps"
                :key="index"
                class="guide-step-item"
                :class="{ 'is-active': guideStepIndex === index }"
                @click="guideStepIndex = index"
              >
                <span>步骤{{ index + 1 }}</span>
                <span class="guide-step-actions">
                  <a-button type="text" size="small" :disabled="index === 0" @click.stop="moveGuideStep(index, -1)">
                    <template #icon><ArrowUpOutlined /></template>
                  </a-button>
                  <a-button
                    type="text"
                    size="small"
                    :disabled="index === config.installGuideSteps.length - 1"
                    @click.stop="moveGuideStep(index, 1)"
                  >
                    <template #icon><ArrowDownOutlined /></template>
                  </a-button>
                  <a-button type="text" size="small" danger @click.stop="removeGuideStep(index)">
                    <template #icon><CloseOutlined /></template>
                  </a-button>
                </span>
              </div>
              <a-empty v-if="!config.installGuideSteps.length" description="暂无安装步骤" />
            </aside>

            <div class="guide-main">
              <div v-if="guideStep" class="guide-form-card">
                <a-form :label-col="{ flex: '130px' }">
                  <a-form-item label="步骤标题" required>
                    <a-input v-model:value="guideStep.title" :maxlength="50" placeholder="请输入步骤标题" />
                  </a-form-item>
                  <a-form-item label="安装指引配图 / 视频" required>
                    <uploadDragOnceFile
                      v-model="guideStep.mediaUrl"
                      accept="image/*,video/*"
                      label="点击或拖拽上传（图片 / GIF / 视频）"
                    />
                  </a-form-item>
                  <a-form-item label="安装指引文案" required>
                    <div class="step-textarea-with-lang">
                      <a-textarea
                        v-model:value="guideStep.textZh"
                        :rows="3"
                        :maxlength="255"
                        placeholder="请输入安装指引文案"
                      />
                      <a-tooltip title="配置多语言文案">
                        <a-button
                          type="text"
                          size="small"
                          class="step-lang-btn"
                          @click.stop="openGuideI18n(guideStepIndex)"
                        >
                          <template #icon><GlobalOutlined /></template>
                        </a-button>
                      </a-tooltip>
                    </div>
                    <div class="step-hint">中文、英文为必填，其余语言可选</div>
                    <a-textarea
                      v-model:value="guideStep.textEn"
                      :rows="2"
                      :maxlength="255"
                      placeholder="请输入英文安装指引文案"
                      class="guide-text-en"
                    />
                  </a-form-item>
                </a-form>
              </div>
              <a-empty v-else description="请先添加安装步骤" />
            </div>

            <aside class="preview-panel">
              <div class="preview-title">APP 预览</div>
              <div class="phone-frame">
                <div class="phone-head">
                  <LeftOutlined />
                  <span>设备激活</span>
                </div>
                <div class="phone-body">
                  <template v-if="guideStep">
                    <div class="preview-step-count">
                      第 {{ guideStepIndex + 1 }} 步 / 共 {{ config.installGuideSteps.length }} 步
                    </div>
                    <video
                      v-if="guideStep.mediaUrl && isVideoUrl(guideStep.mediaUrl)"
                      :src="guideStep.mediaUrl"
                      class="preview-media"
                      controls
                    />
                    <img v-else-if="guideStep.mediaUrl" :src="guideStep.mediaUrl" class="preview-media" />
                    <div v-else class="preview-placeholder">未上传配图</div>
                    <div class="preview-step-title">{{ guideStep.title || '步骤标题' }}</div>
                    <div class="preview-step-text">{{ guideStep.textZh || '安装指引文案将在这里展示' }}</div>
                  </template>
                  <a-empty v-else description="暂无安装步骤" />
                </div>
                <div class="phone-footer">
                  <div class="step-dots">
                    <span
                      v-for="(step, index) in config.installGuideSteps"
                      :key="index"
                      class="step-dot"
                      :class="{ active: index === guideStepIndex }"
                    />
                  </div>
                  <a-button
                    type="primary"
                    block
                    :disabled="!config.installGuideSteps.length"
                    @click="nextGuideStep"
                  >
                    下一步
                  </a-button>
                </div>
              </div>
              <div class="preview-note">预览仅示意 APP 内的展示效果，实际以客户端为准</div>
            </aside>
          </div>
        </template>
      </section>
    </div>

    <MultiLangDialog
      v-model="i18nVisible"
      :i18n-data="i18nData"
      :preview-text="i18nPreviewText"
      @confirm="onI18nConfirm"
    />
  </div>
</template>

<script>
const COMM_MODE_OPTIONS = [
  { value: 1, label: '有线' },
  { value: 2, label: 'WIFI' },
  { value: 8, label: '移动网络' },
  { value: 256, label: '蓝牙' }
]

const CONFIG_MODE_OPTIONS = [
  { value: 1, label: 'AP 热点' },
  { value: 2, label: '声音配网' },
  { value: 4, label: 'SmartLink' },
  { value: 8, label: '摄像头扫码' },
  { value: 16, label: '局域网发现' },
  { value: 32, label: '扫描机身二维码' },
  { value: 256, label: '蓝牙' }
]

// 各通讯方式可选的配网方式（按原型图写死）
const PAIRING_CONFIG_MODES = {
  1: [32, 8],
  2: [1, 2, 4, 8, 16, 32, 256],
  8: [32, 8],
  256: [256, 32]
}

const PAIRING_COMM_MODES = [1, 2, 8, 256]

function configModeOptionsFor(mode) {
  const allowed = PAIRING_CONFIG_MODES[Number(mode)] || []
  return CONFIG_MODE_OPTIONS.filter(option => allowed.includes(option.value))
}

function commModeLabel(value) {
  return COMM_MODE_OPTIONS.find(item => item.value === Number(value))?.label || String(value)
}

function configModeLabel(value) {
  return CONFIG_MODE_OPTIONS.find(item => item.value === Number(value))?.label || String(value)
}

export function defaultProductConfig() {
  return {
    commModes: [],
    pairing: {},
    networkSteps: [],
    installGuideSteps: []
  }
}

function normalizeI18n(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {}
  const result = {}
  Object.entries(value).forEach(([key, text]) => {
    if (key === '1' || key === '2') return
    if (typeof text === 'string' && text.trim()) result[key] = text
  })
  return result
}

function normalizeSteps(list) {
  if (!Array.isArray(list)) return []
  return list
    .filter(item => item && typeof item === 'object')
    .map(item => ({
      title: typeof item.title === 'string' ? item.title : '',
      mediaType: item.mediaType === 'video' ? 'video' : 'image',
      mediaUrl: typeof item.mediaUrl === 'string' ? item.mediaUrl : '',
      textZh: typeof item.textZh === 'string' ? item.textZh : '',
      textEn: typeof item.textEn === 'string' ? item.textEn : '',
      textI18n: normalizeI18n(item.textI18n)
    }))
}

export function parseProductConfig(raw) {
  const base = defaultProductConfig()
  if (!raw) return base
  let value
  try {
    value = typeof raw === 'string' ? JSON.parse(raw) : raw
  } catch (e) {
    return base
  }
  if (!value || typeof value !== 'object' || Array.isArray(value)) return base

  const commModes = Array.isArray(value.commModes)
    ? [...new Set(value.commModes.map(Number).filter(item => COMM_MODE_OPTIONS.some(option => option.value === item)))]
    : []
  const config = {
    commModes,
    pairing: {},
    networkSteps: normalizeSteps(value.networkSteps),
    installGuideSteps: normalizeSteps(value.installGuideSteps)
  }
  if (value.pairing && typeof value.pairing === 'object' && !Array.isArray(value.pairing)) {
    Object.entries(value.pairing).forEach(([mode, item]) => {
      if (!item || typeof item !== 'object') return
      const allowedModes = configModeOptionsFor(mode).map(option => option.value)
      const configModes = Array.isArray(item.configModes)
        ? [...new Set(item.configModes.map(Number).filter(modeValue => allowedModes.includes(modeValue)))]
        : []
      const priorMode = configModes.includes(Number(item.priorMode)) ? Number(item.priorMode) : null
      config.pairing[mode] = {
        configModes,
        priorMode,
        dualBand: Number(item.dualBand) === 1 ? 1 : 0
      }
    })
  }
  return config
}

export function hasProductConfigContent(config) {
  if (!config) return false
  return Boolean(
    config.commModes?.length ||
    Object.keys(config.pairing || {}).length ||
    config.networkSteps?.length ||
    config.installGuideSteps?.length
  )
}

export function validateProductConfig(config) {
  const validateSteps = (steps, label) => {
    for (let i = 0; i < (steps?.length || 0); i++) {
      const step = steps[i]
      if (!step.title?.trim()) return `${label}第 ${i + 1} 步请填写步骤标题`
      if (!step.textZh?.trim()) return `${label}第 ${i + 1} 步请填写中文引导文案`
      if (!step.textEn?.trim()) return `${label}第 ${i + 1} 步请填写英文引导文案`
    }
    return ''
  }
  return validateSteps(config?.networkSteps, '配网步骤') || validateSteps(config?.installGuideSteps, '安装指引')
}
</script>

<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import {
  ArrowDownOutlined,
  ArrowUpOutlined,
  CloseOutlined,
  GlobalOutlined,
  InfoCircleOutlined,
  LeftOutlined,
  PlusOutlined
} from '@antdv-next/icons'
import uploadDragOnceFile from '@/components/upload/uploadDragOnceFile.vue'
import MultiLangDialog from '@/views/algorithm/components/MultiLangDialog.vue'

const props = defineProps({
  config: { type: Object, required: true }
})

const commModeOptions = COMM_MODE_OPTIONS
const configModeOptionsForMode = configModeOptionsFor

const menus = [
  { key: 'network', label: '配网信息', desc: '联网方式、配网方式与配网步骤' },
  { key: 'guide', label: '安装指引', desc: '引导用户完成安装与激活' }
]

const activeSection = ref('network')
const activeCommMode = ref('')
const previewStepIndex = ref(0)
const guideStepIndex = ref(0)

const commTabItems = computed(() =>
  props.config.commModes.map(mode => ({ key: String(mode), label: commModeLabel(mode) }))
)
const previewStep = computed(() => props.config.networkSteps[previewStepIndex.value] || null)
const guideStep = computed(() => props.config.installGuideSteps[guideStepIndex.value] || null)

const i18nVisible = ref(false)
const i18nSource = ref('')
const i18nStepIndex = ref(-1)
const i18nData = ref({})
const i18nPreviewText = ref('')

function openNetworkI18n(index) {
  const step = props.config.networkSteps[index]
  if (!step) return
  i18nSource.value = 'network'
  i18nStepIndex.value = index
  i18nPreviewText.value = step.textZh || ''
  i18nData.value = {
    ...(step.textI18n || {}),
    ...(step.textEn ? { '2': step.textEn } : {})
  }
  i18nVisible.value = true
}

function openGuideI18n(index) {
  const step = props.config.installGuideSteps[index]
  if (!step) return
  i18nSource.value = 'guide'
  i18nStepIndex.value = index
  i18nPreviewText.value = step.textZh || ''
  i18nData.value = {
    ...(step.textI18n || {}),
    ...(step.textEn ? { '2': step.textEn } : {})
  }
  i18nVisible.value = true
}

function onI18nConfirm(data) {
  const list = i18nSource.value === 'guide'
    ? props.config.installGuideSteps
    : props.config.networkSteps
  const step = list[i18nStepIndex.value]
  if (!step) return
  const next = {}
  Object.entries(data || {}).forEach(([key, value]) => {
    if (key === '1' || key === '2') return
    if (typeof value === 'string' && value.trim()) next[key] = value
  })
  step.textEn = typeof data?.['2'] === 'string' ? data['2'] : ''
  if (Object.keys(next).length) {
    step.textI18n = next
  } else {
    delete step.textI18n
  }
  i18nVisible.value = false
}

onMounted(syncPairing)
watch(() => props.config, () => {
  previewStepIndex.value = 0
  guideStepIndex.value = 0
  syncPairing()
})
watch(() => props.config.commModes, () => syncPairing(), { deep: true })
watch(activeCommMode, key => {
  if (key && !props.config.pairing[key]) {
    props.config.pairing[key] = { configModes: [], priorMode: null, dualBand: 0 }
  }
})

function isVideoUrl(url) {
  return /\.(mp4|mov|webm|ogg)(\?|$)/i.test(url || '')
}

function addNetworkStep() {
  props.config.networkSteps.push({ title: '', mediaType: 'image', mediaUrl: '', textZh: '', textEn: '', textI18n: {} })
  previewStepIndex.value = props.config.networkSteps.length - 1
}

function removeNetworkStep(index) {
  props.config.networkSteps.splice(index, 1)
  if (previewStepIndex.value >= props.config.networkSteps.length) {
    previewStepIndex.value = Math.max(props.config.networkSteps.length - 1, 0)
  }
}

function nextPreviewStep() {
  const length = props.config.networkSteps.length
  if (!length) return
  previewStepIndex.value = (previewStepIndex.value + 1) % length
}

function addGuideStep() {
  props.config.installGuideSteps.push({ title: '', mediaType: 'image', mediaUrl: '', textZh: '', textEn: '', textI18n: {} })
  guideStepIndex.value = props.config.installGuideSteps.length - 1
}

function removeGuideStep(index) {
  props.config.installGuideSteps.splice(index, 1)
  if (guideStepIndex.value >= props.config.installGuideSteps.length) {
    guideStepIndex.value = Math.max(props.config.installGuideSteps.length - 1, 0)
  }
}

function moveGuideStep(index, offset) {
  const list = props.config.installGuideSteps
  const target = index + offset
  if (target < 0 || target >= list.length) return
  const [item] = list.splice(index, 1)
  list.splice(target, 0, item)
  guideStepIndex.value = target
}

function nextGuideStep() {
  const length = props.config.installGuideSteps.length
  if (!length) return
  guideStepIndex.value = (guideStepIndex.value + 1) % length
}

function supportsPairing(mode) {
  return PAIRING_COMM_MODES.includes(Number(mode))
}

function syncPairing(modes) {
  const commModes = Array.isArray(modes) ? modes : props.config.commModes
  if (Array.isArray(modes)) {
    props.config.commModes = modes
  }
  const next = {}
  commModes.forEach(mode => {
    const key = String(mode)
    next[key] = props.config.pairing[key] || { configModes: [], priorMode: null, dualBand: 0 }
  })
  props.config.pairing = next
  if (!next[activeCommMode.value]) {
    activeCommMode.value = String(commModes[0] || '')
  }
}

function syncConfigModes(modeKey) {
  const pairing = props.config.pairing[modeKey]
  if (!pairing) return
  const allowed = configModeOptionsForMode(modeKey).map(option => option.value)
  pairing.configModes = (pairing.configModes || []).filter(value => allowed.includes(value))
  syncPriorMode(modeKey)
}

function syncPriorMode(modeKey) {
  const pairing = props.config.pairing[modeKey]
  if (!pairing) return
  if (!pairing.configModes.includes(pairing.priorMode)) {
    pairing.priorMode = null
  }
}

function priorModeOptions(modeKey) {
  const pairing = props.config.pairing[modeKey]
  return (pairing?.configModes || []).map(value => ({ value, label: configModeLabel(value) }))
}
</script>

<style scoped>
.main-layout {
  display: flex;
  gap: 16px;
  align-items: flex-start;
}
.section-nav {
  width: 200px;
  flex: 0 0 200px;
  border: 1px solid #eef2f7;
  border-radius: 12px;
  padding: 6px;
  background: linear-gradient(180deg, #fbfdff 0%, #ffffff 100%);
}
.menu-item {
  padding: 12px 14px;
  border-radius: 8px;
  border-left: 3px solid transparent;
  cursor: pointer;
  transition: background 0.15s, border-color 0.15s;
}
.menu-item:hover {
  background: #f5f9ff;
}
.menu-item.is-active {
  background: #eef6ff;
  border-left-color: #1677ff;
}
.menu-item.is-active .menu-label {
  color: #1677ff;
  font-weight: 600;
}
.menu-label {
  font-size: 13px;
  color: #303133;
}
.menu-desc {
  margin-top: 4px;
  font-size: 11px;
  color: #94a3b8;
}
.section-content {
  flex: 1;
  min-width: 0;
}
.section-title {
  display: flex;
  align-items: center;
  font-size: 13px;
  font-weight: 600;
  color: #0f172a;
  margin-bottom: 12px;
}
.section-title::before {
  content: '';
  width: 3px;
  height: 12px;
  margin-right: 8px;
  border-radius: 2px;
  background: #1677ff;
}
.section-desc {
  margin-left: 8px;
  font-size: 11px;
  font-weight: 400;
  color: #94a3b8;
}
.inline-tip {
  margin-left: 8px;
  font-size: 11px;
  color: #94a3b8;
}
.tip {
  font-size: 11px;
  color: #94a3b8;
  line-height: 1.6;
}
.mb-12 {
  margin-bottom: 12px;
}
.pairing-panel {
  padding-top: 4px;
}
.steps-layout {
  display: flex;
  gap: 16px;
  align-items: flex-start;
}
.steps-main {
  flex: 1;
  min-width: 0;
}
.network-steps {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.network-step-card {
  border: 1px solid #e8edf5;
  border-radius: 10px;
  padding: 12px 14px;
  background: #fff;
  box-shadow: 0 1px 2px rgba(15, 23, 42, 0.03);
  cursor: pointer;
  transition: border-color 0.15s, box-shadow 0.15s, background 0.15s;
}
.network-step-card:hover {
  border-color: #bcd7ff;
}
.network-step-card.is-active {
  border-color: #91caff;
  background: #f8fbff;
  box-shadow: 0 0 0 3px rgba(22, 119, 255, 0.06);
}
.network-step-head {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 10px;
}
.step-index {
  display: inline-flex;
  align-items: center;
  height: 22px;
  padding: 0 8px;
  border-radius: 11px;
  background: #eef6ff;
  font-size: 12px;
  font-weight: 600;
  color: #1677ff;
  white-space: nowrap;
}
.step-title {
  flex: 1;
}
.network-step-body {
  display: flex;
  gap: 12px;
  align-items: flex-start;
}
.step-media {
  width: 200px;
  flex: 0 0 200px;
}
.field-label {
  margin-bottom: 6px;
  font-size: 12px;
  color: #475569;
}
.step-text {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.step-textarea-with-lang {
  position: relative;
}
.step-textarea-with-lang :deep(textarea) {
  padding-right: 36px;
}
.step-lang-btn {
  position: absolute;
  top: 4px;
  right: 4px;
  color: #64748b;
}
.step-hint {
  font-size: 11px;
  color: #94a3b8;
}
.guide-alert {
  margin-bottom: 12px;
}
.guide-layout {
  display: flex;
  gap: 16px;
  align-items: flex-start;
}
.guide-step-list {
  width: 190px;
  flex: 0 0 190px;
  border: 1px solid #eef2f7;
  border-radius: 12px;
  padding: 10px;
  background: #fbfdff;
}
.guide-list-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 10px;
  font-size: 12px;
  font-weight: 600;
  color: #0f172a;
}
.guide-step-item {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 9px 10px;
  border: 1px solid transparent;
  border-radius: 8px;
  cursor: pointer;
  font-size: 12px;
  color: #475569;
  transition: background 0.15s, border-color 0.15s, color 0.15s;
}
.guide-step-item:hover {
  background: #f5f9ff;
}
.guide-step-item.is-active {
  background: #eef6ff;
  border-color: #d6e8ff;
  color: #1677ff;
  font-weight: 600;
}
.guide-step-actions {
  margin-left: auto;
  display: flex;
}
.guide-step-actions :deep(.ant-btn) {
  height: 20px;
  padding: 0 4px;
}
.guide-main {
  flex: 1;
  min-width: 0;
}
.guide-form-card {
  border: 1px solid #eef2f7;
  border-radius: 10px;
  padding: 16px 18px;
  background: #fff;
  box-shadow: 0 1px 2px rgba(15, 23, 42, 0.03);
}
.guide-text-en {
  margin-top: 6px;
}
.preview-step-count {
  margin-bottom: 10px;
  font-size: 12px;
  color: #64748b;
}
.preview-panel {
  width: 280px;
  flex: 0 0 280px;
}
.preview-title {
  font-size: 13px;
  font-weight: 600;
  color: #0f172a;
  margin-bottom: 12px;
}
.phone-frame {
  border: 6px solid #1e293b;
  border-radius: 28px;
  overflow: hidden;
  background: #fff;
  min-height: 440px;
  display: flex;
  flex-direction: column;
  box-shadow: 0 8px 24px rgba(15, 23, 42, 0.08);
}
.phone-head {
  display: flex;
  align-items: center;
  gap: 6px;
  height: 44px;
  padding: 0 14px;
  background: #fff;
  border-bottom: 1px solid #f1f5f9;
  font-size: 13px;
  font-weight: 600;
  color: #0f172a;
}
.phone-body {
  flex: 1;
  padding: 18px 16px;
  background: #fff;
}
.preview-media {
  width: 100%;
  height: 160px;
  object-fit: cover;
  border-radius: 10px;
  background: #f1f5f9;
}
.preview-placeholder {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 160px;
  border: 1px dashed #dbe3ef;
  border-radius: 10px;
  background: #f8fafc;
  color: #94a3b8;
  font-size: 12px;
}
.preview-step-title {
  margin-top: 14px;
  font-size: 13px;
  font-weight: 600;
  color: #0f172a;
}
.preview-step-text {
  margin-top: 6px;
  font-size: 12px;
  color: #64748b;
  line-height: 1.6;
}
.phone-footer {
  padding: 12px 16px 16px;
  border-top: 1px solid #f1f5f9;
  background: #fff;
}
.step-dots {
  display: flex;
  justify-content: center;
  gap: 4px;
  margin-bottom: 10px;
}
.step-dot {
  width: 6px;
  height: 3px;
  border-radius: 2px;
  background: #e2e8f0;
  transition: width 0.15s, background 0.15s;
}
.step-dot.active {
  width: 16px;
  background: #1677ff;
}
.preview-note {
  margin-top: 10px;
  text-align: center;
  font-size: 11px;
  color: #94a3b8;
  line-height: 1.6;
}
.section-content :deep(.ant-form-item) {
  margin-bottom: 14px;
}
.section-content :deep(.ant-form-item-label > label) {
  font-size: 12px;
  color: #475569;
}
.section-content :deep(.ant-tabs-tab) {
  font-size: 12px;
}
.step-media :deep(.ant-upload-drag) {
  padding: 14px 0;
  background: #fafcff;
  border-radius: 8px;
}
.step-media :deep(.drag-upload__icon) {
  font-size: 24px;
  margin-bottom: 4px;
}
.step-media :deep(.drag-upload__text) {
  font-size: 12px;
  font-weight: 500;
}
.guide-form-card :deep(.ant-upload-drag) {
  padding: 18px 0;
  background: #fafcff;
  border-radius: 10px;
}
.guide-form-card :deep(.drag-upload__icon) {
  font-size: 28px;
}
</style>
