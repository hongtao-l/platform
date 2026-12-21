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
      <span class="text-16 font-600">默认规则</span>
    </template>
    <template #extra>
      <a-button type="text" size="small" @click="handleCancel">
        <template #icon><CloseOutlined /></template>
      </a-button>
    </template>

    <a-result
      v-if="loadError"
      status="error"
      title="规则加载失败"
      sub-title="请检查网络后重试"
    >
      <template #extra>
        <a-button type="primary" @click="loadRules">重试</a-button>
      </template>
    </a-result>

    <a-spin v-else :spinning="loading">
      <div class="rule-tip-top">
        按通道类型分别配置全平台默认验证码规则；应用未单独覆盖时使用对应通道类型的默认值。
      </div>

      <a-tabs v-model:active-key="activeType" :items="tabItems">
        <template #contentRender="{ item }">
          <template v-if="rules[item.key]">
            <div class="rule-grid">
              <a-form-item v-for="(cfg, key) in RULE_FIELDS" :key="key" :label="cfg.label">
                <div class="flex items-center gap-8">
                  <a-input-number
                    v-model:value="rules[item.key][key]"
                    :min="cfg.min"
                    :max="cfg.max"
                    :precision="0"
                    style="width: 200px"
                  />
                  <span class="unit">{{ cfg.suffix }}</span>
                </div>
                <div class="field-hint">{{ cfg.hint }}</div>
              </a-form-item>
            </div>
            <div class="field-hint mt-4">模板缺失语言回退：未配置的语言模板将统一回退英文（English）</div>
          </template>
        </template>
      </a-tabs>

      <div class="rule-tip">
        应用可在「应用配置 → 验证码」中按场景覆盖以上规则，未覆盖项继承场景首选通道类型的默认规则。
      </div>
    </a-spin>

    <template #footer>
      <div class="flex justify-end gap-8">
        <a-button @click="handleCancel">取消</a-button>
        <a-button type="primary" :loading="saving" :disabled="!isDirty" @click="handleSave">保存</a-button>
      </div>
    </template>
  </a-drawer>
</template>

<script setup>
import { ref, reactive, computed, watch } from 'vue'
import { App } from 'antdv-next'
import { CloseOutlined } from '@antdv-next/icons'
import { getDefaultRule, saveDefaultRule } from '@/api/verification.js'
import { CHANNEL_TYPES, RULE_FIELDS } from '../../constants.js'

const emit = defineEmits(['saved'])
const visible = defineModel({ type: Boolean, default: false })
const { message, modal } = App.useApp()

// 兜底默认值（接口返回缺失字段时使用）
const FALLBACK_RULES = {
    email: { length: 6, expireMinutes: 10, cooldownSeconds: 60, dailyLimit: 10, maxVerifyAttempts: 5 },
    sms: { length: 6, expireMinutes: 5, cooldownSeconds: 60, dailyLimit: 10, maxVerifyAttempts: 5 },
    whatsapp: { length: 6, expireMinutes: 5, cooldownSeconds: 30, dailyLimit: 5, maxVerifyAttempts: 3 },
}

const loading = ref(false)
const saving = ref(false)
const loadError = ref(false)
const activeType = ref('email')

const tabItems = CHANNEL_TYPES.map(t => ({ key: t.value, label: t.label }))

const rules = reactive({
    email: { ...FALLBACK_RULES.email },
    sms: { ...FALLBACK_RULES.sms },
    whatsapp: { ...FALLBACK_RULES.whatsapp },
})
const snapshot = ref('')

const currentSnapshot = () => JSON.stringify(rules)
const isDirty = computed(() => currentSnapshot() !== snapshot.value)

const loadRules = async () => {
    loading.value = true
    loadError.value = false
    try {
        const res = await getDefaultRule()
        if (res.code === 0 && res.data) {
            for (const type of ['email', 'sms', 'whatsapp']) {
                rules[type] = { ...FALLBACK_RULES[type], ...(res.data[type] || {}) }
            }
            snapshot.value = currentSnapshot()
        } else {
            loadError.value = true
        }
    } catch (e) {
        loadError.value = true
    } finally {
        loading.value = false
    }
}

watch(visible, (val) => {
    if (!val) return
    activeType.value = 'email'
    loadRules()
})

const handleCancel = () => {
    if (!isDirty.value) {
        visible.value = false
        return
    }
    modal.confirm({
        title: '放弃编辑？',
        content: '当前有未保存的修改，关闭后将丢失。',
        okText: '放弃',
        cancelText: '继续编辑',
        onOk: () => { visible.value = false },
    })
}

const handleSave = async () => {
    const payload = {}
    for (const type of ['email', 'sms', 'whatsapp']) {
        payload[type] = {}
        for (const [key, cfg] of Object.entries(RULE_FIELDS)) {
            const raw = Number(rules[type][key])
            const v = Math.min(cfg.max, Math.max(cfg.min, Number.isNaN(raw) ? cfg.default : raw))
            rules[type][key] = v
            payload[type][key] = v
        }
    }
    saving.value = true
    try {
        const res = await saveDefaultRule(payload)
        if (res.code === 0) {
            snapshot.value = currentSnapshot()
            message.success('保存成功')
            emit('saved')
            visible.value = false
        }
    } catch (e) {
        message.error('保存失败，请重试')
    } finally {
        saving.value = false
    }
}
</script>

<style scoped lang="scss">
.rule-tip-top {
    font-size: 12px;
    color: #8c8c8c;
    line-height: 1.6;
    margin-bottom: 8px;
}

.rule-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 0 24px;
}

.unit {
    font-size: 13px;
    color: #666;
}

.field-hint {
    font-size: 12px;
    color: #999;
    line-height: 1.6;
    margin-top: 4px;
}

.rule-tip {
    background: #fafafa;
    border-radius: 6px;
    padding: 10px 12px;
    font-size: 12px;
    color: #8c8c8c;
    line-height: 1.6;
    margin-top: 8px;
}
</style>
