<script setup>
import { ref, reactive, computed, h } from 'vue'
import { App, Button as AButton, Tag as ATag } from 'antdv-next'
import { EditOutlined, CopyOutlined, CloseOutlined, ReloadOutlined, SaveOutlined } from '@antdv-next/icons'
import { updateSaasInfo } from '@/api/saas/selfSaas.js'
import { useClipboard } from '@vueuse/core'

const props = defineProps({
  data: { type: Object, required: true },
  disabled: { type: Boolean, default: false }
})

const emit = defineEmits(['update', 'resubmit'])

const { message } = App.useApp()
const { copy } = useClipboard({})

const statusTagColor = computed(() => {
  const map = { 0: 'warning', 1: 'success', 2: 'red', 3: 'default' }
  return map[props.data.status] || 'default'
})

const statusLabel = computed(() => {
  const map = { 0: '待审核', 1: '已生效', 2: '已驳回', 3: '已停用' }
  return map[props.data.status] || '未知'
})

const editVisible = ref(false)
const submitting = ref(false)
const formRef = ref(null)

const form = reactive({
  appName: '',
  appDescription: '',
  enableCallback: 0,
  callbackUrl: ''
})

const rules = {
  appName: [
    { required: true, message: '请输入应用名称', trigger: 'blur' },
    { max: 100, message: '应用名称不超过100个字符', trigger: 'blur' }
  ],
  appDescription: [
    { max: 500, message: '应用描述不超过500个字符', trigger: 'blur' }
  ],
  callbackUrl: [
    {
      validator: async (_rule, value) => {
        if (form.enableCallback === 1 && !value) {
          return Promise.reject(new Error('开启回调时回调地址必填'))
        }
        if (value) {
          try { new URL(value) } catch { return Promise.reject(new Error('请输入正确的URL格式')) }
        }
        return Promise.resolve()
      },
      trigger: 'blur'
    }
  ]
}

const detailItems = computed(() => {
  const items = [
    { key: 'appName', label: '应用名称', content: props.data.appName || '—' },
    {
      key: 'saasId',
      label: 'SaaS ID',
      content: props.data.saasId
        ? h('span', null, [
            h('span', { class: 'monospace' }, props.data.saasId),
            h(AButton, { type: 'link', size: 'small', class: 'ml-8', icon: h(CopyOutlined), onClick: () => copyText(props.data.saasId) })
          ])
        : h('span', { class: 'text-muted' }, '—')
    },
    { key: 'appDescription', label: '应用描述', content: props.data.appDescription ? props.data.appDescription : h('span', { class: 'text-muted' }, '—') },
    {
      key: 'callback',
      label: '回调状态',
      content: h(ATag, { color: props.data.enableCallback ? 'success' : 'default' }, () => props.data.enableCallback ? '已开启' : '已关闭')
    },
    ...(props.data.enableCallback ? [{ key: 'callbackUrl', label: '回调地址', content: props.data.callbackUrl ? h('span', { class: 'monospace' }, props.data.callbackUrl) : '—' }] : []),
    { key: 'auditTime', label: '注册时间', content: formatTime(props.data.auditTime) },
    ...(props.data.status === 2 ? [{ key: 'rejectReason', label: '驳回原因', content: h('span', { class: 'reject-reason-text' }, props.data.rejectReason) }] : [])
  ]
  return items
})

function openEdit() {
  form.appName = props.data.appName || ''
  form.appDescription = props.data.appDescription || ''
  form.enableCallback = props.data.enableCallback || 0
  form.callbackUrl = props.data.callbackUrl || ''
  editVisible.value = true
}

async function handleSubmit() {
  const valid = await formRef.value?.validate().catch(() => false)
  if (!valid) return
  submitting.value = true
  try {
    const params = {}
    params.enableCallback = form.enableCallback
    if (form.appName !== props.data.appName) params.appName = form.appName
    if (form.appDescription !== props.data.appDescription) params.appDescription = form.appDescription
    if (form.enableCallback === 1) {
      if (form.callbackUrl !== props.data.callbackUrl) params.callbackUrl = form.callbackUrl
    }
    if (Object.keys(params).length === 0) { editVisible.value = false; return }
    const res = await updateSaasInfo(params)
    if (res.code === 0) {
      message.success('保存成功')
      editVisible.value = false
      emit('update')
    } else {
      message.error(res.message || '保存失败')
    }
  } catch {
    message.error('网络错误')
  } finally {
    submitting.value = false
  }
}

async function copyText(text) {
  try {
    console.log(text)
    await copy(text)
    message.success('已复制')
  } catch {
    message.error('复制失败，请手动复制')
  }
}

function formatTime(ts) {
  if (!ts) return '—'
  return new Date(ts * 1000).toLocaleString('zh-CN')
}
</script>

<template>
  <a-card hoverable class="info-card">
    <template #title>
      <div class="card-header">
        <div class="card-header-left">
          <span class="card-title">基本信息</span>
          <a-tag :color="statusTagColor">{{ statusLabel }}</a-tag>
          <a-button v-if="data.status === 2" type="primary" size="small" @click="$emit('resubmit')"><template #icon><ReloadOutlined /></template>重新提交</a-button>
        </div>
        <a-button :disabled="disabled" type="link" @click="openEdit">
          <template #icon><EditOutlined /></template>
          编辑
        </a-button>
      </div>
    </template>

    <a-descriptions :column="1" bordered :items="detailItems" />

    <!-- 编辑抽屉 -->
    <a-drawer v-model:open="editVisible" title="编辑 SaaS 信息" :size="520" :mask="{ closable: false }">
      <a-form ref="formRef" :model="form" :rules="rules" :label-col="{ flex: '120px' }">
        <a-form-item label="应用名称" name="appName">
          <a-input v-model:value="form.appName" placeholder="请输入应用名称" :maxlength="100" show-count />
        </a-form-item>
        <a-form-item label="应用描述" name="appDescription">
          <a-textarea v-model:value="form.appDescription" :rows="4" placeholder="请输入应用描述" :maxlength="500" show-count />
        </a-form-item>
        <a-divider title-placement="start">回调配置</a-divider>
        <a-form-item label="开启回调" name="enableCallback">
          <a-switch v-model:checked="form.enableCallback" :checked-value="1" :un-checked-value="0" />
        </a-form-item>
        <template v-if="form.enableCallback === 1">
          <a-form-item label="回调地址" name="callbackUrl" :required="form.enableCallback === 1">
            <a-input v-model:value="form.callbackUrl" placeholder="https://example.com/callback" />
          </a-form-item>
        </template>
      </a-form>
      <template #footer>
        <a-button @click="editVisible = false"><template #icon><CloseOutlined /></template>取消</a-button>
        <a-button type="primary" :loading="submitting" @click="handleSubmit"><template #icon><SaveOutlined /></template>保存</a-button>
      </template>
    </a-drawer>
  </a-card>
</template>

<style scoped>
.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.card-header-left {
  display: flex;
  align-items: center;
  gap: 10px;
}

.reject-reason-text {
  color: #f56c6c;
}

.card-title {
  font-size: 15px;
  font-weight: 600;
  color: #303133;
}

.monospace {
  font-family: 'Courier New', Consolas, monospace;
  font-size: 12px;
  background: #f0f2f5;
  padding: 2px 8px;
  border-radius: 4px;
  word-break: break-all;
}

.text-muted {
  color: #c0c4cc;
}

</style>
