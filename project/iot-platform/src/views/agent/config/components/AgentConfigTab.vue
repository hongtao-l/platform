<template>
  <div class="agent-config-tab">
    <div class="config-layout">
      <!-- Left anchor sidebar -->
      <div class="anchor-sidebar">
        <a-anchor
          :offset-top="80"
          :items="anchorItems"
          :get-container="getAnchorContainer"
          class="config-anchor"
        />
      </div>

      <!-- Right form area -->
      <div class="config-form-area">
        <div id="section-basic" class="form-section">
          <h3 class="section-title">基础信息</h3>
          <a-form :model="form" :label-col="{ flex: '100px' }" layout="horizontal">
            <a-form-item label="Agent 名称" name="name" required>
              <a-input
                :value="form.name"
                :maxlength="30"
                show-count
                placeholder="请输入 Agent 名称"
                @input="(e) => updateForm('name', e.target.value)"
              />
            </a-form-item>
            <a-form-item label="描述">
              <a-textarea
                :value="form.description"
                :rows="3"
                :maxlength="200"
                show-count
                placeholder="请输入描述"
                @input="(e) => updateForm('description', e.target.value)"
              />
            </a-form-item>
          </a-form>
        </div>

        <div id="section-capture" class="form-section">
          <h3 class="section-title">抓图策略</h3>
          <a-form :label-col="{ flex: '120px' }" layout="horizontal">
            <a-form-item label="抓图模式">
              <a-radio-group
                :value="form.captureMode"
                :options="captureModeOptions"
                @change="(e) => updateForm('captureMode', e.target.value)"
              />
            </a-form-item>

            <a-form-item
              v-if="form.captureMode === 'event' || form.captureMode === 'mixed'"
              label="触发事件类型"
            >
              <div class="capture-event-type">
                <a-radio-group
                  :value="form.captureEventMode"
                  :options="captureEventModeOptions"
                  @change="(e) => updateForm('captureEventMode', e.target.value)"
                />

                <p v-if="form.captureEventMode === 'all'" class="toggle-desc">
                  设备上报的全部事件均触发抓图
                </p>

                <div v-else class="event-pills">
                  <a-checkbox-group
                    :value="form.captureEventTypes"
                    :options="triggerEventCheckboxOptions"
                    @change="(val) => updateForm('captureEventTypes', val)"
                  />
                  <a-empty v-if="triggerEventOptions.length === 0" description="暂无触发事件，请先在触发事件管理中添加" />
                </div>
              </div>
            </a-form-item>

            <a-form-item
              v-if="form.captureMode === 'event' || form.captureMode === 'mixed'"
              label="触发事件间隔"
            >
              <a-input-number
                :value="form.eventInterval"
                :min="1"
                :max="3600"
                style="width: 200px"
                @change="(val) => updateForm('eventInterval', val)"
              />
              <span class="form-tip">秒（每次触发事件间隔多少秒进行图片识别）</span>
            </a-form-item>

            <a-form-item
              v-if="form.captureMode === 'timer' || form.captureMode === 'mixed'"
              label="定时抓图间隔"
            >
              <a-input-number
                :value="form.timerInterval"
                :min="1"
                :max="3600"
                style="width: 200px"
                @change="(val) => updateForm('timerInterval', val)"
              />
              <span class="form-tip">秒</span>
            </a-form-item>

            <a-form-item label="每日抓图上限">
              <a-input-number
                :value="form.captureNum"
                :min="1"
                style="width: 200px"
                @change="(val) => updateForm('captureNum', val)"
              />
              <span class="form-tip">张/天</span>
            </a-form-item>
          </a-form>
        </div>

        <div id="section-event" class="form-section">
          <div class="section-title-row">
            <h3 class="section-title no-border">事件识别</h3>
            <a-switch
              :checked="form.eventEnabled"
              @change="(val) => updateForm('eventEnabled', val)"
            />
          </div>
          <a-form :label-col="{ flex: '120px' }" layout="horizontal">
            <div v-if="!form.eventEnabled" class="event-disabled-tip">
              <div class="tip-content">
                <InfoCircleOutlined class="tip-icon" />
                <span>关闭事件识别后，抓图将不做AI分析处理</span>
              </div>
              <a-button type="primary" @click="updateForm('eventEnabled', true)"><template #icon><SettingOutlined /></template>开启事件识别</a-button>
            </div>

            <template v-if="form.eventEnabled">
              <a-form-item label="事件配置">
                <a-radio-group
                  :value="form.recogEventMode"
                  :options="recogEventModeOptions"
                  @change="(e) => updateForm('recogEventMode', e.target.value)"
                />
              </a-form-item>

              <a-form-item v-if="form.recogEventMode === 'specified'" label="指定事件">
                <div class="event-select-box">
                  <div class="event-tags">
                    <a-tag
                      v-for="id in form.recogEvents"
                      :key="id"
                      closable
                      @close="removeRecogEvent(id)"
                    >
                      {{ recogEventNameMap[id] || id }}
                    </a-tag>
                    <span v-if="!form.recogEvents || form.recogEvents.length === 0" class="event-empty">
                      未选择事件
                    </span>
                  </div>
                  <a-button @click="openEventDrawer">选择事件</a-button>
                </div>
              </a-form-item>

              <div v-else class="custom-event-list">
                <a-button type="dashed" block :disabled="customEventList.length >= 10" @click="addCustomEvent">
                  <template #icon><PlusOutlined /></template>添加默认事件
                </a-button>

                <div
                  v-for="(item, idx) in customEventList"
                  :key="item.EventID"
                  class="custom-event-card"
                >
                  <div class="custom-event-head">
                    <span class="custom-event-title">事件 {{ item.EventID }}</span>
                    <a-button type="text" danger size="small" @click="removeCustomEvent(idx)">
                      <template #icon><DeleteOutlined /></template>删除
                    </a-button>
                  </div>

                  <a-form-item label="事件ID">
                    <span class="custom-event-id">{{ item.EventID }}</span>
                  </a-form-item>

                  <a-form-item label="事件名称">
                    <a-space-compact style="width: 100%">
                      <a-input
                        :value="item.I18nName?.['1'] || ''"
                        placeholder="请输入事件名称"
                        @input="(e) => updateCustomEventI18n(idx, 'I18nName', '1', e.target.value)"
                      />
                      <a-button @click="openCustomI18n(idx, 'I18nName')"><GlobalOutlined /></a-button>
                    </a-space-compact>
                  </a-form-item>

                  <a-form-item label="事件描述">
                    <a-space-compact style="width: 100%">
                      <a-input
                        :value="item.I18nDesc?.['1'] || ''"
                        placeholder="请输入事件描述"
                        @input="(e) => updateCustomEventI18n(idx, 'I18nDesc', '1', e.target.value)"
                      />
                      <a-button @click="openCustomI18n(idx, 'I18nDesc')"><GlobalOutlined /></a-button>
                    </a-space-compact>
                  </a-form-item>
                </div>
              </div>

              <a-form-item label="temperature">
                <div style="display: flex; align-items: center; gap: 8px; width: 320px">
                  <a-slider
                    :value="form.eventTemperature"
                    :min="0"
                    :max="1"
                    :step="0.05"
                    style="flex: 1"
                    @change="(val) => updateForm('eventTemperature', val)"
                  />
                  <a-tooltip title="控制输出随机性，建议低值（0.1~0.3）确保结构化输出准确性" placement="top">
                    <QuestionCircleOutlined class="temp-tip-icon" />
                  </a-tooltip>
                  <span style="width: 40px; text-align: right">{{ form.eventTemperature }}</span>
                </div>
              </a-form-item>

              <a-form-item label="系统提示词">
                <div class="prompt-textarea-wrap">
                  <a-textarea
                    :value="form.eventPrompt"
                    :rows="4"
                    :maxlength="6000"
                    show-count
                    placeholder="请输入系统提示词"
                    @input="(e) => updateForm('eventPrompt', e.target.value)"
                  />
                  <div class="variable-box">
                    支持变量：<code>${device_name}</code>设备名、<code>${scene_type}</code>场景类型、<code>${event_type}</code>事件类型、<code>${timestamp}</code>时间戳
                  </div>
                </div>
              </a-form-item>

              <a-form-item label="输出格式提示词">
                <a-textarea
                  :value="form.eventOutputPrompt"
                  :rows="4"
                  placeholder="请输入输出格式提示词"
                  @input="(e) => updateForm('eventOutputPrompt', e.target.value)"
                />
              </a-form-item>
            </template>
          </a-form>
        </div>

        <div id="section-search" class="form-section">
          <div class="section-title-row">
            <h3 class="section-title no-border">AI 识别搜索</h3>
            <a-switch
              :checked="form.searchEnabled"
              @change="(val) => updateForm('searchEnabled', val)"
            />
          </div>
          <a-form :label-col="{ flex: '120px' }" layout="horizontal">
            <div v-if="!form.searchEnabled" class="event-disabled-tip">
              <div class="tip-content">
                <InfoCircleOutlined class="tip-icon" />
                <span>关闭后无法查询历史识别结果</span>
              </div>
              <a-button type="primary" @click="updateForm('searchEnabled', true)"><template #icon><SettingOutlined /></template>开启AI识别搜索</a-button>
            </div>

            <template v-if="form.searchEnabled">
              <a-form-item :label-col="{ flex: '0' }" class="block-label-item">
                <div class="block-label">
                  查询范围（数据保留天数）
                  <a-tooltip title="检索近N天内的历史识别结果" placement="top">
                    <QuestionCircleOutlined class="label-tip-icon" />
                  </a-tooltip>
                </div>
                <div class="block-control">
                  <a-select
                    :value="form.searchDays"
                    style="width: 200px"
                    :options="searchDaysOptions"
                    @change="(val) => updateForm('searchDays', val)"
                  />
                </div>
              </a-form-item>

              <a-form-item label="返回条数 Top-K">
                <a-input-number
                  :value="form.searchTopK"
                  :min="1"
                  :max="100"
                  style="width: 200px"
                  @change="(val) => updateForm('searchTopK', val)"
                />
              </a-form-item>

              <a-form-item label="相似度阈值">
                <div style="display: flex; align-items: center">
                  <div style="display: flex; align-items: center; gap: 8px; width: 320px">
                    <a-slider
                      :value="form.searchConfidence"
                      :min="0"
                      :max="1"
                      :step="0.01"
                      style="flex: 1"
                      @change="(val) => updateForm('searchConfidence', val)"
                    />
                    <span style="width: 50px; text-align: right">{{ form.searchConfidence }}</span>
                  </div>
                  <span class="form-tip">阈值越大，匹配要求越严格，命中结果越少</span>
                </div>
              </a-form-item>
            </template>
          </a-form>
        </div>

        <div id="section-summary" class="form-section">
          <h3 class="section-title">阶段总结</h3>
          <a-form :label-col="{ flex: '120px' }" layout="horizontal">
            <a-form-item label="启用阶段总结">
              <a-switch
                :checked="form.summaryEnabled"
                @change="handleSummaryEnabledChange"
              />
            </a-form-item>

            <div v-if="!form.summaryEnabled" class="event-disabled-tip">
              <div class="tip-content">
                <InfoCircleOutlined class="tip-icon" />
                <span>关闭后用户不会收到周期性AI报告</span>
              </div>
              <a-button type="primary" @click="handleSummaryEnabledChange(true)"><template #icon><SettingOutlined /></template>开启阶段总结</a-button>
            </div>

            <template v-if="form.summaryEnabled">
              <a-form-item label="报告类型">
                <div class="cycle-fixed">
                  <a-radio-group
                    :value="form.summaryReportType"
                    :options="summaryReportTypeOptions"
                    @change="(e) => handleSummaryReportTypeChange(e.target.value)"
                  />
                  <p class="toggle-desc">切换报告类型将自动填充对应的提示词模板，已编辑内容会被覆盖</p>
                </div>
              </a-form-item>

              <a-form-item label="总结周期">
                <div class="cycle-fixed">
                  <a-tag>日总结</a-tag>
                </div>
              </a-form-item>

              <a-form-item label="生成方式">
                <div class="cycle-fixed">
                  <a-radio-group
                    :value="form.summaryGenerateMode"
                    :options="summaryGenerateModeOptions"
                    @change="(e) => updateForm('summaryGenerateMode', e.target.value)"
                  />
                  <p v-if="form.summaryGenerateMode === 'manual'" class="toggle-desc">
                    用户手动生成，单日最多生成3次，历史未生成总结的日期，仅支持生成1次
                  </p>
                  <p v-else class="toggle-desc">
                    每日到达设定时间点自动生成一次；国内按 UTC+8、海外按 UTC 计算
                  </p>
                </div>
              </a-form-item>

              <template v-if="form.summaryGenerateMode === 'auto'">
                <a-form-item label="国内生成时间">
                  <div class="summary-time-row">
                    <a-time-picker
                      :value="form.summaryDomesticTime"
                      format="HH:mm"
                      value-format="HH:mm"
                      placeholder="选择时间"
                      :allow-clear="false"
                      style="width: 160px"
                      @change="(val) => updateForm('summaryDomesticTime', val)"
                    />
                    <span class="form-tip">UTC+8</span>
                  </div>
                </a-form-item>
                <a-form-item label="海外生成时间">
                  <div class="summary-time-row">
                    <a-time-picker
                      :value="form.summaryOverseasTime"
                      format="HH:mm"
                      value-format="HH:mm"
                      placeholder="选择时间"
                      :allow-clear="false"
                      style="width: 160px"
                      @change="(val) => updateForm('summaryOverseasTime', val)"
                    />
                    <span class="form-tip">UTC</span>
                  </div>
                </a-form-item>
              </template>

              <a-form-item label="系统提示词">
                <div class="prompt-textarea-wrap">
                  <a-textarea
                    :value="form.summaryPrompt"
                    :rows="4"
                    :maxlength="6000"
                    show-count
                    placeholder="请输入系统提示词"
                    @input="(e) => updateForm('summaryPrompt', e.target.value)"
                  />
                  <div class="variable-box">
                    支持变量：<code>${device_name}</code>设备名、<code>${scene_type}</code>场景类型、<code>${period_start}</code>周期起始时间、<code>${period_end}</code>周期结束时间
                  </div>
                </div>
              </a-form-item>

              <a-form-item label="输出提示词">
                <a-textarea
                  :value="form.summaryOutputPrompt"
                  :rows="4"
                  placeholder="请输入输出提示词"
                  @input="(e) => updateForm('summaryOutputPrompt', e.target.value)"
                />
              </a-form-item>
            </template>
          </a-form>
        </div>

        <div id="section-model" class="form-section">
          <div class="section-title-row">
            <h3 class="section-title no-border">选择模型</h3>
            <span class="required-tag">必选</span>
          </div>
          <a-alert type="info" :closable="false" show-icon class="mb-12" title="按服务区域选择模型，未勾选区域不生效" />
          <div v-if="!form.allRegions || form.allRegions.length === 0" style="color:#909399;font-size:13px;padding:12px 0;">
            暂无可选区域
          </div>
          <div v-else class="region-model-list">
            <div
              v-for="region in form.allRegions"
              :key="region.region"
              class="region-model-card"
              :class="{ 'is-active': !!getRegionModel(region) }"
            >
              <div class="region-header">
                <a-checkbox
                  :checked="!!getRegionModel(region)"
                  @change="(e) => toggleRegionModel(region, e.target.checked)"
                >
                  <span class="region-name">{{ region.name }}</span>
                </a-checkbox>
              </div>
              <div class="region-body" v-if="getRegionModel(region)">
                <a-select
                  :value="getRegionModel(region)?.ModelID"
                  placeholder="选择模型"
                  style="width: 260px"
                  :options="getRegionModelOptions(region).map((m) => ({ value: String(m.id), label: `${m.provider} / ${m.model}` }))"
                  @change="(val) => setRegionModel(region, val)"
                />
                <span class="region-usage-tip">作用于：事件识别、阶段总结</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <EventSelectDrawer
      v-model="eventDrawerVisible"
      :selected="form.recogEvents"
      @save="onEventDrawerSave"
    />

    <MultiLangDialog
      v-model="customI18nVisible"
      :i18n-data="customI18nData"
      :preview-text="customI18nPreviewText"
      @confirm="onCustomI18nConfirm"
    />
  </div>
</template>

<script setup>
import { watch, ref, computed } from 'vue'
import { InfoCircleOutlined, QuestionCircleOutlined, SettingOutlined, PlusOutlined, DeleteOutlined, GlobalOutlined } from '@antdv-next/icons'
import { getAiModelList } from '@/api/agent/models.js'
import { listAllAgentTriggerEvent } from '@/api/agent/triggerEvents.js'
import { getAlgorithmEvents } from '@/api/algorithm.js'
import EventSelectDrawer from './EventSelectDrawer.vue'
import MultiLangDialog from '@/views/algorithm/components/MultiLangDialog.vue'
import {
  RECOGNITION_AIIOT_TYPE,
  SUMMARY_REPORT_TYPE_OPTIONS,
  SUMMARY_GENERATE_MODE_OPTIONS,
  SUMMARY_REPORT_TEMPLATES,
} from '../constants.js'

const props = defineProps({
  modelValue: { type: Object, required: true },
})

const emit = defineEmits(['update:modelValue'])

const form = ref({
  name: '',
  description: '',
  captureMode: 'event',
  captureEventMode: 'all',
  captureEventTypes: [],
  timerInterval: 60,
  eventInterval: 30,
  captureNum: 1,
  eventEnabled: false,
  eventTemperature: 0.7,
  eventPrompt: '',
  eventOutputPrompt: '',
  recogEventMode: 'specified',
  recogEvents: [],
  customEventList: [],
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
})

const modelOptions = ref([])
const triggerEventOptions = ref([])
const recogEventNameMap = ref({})
const eventDrawerVisible = ref(false)

const customI18nVisible = ref(false)
const customI18nData = ref({})
const customI18nPreviewText = ref('')
const customI18nTarget = ref(null) // { idx, field }

const anchorItems = [
  { key: 'section-basic', href: '#section-basic', title: '① 基础信息' },
  { key: 'section-capture', href: '#section-capture', title: '② 抓图策略' },
  { key: 'section-event', href: '#section-event', title: '③ 事件识别' },
  { key: 'section-search', href: '#section-search', title: '④ AI搜索' },
  { key: 'section-summary', href: '#section-summary', title: '⑤ 阶段总结' },
  { key: 'section-model', href: '#section-model', title: '⑥ 选择模型' },
]

// 锚点滚动容器是右侧表单区（不是 window）
function getAnchorContainer() {
  return document.querySelector('.config-form-area') || window
}

const captureModeOptions = [
  { value: 'event', label: '事件抓图' },
  { value: 'timer', label: '定时抓图' },
  { value: 'mixed', label: '混合模式' },
]

const captureEventModeOptions = [
  { value: 'all', label: '全部' },
  { value: 'specified', label: '指定', disabled: true },
]

const recogEventModeOptions = [
  { value: 'specified', label: '指定事件' },
  { value: 'custom', label: '自定义事件' },
]

const summaryReportTypeOptions = SUMMARY_REPORT_TYPE_OPTIONS
const summaryGenerateModeOptions = SUMMARY_GENERATE_MODE_OPTIONS

const searchDaysOptions = [
  { label: '近1天', value: 1 },
  { label: '近3天', value: 3 },
  { label: '近7天', value: 7 },
  { label: '近14天', value: 14 },
  { label: '近30天', value: 30 },
]

const triggerEventCheckboxOptions = ref([])

watch(() => props.modelValue, (val) => {
  if (val && Object.keys(val).length > 0) {
    form.value = { ...form.value, ...val }
  }
}, { immediate: true, deep: true })

watch(triggerEventOptions, (list) => {
  if (!list) return
  triggerEventCheckboxOptions.value = list.map((evt) => ({
    value: evt.eventId,
    label: evt.eventName,
  }))
}, { immediate: true })

function openEventDrawer() { eventDrawerVisible.value = true }
function removeRecogEvent(id) {
  updateForm('recogEvents', (form.value.recogEvents || []).filter(v => v !== id))
}
function onEventDrawerSave(ids) {
  updateForm('recogEvents', ids)
  eventDrawerVisible.value = false
}

// 自定义事件列表（customEventList）
const CUSTOM_EVENT_ID_MIN = 400390
const CUSTOM_EVENT_ID_MAX = 400399

const customEventList = computed(() => form.value.customEventList || [])

function nextCustomEventId() {
  const used = new Set(customEventList.value.map((e) => Number(e.EventID)))
  for (let id = CUSTOM_EVENT_ID_MIN; id <= CUSTOM_EVENT_ID_MAX; id++) {
    if (!used.has(id)) return id
  }
  return null
}

function addCustomEvent() {
  const id = nextCustomEventId()
  if (id == null) return
  updateForm('customEventList', [
    ...customEventList.value,
    { EventID: id, I18nName: {}, I18nDesc: {} },
  ])
}

function removeCustomEvent(idx) {
  updateForm('customEventList', customEventList.value.filter((_, i) => i !== idx))
}

function updateCustomEvent(idx, key, val) {
  const list = customEventList.value.map((item, i) => (i === idx ? { ...item, [key]: val } : item))
  updateForm('customEventList', list)
}

function updateCustomEventI18n(idx, field, langKey, val) {
  const list = customEventList.value.map((item, i) => {
    if (i !== idx) return item
    const map = { ...(item[field] || {}) }
    if (val) map[langKey] = val
    else delete map[langKey]
    return { ...item, [field]: map }
  })
  updateForm('customEventList', list)
}

function openCustomI18n(idx, field) {
  customI18nTarget.value = { idx, field }
  customI18nData.value = JSON.parse(JSON.stringify(customEventList.value[idx]?.[field] || {}))
  customI18nPreviewText.value = customEventList.value[idx]?.[field]?.['1'] || ''
  customI18nVisible.value = true
}

function onCustomI18nConfirm(data) {
  const { idx, field } = customI18nTarget.value || {}
  if (idx == null || !field) return
  updateCustomEvent(idx, field, data)
  customI18nVisible.value = false
}

async function loadRecogEvents() {
  try {
    const res = await getAlgorithmEvents({ AIIoTType: RECOGNITION_AIIOT_TYPE })
    if (res.code === 0 || res.code === 200) {
      const data = res.data?.list || res.data || []
      recogEventNameMap.value = data.reduce((m, e) => {
        m[Number(e.eventId ?? e.eventID)] = e.eventName
        return m
      }, {})
    }
  } catch {
    /* ignore */
  }
}

function getRegionModel(region) {
  const list = form.value.regionModels || []
  return list.find(r => r.CBID === region.region)
}

// 按区域CBID过滤可选模型
function getRegionModelOptions(region) {
  return modelOptions.value.filter(m => {
    if (!m.regions) return false
    try {
      const regions = typeof m.regions === 'string' ? JSON.parse(m.regions) : m.regions
      return Array.isArray(regions) && regions.some(r => r.CBID === region.region)
    } catch {
      return false
    }
  })
}

function setRegionModel(region, modelId) {
  const list = [...(form.value.regionModels || [])]
  const idx = list.findIndex(r => r.CBID === region.region)
  if (idx > -1) {
    list[idx] = { ...list[idx], ModelID: modelId }
  } else {
    list.push({ CBID: region.region, RegionName: region.name, ModelID: modelId })
  }
  updateForm('regionModels', list)
}

function toggleRegionModel(region, checked) {
  const list = [...(form.value.regionModels || [])]
  if (checked) {
    const exists = list.find(r => r.CBID === region.region)
    if (!exists) {
      list.push({ CBID: region.region, RegionName: region.name, ModelID: '' })
    }
  } else {
    const idx = list.findIndex(r => r.CBID === region.region)
    if (idx > -1) list.splice(idx, 1)
  }
  updateForm('regionModels', list)
}

function updateForm(key, val) {
  const newForm = { ...form.value, [key]: val }
  form.value = newForm
  emit('update:modelValue', newForm)
}

function updateSummaryForm(patch) {
  const newForm = { ...form.value, ...patch }
  form.value = newForm
  emit('update:modelValue', newForm)
}

function handleSummaryEnabledChange(val) {
  if (!val) {
    updateForm('summaryEnabled', false)
    return
  }
  const tpl = SUMMARY_REPORT_TEMPLATES[form.value.summaryReportType] || SUMMARY_REPORT_TEMPLATES.general
  updateSummaryForm({
    summaryEnabled: true,
    summaryPrompt: form.value.summaryPrompt || tpl.prompt,
    summaryOutputPrompt: form.value.summaryOutputPrompt || tpl.outputPrompt,
  })
}

function handleSummaryReportTypeChange(val) {
  const tpl = SUMMARY_REPORT_TEMPLATES[val] || SUMMARY_REPORT_TEMPLATES.general
  updateSummaryForm({
    summaryReportType: val,
    summaryPrompt: tpl.prompt,
    summaryOutputPrompt: tpl.outputPrompt,
  })
}

async function loadModels() {
  try {
    const res = await getAiModelList({ page: 1, pageSize: 999 })
    if (res.code === 0 || res.code === 200) {
      modelOptions.value = res.data?.list || []
    }
  } catch (e) {
    // ignore
  }
}

async function loadTriggerEvents() {
  try {
    const res = await listAllAgentTriggerEvent()
    if (res.code === 0 || res.code === 200) {
      triggerEventOptions.value = res.data?.list || []
    }
  } catch (e) {
    // ignore
  }
}

loadModels()
loadTriggerEvents()
loadRecogEvents()
</script>

<style scoped>
.agent-config-tab {
  height: 100%;
}
.config-layout {
  display: flex;
  gap: 24px;
  height: 100%;
  min-height: 0;
}
.anchor-sidebar {
  width: 120px;
  flex-shrink: 0;
  padding-top: 16px;
  overflow-y: auto;
}
.config-form-area {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding-right: 16px;
  padding-bottom: 60px;
}
.form-section {
  margin-bottom: 32px;
  padding: 20px;
  background: #fff;
  border: 1px solid #ebeef5;
  border-radius: 4px;
}
.section-title {
  margin: 0 0 16px 0;
  font-size: 15px;
  font-weight: 600;
  color: #303133;
  padding-bottom: 12px;
  border-bottom: 1px solid #ebeef5;
}
.section-title.no-border {
  margin: 0;
  padding-bottom: 0;
  border-bottom: none;
}
.section-title-row {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 16px;
  padding-bottom: 12px;
  border-bottom: 1px solid #ebeef5;
}
.event-disabled-tip {
  display: flex;
  align-items: center;
  justify-content: space-between;
  background: #f4f4f5;
  border: 1px solid #e9e9eb;
  border-radius: 4px;
  padding: 12px 16px;
  margin-bottom: 16px;
}
.event-disabled-tip .tip-content {
  display: flex;
  align-items: center;
  gap: 8px;
  color: #606266;
  font-size: 14px;
}
.event-disabled-tip .tip-icon {
  color: #909399;
  font-size: 16px;
}
.form-tip {
  color: #909399;
  font-size: 12px;
  margin-left: 8px;
}
.variable-box {
  margin-top: 6px;
  padding: 8px 12px;
  background: #ecf5ff;
  border-radius: 4px;
  font-size: 12px;
  color: #606266;
  line-height: 1.8;
}
.variable-box code {
  color: #409eff;
  background: none;
  padding: 0;
}
.prompt-textarea-wrap {
  width: 100%;
}
.temp-tip-icon {
  color: #909399;
  font-size: 14px;
  cursor: pointer;
}
.label-tip-icon {
  color: #909399;
  font-size: 14px;
  cursor: pointer;
  margin-left: 4px;
}
.block-label-item :deep(.ant-form-item-control) {
  display: flex;
  align-items: center;
}
.block-label {
  font-size: 14px;
  color: #606266;
  margin-right: 12px;
}
.block-control {
  display: flex;
  align-items: center;
}
.required-tag {
  font-size: 12px;
  color: #f56c6c;
  font-weight: 600;
}
.region-model-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.region-model-card {
  border: 1px solid #ebeef5;
  border-radius: 8px;
  padding: 14px 16px;
  transition: all 0.2s;
}
.region-model-card.is-active {
  background: #f0f9eb;
  border-color: #e1f3d8;
}
.region-header {
  display: flex;
  align-items: center;
}
.region-name {
  font-size: 14px;
  font-weight: 600;
}
.region-body {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-top: 10px;
  padding-left: 24px;
}
.region-usage-tip {
  font-size: 12px;
  color: #909399;
}
.toggle-desc {
  margin: 8px 0 0;
  font-size: 12px;
  color: #909399;
  line-height: 1.6;
}
.capture-event-type {
  display: flex;
  flex-direction: column;
  width: 100%;
}
.event-pills {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: flex-start;
}
.event-select-box {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  width: 100%;
}
.event-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  align-items: center;
}
.event-empty {
  color: #909399;
  font-size: 13px;
}
.custom-event-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
  width: 100%;
}
.custom-event-card {
  border: 1px solid #ebeef5;
  border-radius: 6px;
  padding: 12px 16px;
  background: #fafafa;
}
.custom-event-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12px;
}
.custom-event-title {
  font-size: 14px;
  font-weight: 600;
  color: #303133;
}
.custom-event-id {
  font-size: 14px;
  color: #303133;
}
.cycle-fixed {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.summary-time-row {
  display: flex;
  align-items: center;
}
</style>
