<script setup>
import { nextTick, onMounted, reactive, ref } from 'vue'
import { App } from 'antdv-next'
import { PlusOutlined } from '@antdv-next/icons'
import dayjs from 'dayjs'
import { getAlertConfig, saveAlertConfig } from '@/api/customer/admin/csSettings.js'
import { getCsEnterpriseOptions } from '@/api/customer/admin/csAdmin.js'

const { message } = App.useApp()
const loading = ref(false)
const saving = ref(false)
const companyId = ref(undefined)
const companyOptions = ref([])
const companyLoading = ref(false)
const recipients = ref([])
const lastSentAt = ref(0)
const updatedAt = ref(0)
const newRecipient = ref('')
const showRecipientInput = ref(false)
const recipientInputRef = ref(null)
const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const form = reactive({
  enabled: false,
  threshold: 10,
  windowSeconds: 300,
  cooldownSeconds: 300,
})

async function fetchCompanyOptions() {
  if (companyOptions.value.length) return
  companyLoading.value = true
  try {
    const res = await getCsEnterpriseOptions({})
    if (res.code !== 0) return
    companyOptions.value = (res.data?.list || []).map((item) => ({
      value: String(item.companyId),
      label: item.name || String(item.companyId),
    }))
  } finally {
    companyLoading.value = false
  }
}

function resetConfig() {
  form.enabled = false
  form.threshold = 10
  form.windowSeconds = 300
  form.cooldownSeconds = 300
  recipients.value = []
  lastSentAt.value = 0
  updatedAt.value = 0
}

async function fetchConfig() {
  if (!companyId.value) {
    resetConfig()
    return
  }
  loading.value = true
  try {
    const res = await getAlertConfig({ companyId: companyId.value })
    if (res.code !== 0) return
    const d = res.data || {}
    form.enabled = !!d.enabled
    form.threshold = d.threshold || 10
    form.windowSeconds = d.windowSeconds || 300
    form.cooldownSeconds = d.cooldownSeconds || 300
    recipients.value = [...(d.recipients || [])]
    lastSentAt.value = d.lastSentAt || 0
    updatedAt.value = d.updatedAt || 0
  } finally {
    loading.value = false
  }
}

function formatTs(ts) {
  if (!ts) return '-'
  return dayjs(ts * 1000).format('YYYY-MM-DD HH:mm:ss')
}

function showInput() {
  showRecipientInput.value = true
  nextTick(() => recipientInputRef.value?.focus?.())
}

function addRecipient() {
  const value = newRecipient.value.trim()
  if (!value) {
    showRecipientInput.value = false
    newRecipient.value = ''
    return
  }
  if (!emailRegex.test(value)) {
    message.warning('邮箱格式不正确')
    return
  }
  if (recipients.value.includes(value)) {
    message.warning('邮箱已存在')
    showRecipientInput.value = false
    newRecipient.value = ''
    return
  }
  recipients.value.push(value)
  newRecipient.value = ''
  showRecipientInput.value = false
}

function removeRecipient(idx) {
  recipients.value.splice(idx, 1)
}

async function save() {
  if (!companyId.value) {
    message.error('请先选择企业')
    return
  }
  if (form.enabled && recipients.value.length === 0) {
    message.error('启用告警必须配置至少一个收件人')
    return
  }
  saving.value = true
  try {
    const res = await saveAlertConfig({
      companyId: companyId.value,
      ...form,
      recipients: recipients.value,
    })
    if (res.code !== 0) return
    const d = res.data || {}
    lastSentAt.value = d.lastSentAt || 0
    if (d.updatedAt) updatedAt.value = d.updatedAt
    message.success('保存成功')
  } finally {
    saving.value = false
  }
}

onMounted(async () => {
  await fetchCompanyOptions()
  if (companyOptions.value.length === 1) {
    companyId.value = companyOptions.value[0].value
    await fetchConfig()
  }
})
</script>

<template>
  <hmContainer>
    <a-card variant="borderless">
      <a-spin :spinning="loading">
        <a-form layout="vertical" style="max-width: 640px">
          <a-form-item label="企业" required>
            <a-select
              v-model:value="companyId"
              :options="companyOptions"
              :loading="companyLoading"
              placeholder="请选择要配置告警的客服企业"
              show-search
              option-filter-prop="label"
              style="width: 320px"
              @change="fetchConfig"
            />
            <span class="c-secondary" style="font-size: 12px; margin-left: 12px">
              默认组告警按企业独立配置
            </span>
          </a-form-item>
          <a-form-item label="启用告警">
            <div class="flex items-center gap-12">
              <a-switch v-model:checked="form.enabled" />
              <span class="c-secondary" style="font-size: 12px">关闭后即使触发阈值也不会发送邮件</span>
            </div>
          </a-form-item>
          <a-form-item label="兜底阈值（次）">
            <div class="flex items-center gap-12">
              <a-input-number v-model:value="form.threshold" :min="1" :max="10000" style="width: 200px" />
              <span class="c-secondary" style="font-size: 12px">窗口内累计达到该次数即触发</span>
            </div>
          </a-form-item>
          <a-form-item label="滚动窗口（秒）">
            <a-input-number v-model:value="form.windowSeconds" :min="60" :max="86400" style="width: 200px" />
          </a-form-item>
          <a-form-item label="冷却时长（秒）">
            <div class="flex items-center gap-12">
              <a-input-number v-model:value="form.cooldownSeconds" :min="60" :max="86400" style="width: 200px" />
              <span class="c-secondary" style="font-size: 12px">上次告警后多久内不重复发送</span>
            </div>
          </a-form-item>
          <a-form-item label="收件人">
            <div class="flex flex-wrap items-center gap-8">
              <a-tag v-for="(email, idx) in recipients" :key="email" closable @close="removeRecipient(idx)">
                {{ email }}
              </a-tag>
              <a-input
                v-if="showRecipientInput"
                ref="recipientInputRef"
                v-model:value="newRecipient"
                size="small"
                style="width: 220px"
                placeholder="输入邮箱地址"
                @press-enter="addRecipient"
                @blur="addRecipient"
              />
              <a-button v-else size="small" @click="showInput">
                <template #icon><PlusOutlined /></template>
                添加收件人
              </a-button>
            </div>
          </a-form-item>
          <a-form-item v-if="lastSentAt" label="上次告警时间">
            <span class="c-secondary">{{ formatTs(lastSentAt) }}</span>
          </a-form-item>
          <a-form-item v-if="updatedAt" label="更新时间">
            <span class="c-secondary">{{ formatTs(updatedAt) }}</span>
          </a-form-item>
          <a-form-item>
            <a-button type="primary" :loading="saving" @click="save">保存</a-button>
          </a-form-item>
        </a-form>
      </a-spin>
    </a-card>
  </hmContainer>
</template>
