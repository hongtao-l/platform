<template>
  <a-drawer
    v-model:open="visible"
    :size="680"
    :mask-closable="false"
    :closable="false"
    :keyboard="false"
    destroy-on-hidden
  >
    <template #title>
      <span class="text-16 font-600">配置场景 · {{ SCENE_MAP[scenario?.scene]?.label || scenario?.scene }}</span>
    </template>
    <template #extra>
      <a-button type="text" size="small" @click="visible = false">
        <template #icon><CloseOutlined /></template>
      </a-button>
    </template>

    <a-tabs v-model:active-key="activeTab" :items="tabItems">
      <template #contentRender="{ item }">
        <!-- Tab 1：模板文案 -->
        <template v-if="item.key === 'template'">
          <div class="text-12 text-gray-500 mb-12">
            中文、English 为必填，其他语言选填；未配置的语言发送时统一回退 English 模板。
          </div>

          <div class="var-bar">
            <span class="text-12 text-gray-500 mr-4">插入变量（插入到当前聚焦的输入框）：</span>
            <a-button
              v-for="v in TEMPLATE_VARIABLES"
              :key="v"
              size="small"
              @click="insertVariable(v)"
            >
              {{ v }}
            </a-button>
          </div>

          <!-- 必填语言：中文、English 直接展示 -->
          <div class="tpl-field">
            <label class="tpl-label">
              <span class="required-star">*</span>中文（必填）
            </label>
            <a-textarea
              v-model:value="local.templates.zh"
              :rows="4"
              :maxlength="500"
              show-count
              placeholder="请输入中文验证码模板，例如：您的验证码为 {code}，{minutes} 分钟内有效，请勿泄露给他人。"
              @focus="focusLang = 'zh'"
            />
          </div>

          <div class="tpl-field">
            <label class="tpl-label">
              <span class="required-star">*</span>English（必填）
            </label>
            <a-textarea
              v-model:value="local.templates.en"
              :rows="4"
              :maxlength="500"
              show-count
              placeholder="Your verification code is {code}. It expires in {minutes} minutes."
              @focus="focusLang = 'en'"
            />
          </div>

          <div class="field-hint mb-12">
            可用变量：{code}（验证码，必含）、{minutes}（有效期分钟数）、{appName}（应用名称）
          </div>

          <!-- 其他语言（选填）收起 -->
          <div class="optional-head">
            <a-button type="link" size="small" class="p-0" @click="showOptional = !showOptional">
              {{ showOptional ? '收起其他语言（选填）' : '展开其他语言（选填）' }}
              <component :is="showOptional ? UpOutlined : DownOutlined" class="ml-4" />
            </a-button>
            <span v-if="configuredOptionalLangs.length" class="text-12 text-gray-400">
              已配置：{{ configuredOptionalLangs.map(l => LANGUAGE_MAP[l]?.label || l).join('、') }}
            </span>
            <span v-else class="text-12 text-gray-400">暂未配置其他语言</span>
          </div>

          <div v-if="showOptional" class="optional-box">
            <div class="flex items-center gap-12 mb-8">
              <span class="text-13 text-gray-600">语言</span>
              <a-select v-model:value="optionalLang" :options="optionalLangOptions" style="width: 200px" />
              <span class="text-12 text-gray-400">选填；未配置时发送回退英文模板</span>
            </div>
            <a-textarea
              v-model:value="local.templates[optionalLang]"
              :rows="3"
              :maxlength="500"
              show-count
              :placeholder="`请输入${LANGUAGE_MAP[optionalLang]?.label}验证码模板（选填）`"
              @focus="focusLang = optionalLang"
            />
          </div>

          <!-- 发送预览 -->
          <div class="preview-box mt-16">
            <div class="flex items-center justify-between mb-8">
              <div class="preview-title" style="margin-bottom: 0">发送预览</div>
              <a-select
                v-model:value="previewLang"
                :options="previewLangOptions"
                size="small"
                style="width: 160px"
              />
            </div>
            <div class="preview-content">{{ previewText }}</div>
            <div v-if="previewFallback" class="text-12 text-gray-400 mt-6">
              当前语言未配置文案，以上预览为回退后的英文（English）模板
            </div>
            <div class="text-12 text-gray-400 mt-6">
              将以此内容发送至目标用户（邮箱 / 手机短信 / WhatsApp），实际通道按应用级配置执行
            </div>
          </div>
        </template>

        <!-- Tab 2：验证码规则（按已启用的通道类型自定义） -->
        <template v-else-if="item.key === 'rule'">
          <div class="text-12 text-gray-500 mb-12">
            仅可为已启用的通道类型自定义规则；未自定义的通道类型继承平台默认规则，规则按「场景 × 通道类型」生效。
          </div>

          <div v-if="!enabledTypeList.length" class="text-12 text-gray-400 py-8">
            当前应用未启用任何通道类型，请先在通道配置中启用后再自定义规则
          </div>
          <template v-else>
            <div
              v-for="type in enabledTypeList"
              :key="`rule-${type.value}`"
              class="rule-type-block"
            >
              <div class="rule-type-head">
                <a-tag :color="type.color">
                  <span class="inline-flex items-center">
                    <component :is="typeIconMap[type.value]" class="mr-4" />
                    {{ type.label }}
                  </span>
                </a-tag>
                <span class="text-12 text-gray-400">自定义规则</span>
                <a-switch
                  :checked="ruleCustom[type.value]"
                  size="small"
                  @change="(checked) => toggleRuleCustom(type.value, checked)"
                />
                <span v-if="!ruleCustom[type.value]" class="text-12 text-gray-400">当前继承平台默认规则</span>
              </div>

              <div v-if="!ruleCustom[type.value]" class="inherit-box">
                <div class="inherit-grid">
                  <div v-for="(cfg, key) in RULE_FIELDS" :key="key" class="inherit-item">
                    <span class="text-gray-500">{{ cfg.label }}</span>
                    <span class="font-500">{{ platformRuleOf(type.value)[key] }} {{ cfg.suffix }}</span>
                  </div>
                </div>
              </div>
              <div v-else class="rule-grid">
                <div v-for="(cfg, key) in RULE_FIELDS" :key="key" class="rule-field">
                  <label class="rule-label">{{ cfg.label }}</label>
                  <div class="flex items-center gap-8">
                    <a-input-number
                      v-model:value="ruleDraft[type.value][key]"
                      :min="cfg.min"
                      :max="cfg.max"
                      :precision="0"
                      style="width: 170px"
                    />
                    <span class="unit">{{ cfg.suffix }}</span>
                  </div>
                  <div class="field-hint">{{ cfg.hint }}</div>
                </div>
              </div>
            </div>
          </template>
        </template>
      </template>
    </a-tabs>

    <template #footer>
      <div class="flex justify-end gap-8">
        <a-button @click="visible = false">取消</a-button>
        <a-button type="primary" :loading="saving" @click="handleSave">确定</a-button>
      </div>
    </template>
  </a-drawer>
</template>

<script setup>
import { ref, reactive, computed, watch, h } from 'vue'
import { App } from 'antdv-next'
import {
  CloseOutlined, UpOutlined, DownOutlined,
  MailOutlined, MessageOutlined, WhatsAppOutlined,
} from '@antdv-next/icons'
import { saveAppScenario } from '@/api/verification.js'
import {
  SCENE_MAP, LANGUAGES, LANGUAGE_MAP, TEMPLATE_VARIABLES, RULE_FIELDS, CHANNEL_TYPES,
  REQUIRED_LANGUAGES, FALLBACK_LANGUAGE,
} from '@/views/verification/constants.js'

const props = defineProps({
  appCode: { type: String, default: '' },
  scenario: { type: Object, default: null },
  defaultRules: { type: Object, default: () => ({}) }, // 平台默认规则（按通道类型）
  enabledTypes: { type: Array, default: () => [] }, // 应用已启用的通道类型
  appName: { type: String, default: '' },
})
const emit = defineEmits(['saved'])
const visible = defineModel({ type: Boolean, default: false })
const { message } = App.useApp()

const activeTab = ref('template')
const saving = ref(false)
const focusLang = ref('zh')
const showOptional = ref(false)
const optionalLang = ref('ja')
const previewLang = ref('zh')

const tabItems = [
    { key: 'template', label: '模板文案' },
    { key: 'rule', label: '验证码规则' },
]

const optionalLanguages = LANGUAGES.filter(l => !REQUIRED_LANGUAGES.includes(l.value))
const optionalLangOptions = optionalLanguages.map(l => ({ label: l.label, value: l.value }))
const previewLangOptions = LANGUAGES.map(l => ({
    label: l.required ? `${l.label}（必填）` : `${l.label}（选填）`,
    value: l.value,
}))

const typeIconMap = { email: MailOutlined, sms: MessageOutlined, whatsapp: WhatsAppOutlined }
const TYPE_ORDER = CHANNEL_TYPES.map(t => t.value)
const RULE_KEYS = Object.keys(RULE_FIELDS)

const enabledTypeList = computed(() =>
    CHANNEL_TYPES.filter(t => (props.enabledTypes || []).includes(t.value))
)

const platformRuleOf = (type) => {
    const platform = props.defaultRules?.[type] || {}
    return Object.fromEntries(RULE_KEYS.map(k => [k, platform[k] ?? RULE_FIELDS[k].default]))
}

const local = reactive({
    scene: '',
    templates: {},
    rules: { email: null, sms: null, whatsapp: null },
})

const ruleCustom = reactive({ email: false, sms: false, whatsapp: false })
const ruleDraft = reactive({ email: {}, sms: {}, whatsapp: {} })

const copyRuleDraft = (rules) => {
    for (const type of TYPE_ORDER) {
        const saved = rules?.[type]
        if (saved) {
            ruleCustom[type] = true
            ruleDraft[type] = { ...platformRuleOf(type), ...saved }
        } else {
            ruleCustom[type] = false
            ruleDraft[type] = { ...platformRuleOf(type) }
        }
    }
}

const initFromProps = () => {
    const sc = props.scenario || {}
    local.scene = sc.scene || ''
    local.templates = { ...(sc.templates || {}) }
    LANGUAGES.forEach(l => {
        if (local.templates[l.value] === undefined) local.templates[l.value] = ''
    })
    copyRuleDraft(sc.rules || {})
    activeTab.value = 'template'
    focusLang.value = 'zh'
    previewLang.value = 'zh'
    showOptional.value = false
    const firstConfiguredOptional = optionalLanguages.find(l => (local.templates[l.value] || '').trim())
    optionalLang.value = firstConfiguredOptional?.value || 'ja'
}

watch(visible, (val) => {
    if (val) initFromProps()
})

const configuredOptionalLangs = computed(() =>
    optionalLanguages.filter(l => (local.templates[l.value] || '').trim()).map(l => l.value)
)

const insertVariable = (v) => {
    const lang = focusLang.value || 'zh'
    const cur = local.templates[lang] || ''
    local.templates[lang] = `${cur}${cur && !cur.endsWith(' ') ? ' ' : ''}${v}`
}

const toggleRuleCustom = (type, checked) => {
    ruleCustom[type] = checked
}

// 预览：当前预览语言未配置时使用保底英文模板
const previewFallback = computed(() => {
    if ((local.templates[previewLang.value] || '').trim()) return false
    if (previewLang.value === FALLBACK_LANGUAGE) return false
    return !!(local.templates[FALLBACK_LANGUAGE] || '').trim()
})
const previewText = computed(() => {
    const own = (local.templates[previewLang.value] || '').trim()
    const tpl = own || (local.templates[FALLBACK_LANGUAGE] || '').trim() || (local.templates.zh || '').trim()
    if (!tpl) return '（暂无模板内容）'
    return tpl
        .replaceAll('{code}', '123456')
        .replaceAll('{minutes}', '5')
        .replaceAll('{appName}', props.appName || '应用名称')
})

// ---------- 校验 ----------
const validateTemplate = (text, langLabel, required) => {
    const val = (text || '').trim()
    if (!val) return required ? `请填写${langLabel}文案` : ''
    if (!val.includes('{code}')) return `${langLabel}模板必须包含 {code} 变量`
    const supported = TEMPLATE_VARIABLES.map(v => v.slice(1, -1))
    const vars = [...val.matchAll(/\{([^{}]+)\}/g)].map(m => m[1])
    const bad = vars.find(v => !supported.includes(v))
    if (bad) return `不支持的变量：{${bad}}，可用变量：{${supported.join('}、{')}}`
    return ''
}

const handleSave = async () => {
    // 1. 模板校验
    for (const lang of LANGUAGES) {
        const err = validateTemplate(local.templates[lang.value], lang.label, !!lang.required)
        if (err) {
            activeTab.value = 'template'
            if (!lang.required) {
                showOptional.value = true
                optionalLang.value = lang.value
            } else {
                focusLang.value = lang.value
            }
            message.error(err)
            return
        }
    }
    // 2. 规则校验（仅已启用通道类型可自定义）
    const rules = { email: null, sms: null, whatsapp: null }
    const enabled = props.enabledTypes || []
    for (const type of TYPE_ORDER) {
        if (!enabled.includes(type) || !ruleCustom[type]) continue
        const rule = {}
        for (const [key, cfg] of Object.entries(RULE_FIELDS)) {
            const v = Number(ruleDraft[type][key])
            if (Number.isNaN(v) || v < cfg.min || v > cfg.max) {
                activeTab.value = 'rule'
                message.error(`${cfg.label}需在 ${cfg.min}–${cfg.max} ${cfg.suffix}之间`)
                return
            }
            rule[key] = v
        }
        rules[type] = rule
    }

    const payload = {
        appCode: props.appCode,
        scenario: {
            scene: local.scene,
            templates: Object.fromEntries(
                Object.entries(local.templates).filter(([, v]) => (v || '').trim())
            ),
            rules,
        },
    }
    saving.value = true
    try {
        const res = await saveAppScenario(payload)
        if (res.code === 0) {
            message.success(`【${SCENE_MAP[local.scene]?.label || local.scene}】场景配置已保存`)
            visible.value = false
            emit('saved')
        }
    } catch (e) {
        message.error('保存失败，请重试')
    } finally {
        saving.value = false
    }
}
</script>

<style scoped lang="scss">
.var-bar {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 6px;
    margin-bottom: 12px;
}

.tpl-field {
    margin-bottom: 12px;
}

.tpl-label,
.rule-label {
    display: block;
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
}

.optional-head {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 6px 0;
}

.optional-box {
    background: #fafafa;
    border-radius: 8px;
    padding: 12px 14px;
    margin-top: 4px;
}

.preview-box {
    background: #fafafa;
    border: 1px dashed #e5e5e5;
    border-radius: 8px;
    padding: 12px 14px;
}

.preview-title {
    font-size: 12px;
    color: #999;
}

.preview-content {
    font-size: 13px;
    color: #262626;
    line-height: 1.7;
    white-space: pre-wrap;
    word-break: break-word;
}

.rule-type-block {
    padding: 12px 0 16px;
    border-bottom: 1px solid #f5f5f5;

    &:last-child {
        border-bottom: none;
        padding-bottom: 8px;
    }
}

.rule-type-head {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-bottom: 10px;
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
</style>
