<template>
  <div class="verification-tab">
    <a-result
      v-if="loadError"
      status="error"
      title="验证码配置加载失败"
      sub-title="请检查网络后重试"
    >
      <template #extra>
        <a-button type="primary" @click="loadAll">重试</a-button>
      </template>
    </a-result>

    <a-spin v-else :spinning="loading">
      <!-- 顶部信息条 -->
      <div v-if="appInfo.appName" class="info-bar">
        <span class="font-500">{{ appInfo.appName }}</span>
        <span class="text-12 text-gray-400 font-mono ml-8">{{ appInfo.appCode || appCode }}</span>
        <span class="text-12 text-gray-500 ml-16">
          仅可选择平台通道与本企业通道；同一通道类型内按优先级从上到下尝试，失败自动降级到下一通道
        </span>
      </div>

      <!-- 区块 A：通道启用与优先级 -->
      <div class="section-head">
        <div>
          <h3 class="section-title">通道启用与优先级</h3>
          <div class="section-sub">先开启需要使用的通道类型，再勾选该类型下的通道；已勾选通道可拖拽调整尝试顺序（每个类型最多启用 10 个通道）</div>
        </div>
        <a-button type="primary" :loading="savingChannels" :disabled="!channelsDirty" @click="saveChannels">
          <template #icon><SaveOutlined /></template>
          保存通道配置
        </a-button>
      </div>

      <a-card class="mb-16" :styles="{ body: { padding: '16px' } }">
        <div v-for="type in CHANNEL_TYPES" :key="type.value" class="type-block">
          <div class="type-head">
            <a-switch
              :checked="isTypeDraftEnabled(type.value)"
              size="small"
              @change="(checked) => toggleTypeEnabled(type.value, checked)"
            />
            <a-tag :color="type.color">
              <span class="inline-flex items-center">
                <component :is="typeIconMap[type.value]" class="mr-4" />
                {{ type.label }}
              </span>
            </a-tag>
            <span v-if="isTypeDraftEnabled(type.value)" class="text-12 text-gray-500">
              已启用 {{ draft[type.value].length }}/{{ activeByType(type.value).length }} 个通道
            </span>
            <span v-else class="text-12 text-gray-400">未启用，开启后可配置该类型的通道与优先级</span>
          </div>

          <template v-if="isTypeDraftEnabled(type.value)">
            <template v-if="displayChannelsByType(type.value).length">
              <div
                v-for="ch in displayChannelsByType(type.value)"
                :key="ch.id"
                class="channel-row"
                :class="{
                  checked: isSelected(type.value, ch),
                  disabled: isDisabled(ch),
                  'drag-over': dragState.type === type.value && dragState.overId === ch.id && dragState.id !== ch.id,
                }"
                :draggable="isSelected(type.value, ch)"
                @dragstart="onDragStart(type.value, ch, $event)"
                @dragover.prevent="onDragOver(type.value, ch)"
                @drop.prevent="onDrop(type.value, ch)"
                @dragend="onDragEnd"
              >
                <a-tooltip :title="isDisabled(ch) && !isSelected(type.value, ch) ? '通道已停用，请先在验证码通道中启用' : ''">
                  <a-checkbox
                    :checked="isSelected(type.value, ch)"
                    :disabled="isDisabled(ch) && !isSelected(type.value, ch)"
                    @change="(e) => toggleChannel(type.value, ch, e.target.checked)"
                  />
                </a-tooltip>
                <HolderOutlined
                  v-if="isSelected(type.value, ch)"
                  class="drag-handle"
                  title="拖拽调整优先级"
                />
                <span v-if="isSelected(type.value, ch)" class="priority-idx">{{ draft[type.value].indexOf(ch.id) + 1 }}</span>
                <span v-else class="priority-idx placeholder">-</span>
                <span class="ch-name">{{ ch.name }}</span>
                <a-tag :color="REGION_MAP[ch.region]?.color || 'default'" class="tag-compact">
                  {{ REGION_MAP[ch.region]?.label || ch.region }}
                </a-tag>
                <a-tag :color="ch.scope === 'platform' ? 'gold' : 'cyan'" class="tag-compact">
                  {{ ch.scope === 'platform' ? '平台' : '本企业' }}
                </a-tag>
                <span class="ch-meta">{{ getProviderLabel(ch.type, ch.provider) }}</span>
                <div class="flex-1" />
                <a-tag v-if="isDisabled(ch)" color="error" class="tag-compact">已停用，请取消勾选</a-tag>
                <div v-if="isSelected(type.value, ch)" class="flex items-center gap-2">
                  <a-button
                    type="text"
                    size="small"
                    :disabled="draft[type.value].indexOf(ch.id) === 0"
                    @click.stop="moveChannel(type.value, ch.id, -1)"
                  >
                    <template #icon><ArrowUpOutlined /></template>
                  </a-button>
                  <a-button
                    type="text"
                    size="small"
                    :disabled="draft[type.value].indexOf(ch.id) === draft[type.value].length - 1"
                    @click.stop="moveChannel(type.value, ch.id, 1)"
                  >
                    <template #icon><ArrowDownOutlined /></template>
                  </a-button>
                </div>
              </div>
            </template>
            <div v-else class="text-12 text-gray-400 py-8">暂无可用的【{{ type.label }}】通道</div>
          </template>
        </div>

        <div class="block-hint">
          保存后立即生效；未启用或停用的通道不会被选用。需要新通道请前往「验证码通道」页面新增。
        </div>
      </a-card>

      <!-- 通道启用状态有未保存变更时的提示 -->
      <a-alert
        v-if="channelsDirty"
        type="warning"
        show-icon
        class="mb-12"
        message="通道启用/优先级有未保存的修改，请先点击上方「保存通道配置」，保存后再配置发件人信息与场景"
      />

      <!-- 区块 B：发件人信息（应用级） -->
      <div class="section-head">
        <div>
          <h3 class="section-title">发件人信息</h3>
          <div class="section-sub">按应用配置已启用通道类型对外展示的发件人信息（邮件发件人 / 短信签名 / WhatsApp 发送号码）</div>
        </div>
        <a-button type="primary" :loading="savingSender" :disabled="!senderDirty || channelsDirty" @click="saveSender">
          <template #icon><SaveOutlined /></template>
          保存发件人信息
        </a-button>
      </div>

      <a-card class="mb-16" :styles="{ body: { padding: '16px' } }">
        <div v-if="!hasAnyDraftEnabledChannel" class="text-12 text-gray-400 py-4">
          请先在上方启用至少一个验证码通道类型，再配置发件人信息
        </div>
        <template v-else>
          <div
            v-for="type in enabledDraftTypes"
            :key="`sender-${type.value}`"
            class="type-block"
          >
            <div class="type-head">
              <a-tag :color="type.color">
                <span class="inline-flex items-center">
                  <component :is="typeIconMap[type.value]" class="mr-4" />
                  {{ type.label }}
                </span>
              </a-tag>
            </div>
            <div class="sender-grid">
              <div v-for="f in getAppSenderFields(type.value)" :key="f.key" class="sender-field">
                <label class="sender-label">
                  <span class="required-star">*</span>{{ f.label }}
                </label>
                <a-input
                  v-model:value="senderDraft[type.value][f.key]"
                  :placeholder="f.placeholder"
                  :maxlength="f.maxlength"
                  allow-clear
                />
                <div class="field-hint">{{ f.hint }}</div>
              </div>
            </div>
          </div>
        </template>
        <div class="block-hint">
          发件人信息独立于通道配置：同一通道可被多个应用选用，各应用对外展示的发件人/签名/发送号码互不影响。
        </div>
      </a-card>

      <!-- 区块 C：场景配置 -->
      <div class="section-head">
        <div>
          <h3 class="section-title">场景配置</h3>
          <div class="section-sub">按业务场景配置验证码模板文案（中文、English 必填，其他语言选填，未配置语言回退英文）与验证码规则（按已启用通道类型自定义）；发送通道使用上方已启用的通道</div>
        </div>
      </div>

      <a-alert
        v-if="!hasAnyDraftEnabledChannel"
        type="warning"
        show-icon
        class="mb-12"
        message="请先在上方启用至少一个验证码通道，再配置场景"
      />

      <a-table
        :data-source="scenarioRows"
        :columns="scenarioColumns"
        bordered
        row-key="scene"
        :pagination="false"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'scene'">
            <span class="font-500">{{ SCENE_MAP[record.scene]?.label || record.scene }}</span>
            <a-tag v-if="SCENE_MAP[record.scene]?.reserved" color="default" class="ml-6">预留</a-tag>
          </template>
          <template v-else-if="column.key === 'status'">
            <a-tag :color="record.configured ? 'success' : 'default'">
              {{ record.configured ? '已配置' : '未配置' }}
            </a-tag>
          </template>
          <template v-else-if="column.key === 'templates'">
            <template v-if="record.configured && record.languageLabels?.length">
              <a-tag v-for="l in record.languageLabels" :key="l" color="default" class="tag-compact">{{ l }}</a-tag>
            </template>
            <span v-else class="text-gray-400">—</span>
          </template>
          <template v-else-if="column.key === 'rule'">
            <template v-if="record.configured">
              <template v-if="record.customRuleTypes?.length">
                <a-tag
                  v-for="t in record.customRuleTypes"
                  :key="t"
                  color="processing"
                  class="tag-compact mr-4"
                >
                  自定义：{{ CHANNEL_TYPE_MAP[t]?.label || t }}
                </a-tag>
              </template>
              <a-tag v-else color="default" class="tag-compact">继承默认</a-tag>
            </template>
            <span v-else class="text-gray-400">—</span>
          </template>
          <template v-else-if="column.key === 'action'">
            <a-button
              type="link"
              size="small"
              class="p-0"
              :disabled="!hasAnyDraftEnabledChannel || channelsDirty"
              @click="openScenario(record)"
            >
              <template #icon><SettingOutlined /></template>
              配置
            </a-button>
          </template>
        </template>
      </a-table>

      <div class="block-hint">
        未配置的场景将无法发送验证码；「登录」为预留场景，可先配置，业务接入后生效。未配置的语言统一回退英文模板。
      </div>
    </a-spin>

    <!-- 场景配置抽屉 -->
    <ScenarioConfigDrawer
      v-model="scenarioDrawerVisible"
      :app-code="appCode"
      :scenario="activeScenario"
      :default-rules="defaultRules"
      :enabled-types="draft.enabledTypes"
      :app-name="appInfo.appName || ''"
      @saved="loadConfigOnly"
    />
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted, h } from 'vue'
import { App } from 'antdv-next'
import {
  SaveOutlined, SettingOutlined, ArrowUpOutlined, ArrowDownOutlined, HolderOutlined,
  MailOutlined, MessageOutlined, WhatsAppOutlined,
} from '@antdv-next/icons'
import {
  getAppVerificationConfig, getAppAvailableChannels, saveAppChannelPriority,
  saveAppSender, getDefaultRule,
} from '@/api/verification.js'
import ScenarioConfigDrawer from './components/ScenarioConfigDrawer.vue'
import {
  CHANNEL_TYPES, CHANNEL_TYPE_MAP, REGION_MAP, SCENES, SCENE_MAP, LANGUAGE_MAP,
  getProviderLabel, getAppSenderFields,
} from '@/views/verification/constants.js'

const props = defineProps({
  appCode: { type: String, default: '' },
})
const { message } = App.useApp()

const loading = ref(false)
const loadError = ref(false)
const savingChannels = ref(false)
const savingSender = ref(false)

const appInfo = reactive({ appName: '', appCode: '', companyId: '', companyName: '' })
const availableChannels = ref([])
const cfg = reactive({
    enabledTypes: [],
    channelPriority: { email: [], sms: [], whatsapp: [] },
    senderInfo: {
        email: { senderName: '', senderAddress: '' },
        sms: { smsSign: '' },
        whatsapp: { senderNumber: '' },
    },
    scenarios: [],
})
const defaultRules = ref({})
const draft = reactive({ enabledTypes: [], email: [], sms: [], whatsapp: [] })
const senderDraft = reactive({
    email: { senderName: '', senderAddress: '' },
    sms: { smsSign: '' },
    whatsapp: { senderNumber: '' },
})
const typeIconMap = { email: MailOutlined, sms: MessageOutlined, whatsapp: WhatsAppOutlined }
const TYPE_ORDER = CHANNEL_TYPES.map(t => t.value)

const normalizePriority = (p = {}) => ({
    email: (p.email || []).map(Number),
    sms: (p.sms || []).map(Number),
    whatsapp: (p.whatsapp || []).map(Number),
})
const normalizeEnabledTypes = (list = []) => TYPE_ORDER.filter(t => list.includes(t))
const typeLabel = (type) => CHANNEL_TYPE_MAP[type]?.label || type

const copyDraft = () => {
    draft.enabledTypes = [...cfg.enabledTypes]
    draft.email = [...cfg.channelPriority.email]
    draft.sms = [...cfg.channelPriority.sms]
    draft.whatsapp = [...cfg.channelPriority.whatsapp]
}
const copySenderDraft = () => {
    senderDraft.email = { ...cfg.senderInfo.email }
    senderDraft.sms = { ...cfg.senderInfo.sms }
    senderDraft.whatsapp = { ...cfg.senderInfo.whatsapp }
}

const channelsDirty = computed(() => {
    const cur = JSON.stringify({
        enabledTypes: normalizeEnabledTypes(draft.enabledTypes),
        email: draft.email,
        sms: draft.sms,
        whatsapp: draft.whatsapp,
    })
    const saved = JSON.stringify({
        enabledTypes: normalizeEnabledTypes(cfg.enabledTypes),
        email: cfg.channelPriority.email,
        sms: cfg.channelPriority.sms,
        whatsapp: cfg.channelPriority.whatsapp,
    })
    return cur !== saved
})

const senderDirty = computed(() =>
    JSON.stringify(senderDraft) !== JSON.stringify(cfg.senderInfo)
)

// ---------- 加载 ----------
const applyConfig = (data, { syncSender = true } = {}) => {
    Object.assign(appInfo, {
        appName: data.appName || '',
        appCode: data.appCode || props.appCode,
        companyId: data.companyId || '',
        companyName: data.companyName || '',
    })
    const priority = normalizePriority(data.channelPriority)
    // 兼容旧数据：未返回 enabledTypes 时按已有通道推断
    const enabledTypes = Array.isArray(data.enabledTypes)
        ? normalizeEnabledTypes(data.enabledTypes)
        : TYPE_ORDER.filter(t => (priority[t] || []).length > 0)
    cfg.enabledTypes = enabledTypes
    cfg.channelPriority = priority
    cfg.senderInfo = {
        email: { senderName: '', senderAddress: '', ...(data.senderInfo?.email || {}) },
        sms: { smsSign: '', ...(data.senderInfo?.sms || {}) },
        whatsapp: { senderNumber: '', ...(data.senderInfo?.whatsapp || {}) },
    }
    cfg.scenarios = data.scenarios || []
    copyDraft()
    if (syncSender) copySenderDraft()
}

const loadConfigOnly = async (syncSender = false) => {
    const res = await getAppVerificationConfig(props.appCode)
    if (res.code === 0 && res.data) applyConfig(res.data, { syncSender })
}

const loadAll = async () => {
    if (!props.appCode) return
    loading.value = true
    loadError.value = false
    try {
        const [cfgRes, chRes, ruleRes] = await Promise.all([
            getAppVerificationConfig(props.appCode),
            getAppAvailableChannels(props.appCode),
            getDefaultRule(),
        ])
        if (cfgRes.code !== 0 || chRes.code !== 0) {
            loadError.value = true
            return
        }
        if (ruleRes.code === 0 && ruleRes.data) defaultRules.value = ruleRes.data
        applyConfig(cfgRes.data || {})
        availableChannels.value = chRes.data || []
    } catch (e) {
        loadError.value = true
    } finally {
        loading.value = false
    }
}

// ---------- 区块 A：通道启用与优先级 ----------
const availableByType = (type) => availableChannels.value.filter(c => c.type === type)

const isTypeDraftEnabled = (type) => draft.enabledTypes.includes(type)
const enabledDraftTypes = computed(() => CHANNEL_TYPES.filter(t => isTypeDraftEnabled(t.value)))

const toggleTypeEnabled = (type, checked) => {
    if (checked) {
        if (!draft.enabledTypes.includes(type)) {
            draft.enabledTypes = TYPE_ORDER.filter(t => t === type || draft.enabledTypes.includes(t))
        }
    } else {
        draft.enabledTypes = draft.enabledTypes.filter(t => t !== type)
        draft[type] = []
    }
}

const isSelected = (type, ch) => draft[type].some(id => String(id) === String(ch.id))
const isDisabled = (ch) => Number(ch.status) !== 1

// 仅展示可用（启用中）通道：已选通道按优先级顺序排在最前，未选通道顺延在后
// （若已选通道后来被停用，则保留在末尾以便取消勾选）
const activeByType = (type) => availableByType(type).filter(c => !isDisabled(c))
const displayChannelsByType = (type) => {
    const all = availableByType(type)
    const active = all.filter(c => !isDisabled(c))
    const selectedActive = draft[type]
        .map(id => active.find(c => String(c.id) === String(id)))
        .filter(Boolean)
    const restActive = active.filter(c => !isSelected(type, c))
    const selectedDisabled = draft[type]
        .map(id => all.find(c => String(c.id) === String(id) && isDisabled(c)))
        .filter(Boolean)
    return [...selectedActive, ...restActive, ...selectedDisabled]
}

const toggleChannel = (type, ch, checked) => {
    if (checked) {
        if (draft[type].length >= 10) {
            message.warning('每个通道类型最多启用 10 个通道')
            return
        }
        if (!isSelected(type, ch)) draft[type].push(Number(ch.id))
    } else {
        draft[type] = draft[type].filter(id => String(id) !== String(ch.id))
    }
}

const moveChannel = (type, id, dir) => {
    const idx = draft[type].indexOf(Number(id))
    const next = idx + dir
    if (idx < 0 || next < 0 || next >= draft[type].length) return
    const arr = [...draft[type]]
    ;[arr[idx], arr[next]] = [arr[next], arr[idx]]
    draft[type] = arr
}

// 拖拽排序（仅已勾选通道可拖拽）
const dragState = reactive({ type: '', id: null, overId: null })
const onDragStart = (type, ch, e) => {
    dragState.type = type
    dragState.id = Number(ch.id)
    dragState.overId = null
    if (e?.dataTransfer) {
        e.dataTransfer.effectAllowed = 'move'
        e.dataTransfer.setData('text/plain', String(ch.id))
    }
}
const onDragOver = (type, ch) => {
    if (dragState.type !== type || dragState.id == null) return
    if (isSelected(type, ch)) dragState.overId = Number(ch.id)
}
const onDrop = (type, targetCh) => {
    if (dragState.type !== type || dragState.id == null) return onDragEnd()
    const sourceId = Number(dragState.id)
    const targetId = Number(targetCh.id)
    if (sourceId === targetId || !isSelected(type, targetCh)) {
        onDragEnd()
        return
    }
    const arr = draft[type].filter(id => id !== sourceId)
    const targetIdx = arr.indexOf(targetId)
    arr.splice(targetIdx, 0, sourceId)
    draft[type] = arr
    onDragEnd()
}
const onDragEnd = () => {
    dragState.type = ''
    dragState.id = null
    dragState.overId = null
}

const saveChannels = async () => {
    if (!channelsDirty.value) return
    for (const type of TYPE_ORDER) {
        if (isTypeDraftEnabled(type) && draft[type].length === 0) {
            message.error(`请为已启用的【${typeLabel(type)}】类型至少选择一个通道`)
            return
        }
        if (isTypeDraftEnabled(type)) {
            for (const id of draft[type]) {
                const ch = availableChannels.value.find(c => String(c.id) === String(id))
                if (ch && isDisabled(ch)) {
                    message.error(`【${ch.name}】通道已停用，请取消勾选或替换为其他通道`)
                    return
                }
            }
        }
    }
    savingChannels.value = true
    try {
        const res = await saveAppChannelPriority({
            appCode: props.appCode,
            enabledTypes: normalizeEnabledTypes(draft.enabledTypes),
            channelPriority: normalizePriority(draft),
        })
        if (res.code === 0) {
            message.success('通道配置已保存')
            await loadConfigOnly()
        }
    } catch (e) {
        message.error('保存失败，请重试')
    } finally {
        savingChannels.value = false
    }
}

// ---------- 区块 B：发件人信息 ----------
const saveSender = async () => {
    if (!senderDirty.value) return
    if (channelsDirty.value) {
        message.warning('请先保存通道配置，再保存发件人信息')
        return
    }
    const payload = {
        email: { senderName: '', senderAddress: '' },
        sms: { smsSign: '' },
        whatsapp: { senderNumber: '' },
    }
    for (const type of TYPE_ORDER) {
        if (!isTypeDraftEnabled(type)) continue
        for (const f of getAppSenderFields(type)) {
            const val = String(senderDraft[type][f.key] || '').trim()
            if (!val) {
                message.error(`请输入${f.label}`)
                return
            }
            if (f.key === 'senderAddress' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val)) {
                message.error('发件人邮箱格式不正确')
                return
            }
            payload[type][f.key] = val
        }
    }
    savingSender.value = true
    try {
        const res = await saveAppSender({ appCode: props.appCode, senderInfo: payload })
        if (res.code === 0) {
            message.success('发件人信息已保存')
            await loadConfigOnly(true)
        }
    } catch (e) {
        message.error('保存失败，请重试')
    } finally {
        savingSender.value = false
    }
}

// ---------- 区块 C：场景配置 ----------
const scenarioColumns = [
    { title: '场景', key: 'scene', width: 170 },
    { title: '启用状态', key: 'status', width: 110, align: 'center' },
    { title: '模板语言', key: 'templates', width: 300 },
    { title: '验证码规则', key: 'rule', width: 210 },
    { title: '操作', key: 'action', width: 110, align: 'center' },
]

const scenarioRows = computed(() => {
    const map = Object.fromEntries((cfg.scenarios || []).map(s => [s.scene, s]))
    return SCENES.map(sc => {
        const s = map[sc.value] || { scene: sc.value, templates: {}, configured: false }
        const languages = Object.keys(s.templates || {}).filter(k => (s.templates[k] || '').trim())
        const customRuleTypes = TYPE_ORDER.filter(t => s.rules?.[t])
        return {
            ...s,
            configured: !!s.configured,
            languageLabels: languages.map(l => LANGUAGE_MAP[l]?.label || l),
            customRuleTypes,
        }
    })
})

const hasAnyDraftEnabledChannel = computed(() =>
    draft.enabledTypes.some(t => (draft[t] || []).length > 0)
)

const scenarioDrawerVisible = ref(false)
const activeScenario = ref(null)

const openScenario = (row) => {
    activeScenario.value = row
    scenarioDrawerVisible.value = true
}

onMounted(loadAll)
</script>

<style scoped lang="scss">
.verification-tab {
    padding-bottom: 8px;
}

.info-bar {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 4px;
    background: #fafafa;
    border-radius: 8px;
    padding: 10px 14px;
    margin-bottom: 16px;
    font-size: 13px;
}

.section-head {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 16px;
    margin: 16px 0 12px;
}

.section-title {
    margin: 0;
    font-size: 14px;
    font-weight: 600;
    color: #262626;
}

.section-sub {
    font-size: 12px;
    color: #999;
    margin-top: 4px;
}

.type-block {
    padding: 12px 0 16px;
    border-bottom: 1px solid #f5f5f5;

    &:last-of-type {
        border-bottom: none;
        padding-bottom: 8px;
    }
}

.type-head {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-bottom: 10px;
}

.channel-row {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 8px 10px;
    border-radius: 6px;
    border: 1px solid transparent;
    transition: background 0.2s, border-color 0.2s;
    cursor: default;

    & + .channel-row {
        margin-top: 4px;
    }

    &:hover {
        background: #fafafa;
    }

    &.checked {
        background: #f0f7ff;
        border-color: #d6e8ff;
    }

    &.disabled {
        opacity: 0.75;
    }

    &.drag-over {
        border-color: #2b7af3;
        box-shadow: 0 0 0 2px rgba(43, 122, 243, 0.12);
    }
}

.drag-handle {
    color: #8c8c8c;
    cursor: move;
    font-size: 14px;
    flex-shrink: 0;

    &:hover {
        color: #2b7af3;
    }
}

.priority-idx {
    width: 20px;
    height: 20px;
    border-radius: 50%;
    background: #2b7af3;
    color: #fff;
    font-size: 12px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;

    &.placeholder {
        background: transparent;
        color: #d9d9d9;
    }
}

.ch-name {
    font-size: 13px;
    font-weight: 500;
    color: #262626;
}

.ch-meta {
    font-size: 12px;
    color: #8c8c8c;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    max-width: 320px;
}

.tag-compact {
    margin-inline-end: 0;
    font-size: 11px;
    line-height: 18px;
}

.block-hint {
    font-size: 12px;
    color: #999;
    line-height: 1.6;
    margin-top: 10px;
}

.sender-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 12px 24px;
    padding-left: 6px;
}

.sender-field {
    display: flex;
    flex-direction: column;
}

.sender-label,
.rule-label {
    font-size: 13px;
    color: #434343;
    margin-bottom: 6px;
}

.required-star {
    color: #ff4d4f;
    margin-right: 4px;
}

.field-hint {
    font-size: 12px;
    color: #999;
    line-height: 1.6;
    margin-top: 4px;
}

.inherit-box {
    background: #fafafa;
    border-radius: 8px;
    padding: 12px 16px;
}

.inherit-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 8px 24px;
    font-size: 13px;
}

.inherit-item {
    display: flex;
    align-items: center;
    justify-content: space-between;
}

.rule-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 12px 24px;
    padding-left: 6px;
}

.rule-field {
    display: flex;
    flex-direction: column;
}

.unit {
    font-size: 13px;
    color: #666;
}

.font-mono {
    font-family: monospace;
}
</style>
