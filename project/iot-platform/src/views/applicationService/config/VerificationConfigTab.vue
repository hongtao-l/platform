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
          仅可选择平台通道与本企业通道；邮件/WhatsApp 单选一个通道，短信支持多选（SaaS 根据接收手机号国家码决定调用哪个通道）
        </span>
      </div>

      <!-- 区块 A：通道启用与选择 -->
      <div class="section-head">
        <div>
          <h3 class="section-title">通道启用</h3>
          <div class="section-sub">先开启需要使用的通道类型，再为该类型选择通道（邮件/WhatsApp 单选 1 个通道；短信支持多选，SaaS 根据国家码决定调用哪个通道）</div>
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
              已选择 {{ selectedCount(type.value) }}/{{ activeByType(type.value).length }} 个通道
            </span>
            <span v-else class="text-12 text-gray-400">
              {{ isMultiSelectType(type.value) ? '未启用，开启后可选择该类型的通道（支持多选）' : '未启用，开启后可选择一个该类型的通道' }}
            </span>
          </div>

          <template v-if="isTypeDraftEnabled(type.value)">
            <template v-if="activeByType(type.value).length">
              <div
                v-for="ch in activeByType(type.value)"
                :key="ch.id"
                class="channel-row"
                :class="{ checked: isSelected(type.value, ch) }"
                @click="selectChannel(type.value, ch)"
              >
                <a-checkbox
                  v-if="isMultiSelectType(type.value)"
                  :checked="isSelected(type.value, ch)"
                  @click.stop
                  @change="() => selectChannel(type.value, ch)"
                />
                <a-radio
                  v-else
                  :checked="isSelected(type.value, ch)"
                  @click.stop
                  @change="() => selectChannel(type.value, ch)"
                />
                <span class="ch-name">{{ ch.name }}</span>
                <a-tag :color="REGION_MAP[ch.region]?.color || 'default'" class="tag-compact">
                  {{ REGION_MAP[ch.region]?.label || ch.region }}
                </a-tag>
                <a-tag :color="ch.scope === 'platform' ? 'gold' : 'cyan'" class="tag-compact">
                  {{ ch.scope === 'platform' ? '平台' : '本企业' }}
                </a-tag>
                <span class="ch-meta">{{ getProviderLabel(ch.type, ch.provider) }}</span>
              </div>
            </template>
            <div v-else class="text-12 text-gray-400 py-8">暂无可用的【{{ type.label }}】通道</div>
            <div v-if="isMultiSelectType(type.value)" class="type-hint">
              短信支持多选：SaaS 运行时根据接收手机号的国家码匹配通道区域标签决定调用哪个通道（如 +86 走国内通道，+1/+44 等走海外通道）；同一区域选了多个通道时由 SaaS 路由策略决定。
            </div>
          </template>
        </div>

        <div class="block-hint">
          保存后立即生效；未启用类型的通道不会被选用。需要新通道请前往「验证码通道」页面新增。
        </div>
      </a-card>

      <!-- 通道启用状态有未保存变更时的提示 -->
      <a-alert
        v-if="channelsDirty"
        type="warning"
        show-icon
        class="mb-12"
        message="通道启用/选择有未保存的修改，请先点击上方「保存通道配置」，保存后再配置发件人信息与场景"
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
          <div class="section-sub">按业务场景配置验证码模板文案（中文、English 必填，其他语言选填，未配置语言回退英文）</div>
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
      :app-name="appInfo.appName || ''"
      @saved="loadConfigOnly"
    />
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted, h } from 'vue'
import { App } from 'antdv-next'
import {
  SaveOutlined, SettingOutlined,
  MailOutlined, MessageOutlined, WhatsAppOutlined,
} from '@antdv-next/icons'
import {
  getAppVerificationConfig, getAppAvailableChannels, saveAppChannelConfig, saveAppSender,
} from '@/api/verification.js'
import ScenarioConfigDrawer from './components/ScenarioConfigDrawer.vue'
import {
  CHANNEL_TYPES, CHANNEL_TYPE_MAP, REGION_MAP, SCENES, SCENE_MAP, LANGUAGE_MAP,
  getProviderLabel, getAppSenderFields, isMultiSelectType,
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
    channelSelection: { email: null, sms: [], whatsapp: null },
    senderInfo: {
        email: { senderName: '', senderAddress: '' },
        sms: { smsSign: '' },
        whatsapp: { senderNumber: '' },
    },
    scenarios: [],
})
const draft = reactive({ enabledTypes: [], email: null, sms: [], whatsapp: null })
const senderDraft = reactive({
    email: { senderName: '', senderAddress: '' },
    sms: { smsSign: '' },
    whatsapp: { senderNumber: '' },
})

const typeIconMap = { email: MailOutlined, sms: MessageOutlined, whatsapp: WhatsAppOutlined }
const TYPE_ORDER = CHANNEL_TYPES.map(t => t.value)

const normalizeSmsIds = (v) => {
    if (Array.isArray(v)) return v.filter(id => id !== null && id !== undefined && id !== '')
    return v === null || v === undefined || v === '' ? [] : [v]
}
const normalizeSelection = (s = {}) => ({
    email: s.email ?? null,
    sms: normalizeSmsIds(s.sms),
    whatsapp: s.whatsapp ?? null,
})
const normalizeEnabledTypes = (list = []) => TYPE_ORDER.filter(t => list.includes(t))
const typeLabel = (type) => CHANNEL_TYPE_MAP[type]?.label || type
const selectionKey = (sel) => JSON.stringify({
    email: sel.email ?? null,
    sms: normalizeSmsIds(sel.sms).map(String).sort(),
    whatsapp: sel.whatsapp ?? null,
})

const copyDraft = () => {
    draft.enabledTypes = [...cfg.enabledTypes]
    draft.email = cfg.channelSelection.email
    draft.sms = [...(cfg.channelSelection.sms || [])]
    draft.whatsapp = cfg.channelSelection.whatsapp
}
const copySenderDraft = () => {
    senderDraft.email = { ...cfg.senderInfo.email }
    senderDraft.sms = { ...cfg.senderInfo.sms }
    senderDraft.whatsapp = { ...cfg.senderInfo.whatsapp }
}

const channelsDirty = computed(() => {
    const cur = JSON.stringify({
        enabledTypes: normalizeEnabledTypes(draft.enabledTypes),
        sel: selectionKey(draft),
    })
    const saved = JSON.stringify({
        enabledTypes: normalizeEnabledTypes(cfg.enabledTypes),
        sel: selectionKey(cfg.channelSelection),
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
    const selection = normalizeSelection(data.channelSelection)
    // 兼容旧数据：未返回 enabledTypes 时按已选通道推断
    const enabledTypes = Array.isArray(data.enabledTypes)
        ? normalizeEnabledTypes(data.enabledTypes)
        : TYPE_ORDER.filter(t => (isMultiSelectType(t) ? normalizeSmsIds(selection[t]).length > 0 : selection[t] != null))
    cfg.enabledTypes = enabledTypes
    cfg.channelSelection = selection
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
        const [cfgRes, chRes] = await Promise.all([
            getAppVerificationConfig(props.appCode),
            getAppAvailableChannels(props.appCode),
        ])
        if (cfgRes.code !== 0 || chRes.code !== 0) {
            loadError.value = true
            return
        }
        applyConfig(cfgRes.data || {})
        availableChannels.value = chRes.data || []
    } catch (e) {
        loadError.value = true
    } finally {
        loading.value = false
    }
}

// ---------- 区块 A：通道启用与选择 ----------
const availableByType = (type) => availableChannels.value.filter(c => c.type === type)
const isDisabled = (ch) => Number(ch.status) !== 1
// 仅展示可用（启用中）的通道
const activeByType = (type) => availableByType(type).filter(c => !isDisabled(c))

const isTypeDraftEnabled = (type) => draft.enabledTypes.includes(type)
const enabledDraftTypes = computed(() => CHANNEL_TYPES.filter(t => isTypeDraftEnabled(t.value)))

const toggleTypeEnabled = (type, checked) => {
    if (checked) {
        if (!draft.enabledTypes.includes(type)) {
            draft.enabledTypes = TYPE_ORDER.filter(t => t === type || draft.enabledTypes.includes(t))
        }
    } else {
        draft.enabledTypes = draft.enabledTypes.filter(t => t !== type)
        draft[type] = isMultiSelectType(type) ? [] : null
    }
}

const selectedCount = (type) => {
    if (isMultiSelectType(type)) return (draft[type] || []).length
    return draft[type] != null ? 1 : 0
}

const isSelected = (type, ch) => {
    if (isMultiSelectType(type)) {
        return (draft[type] || []).some(id => String(id) === String(ch.id))
    }
    return draft[type] != null && String(draft[type]) === String(ch.id)
}

const selectChannel = (type, ch) => {
    if (isMultiSelectType(type)) {
        const ids = draft[type] || []
        const idx = ids.findIndex(id => String(id) === String(ch.id))
        if (idx >= 0) {
            draft[type] = ids.filter((_, i) => i !== idx)
        } else {
            draft[type] = [...ids, ch.id]
        }
        return
    }
    draft[type] = ch.id
}

const saveChannels = async () => {
    if (!channelsDirty.value) return
    const selection = { email: null, sms: [], whatsapp: null }
    for (const type of TYPE_ORDER) {
        if (!isTypeDraftEnabled(type)) continue
        if (isMultiSelectType(type)) {
            const ids = draft[type] || []
            if (!ids.length) {
                message.error(`请为已启用的【${typeLabel(type)}】类型至少选择一个通道`)
                return
            }
            const picked = []
            for (const id of ids) {
                const ch = activeByType(type).find(c => String(c.id) === String(id))
                if (!ch) {
                    message.error(`【${typeLabel(type)}】所选通道不可用，请重新选择`)
                    return
                }
                if (!picked.some(p => String(p) === String(ch.id))) picked.push(ch.id)
            }
            selection[type] = picked
            continue
        }
        const id = draft[type]
        if (id === null || id === undefined || id === '') {
            message.error(`请为已启用的【${typeLabel(type)}】类型选择一个通道`)
            return
        }
        const ch = activeByType(type).find(c => String(c.id) === String(id))
        if (!ch) {
            message.error(`【${typeLabel(type)}】所选通道不可用，请重新选择`)
            return
        }
        selection[type] = ch.id
    }
    savingChannels.value = true
    try {
        const res = await saveAppChannelConfig({
            appCode: props.appCode,
            enabledTypes: normalizeEnabledTypes(draft.enabledTypes),
            channelSelection: selection,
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
    { title: '场景', key: 'scene', width: 180 },
    { title: '启用状态', key: 'status', width: 140, align: 'center' },
    { title: '模板语言', key: 'templates', width: 420 },
    { title: '操作', key: 'action', width: 120, align: 'center' },
]

const scenarioRows = computed(() => {
    const map = Object.fromEntries((cfg.scenarios || []).map(s => [s.scene, s]))
    return SCENES.map(sc => {
        const s = map[sc.value] || { scene: sc.value, templates: {}, configured: false }
        const languages = Object.keys(s.templates || {}).filter(k => (s.templates[k] || '').trim())
        return {
            ...s,
            configured: !!s.configured,
            languageLabels: languages.map(l => LANGUAGE_MAP[l]?.label || l),
        }
    })
})

const hasAnyDraftEnabledChannel = computed(() =>
    draft.enabledTypes.some(t => selectedCount(t) > 0)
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
    gap: 10px;
    padding: 8px 10px;
    border-radius: 6px;
    border: 1px solid transparent;
    transition: background 0.2s, border-color 0.2s;
    cursor: pointer;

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

.type-hint {
    font-size: 12px;
    color: #8c8c8c;
    line-height: 1.6;
    margin-top: 6px;
    padding-left: 6px;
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

.sender-label {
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

.font-mono {
    font-family: monospace;
}
</style>
