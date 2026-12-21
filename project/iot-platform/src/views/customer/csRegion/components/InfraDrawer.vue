<script setup>
import { ref, reactive, computed, watch } from 'vue'
import { App } from 'antdv-next'
import { PlusOutlined, ReloadOutlined, CheckOutlined, StarOutlined, DeleteOutlined, EditOutlined } from '@antdv-next/icons'
import {
  listInfraConfigs,
  createInfraConfig,
  updateInfraConfig,
  deleteInfraConfig,
  setDefaultInfra,
  verifyInfraConfig,
  getInfraStatus,
} from '@/api/customer/csInfra.js'

const open = defineModel('open', { type: Boolean, default: false })
const props = defineProps({
  regionCode: { type: String, default: '' },
  regionName: { type: String, default: '' },
})

const { message, modal } = App.useApp()

const typeOptions = [
  { value: 'llm', label: 'LLM 大模型' },
  { value: 'vector_db', label: '向量数据库' },
  { value: 's3', label: 'S3 对象存储' },
  { value: 'translation_api', label: '翻译 API' },
  { value: 'translation_llm', label: '翻译 LLM' },
]

const typeFields = {
  llm: [
    { key: 'provider', label: '供应商类型' },
    { key: 'model', label: '模型名称' },
    { key: 'api_key', label: 'API Key' },
    { key: 'api_url', label: 'API 端点' },
  ],
  vector_db: [
    { key: 'connection_url', label: '连接地址' },
    { key: 'api_key', label: 'API Key' },
    { key: 'database_name', label: '数据库名称' },
  ],
  s3: [
    { key: 'provider', label: '存储供应商' },
    { key: 'endpoint_url', label: '端点地址' },
    { key: 'region', label: '区域' },
    { key: 'bucket_name', label: '存储桶名称' },
    { key: 'access_key', label: 'Access Key' },
    { key: 'secret_key', label: 'Secret Key' },
  ],
  translation_llm: [
    { key: 'provider', label: '供应商类型' },
    { key: 'model', label: '模型名称' },
    { key: 'api_key', label: 'API Key' },
    { key: 'api_url', label: 'API 端点' },
  ],
  translation_api: [
    { key: 'provider', label: '翻译供应商' },
    { key: 'api_key', label: 'API Key' },
    { key: 'api_url', label: 'API 端点' },
  ],
}

const activeType = ref('llm')
const loading = ref(false)
const list = ref([])
const status = ref(null)

const columns = [
  { title: '配置名称', dataIndex: 'configName', key: 'configName', width: 160 },
  { title: '配置摘要', key: 'summary', width: 260 },
  { title: '验证状态', key: 'status', width: 100, align: 'center' },
  { title: '默认', key: 'isDefault', width: 80, align: 'center' },
  { title: '操作', key: 'action', fixed: 'right', width: 250, align: 'center' },
]

const currentFields = computed(() => typeFields[activeType.value] || [])

async function load() {
  if (!props.regionCode) return
  loading.value = true
  try {
    const [listRes, statusRes] = await Promise.all([
      listInfraConfigs({ regionCode: props.regionCode, configType: activeType.value }),
      getInfraStatus({ regionCode: props.regionCode }),
    ])
    if (listRes.code === 0) list.value = listRes.data?.list || []
    if (statusRes.code === 0) status.value = statusRes.data || null
  } finally {
    loading.value = false
  }
}

watch(open, (val) => {
  if (val) {
    activeType.value = 'llm'
    load()
  }
})

watch(activeType, load)

function statusText(s) {
  return { verified: '已验证', unverified: '未验证', failed: '失败' }[s] || s
}

function statusColor(s) {
  return { verified: 'success', unverified: 'default', failed: 'error' }[s] || 'default'
}

function summary(record) {
  const data = record.configData || {}
  const parts = Object.keys(data)
    .filter((k) => !/key|secret/i.test(k) && data[k])
    .slice(0, 2)
    .map((k) => data[k])
  return parts.length ? parts.join(' / ') : '-'
}

// ---- 新增 / 编辑 ----
const formOpen = ref(false)
const formMode = ref('create')
const formSaving = ref(false)
const formRef = ref()
const form = reactive({ id: 0, configName: '', configData: {} })

const formRules = {
  configName: [{ required: true, message: '请输入配置名称', trigger: 'blur' }],
}

function resetFormData() {
  form.configData = {}
  currentFields.value.forEach((f) => {
    form.configData[f.key] = ''
  })
}

function openCreate() {
  formMode.value = 'create'
  form.id = 0
  form.configName = ''
  resetFormData()
  formOpen.value = true
}

function openEdit(record) {
  formMode.value = 'edit'
  form.id = record.id
  form.configName = record.configName
  form.configData = {}
  currentFields.value.forEach((f) => {
    form.configData[f.key] = record.configData?.[f.key] || ''
  })
  formOpen.value = true
}

async function handleSave() {
  await formRef.value.validate()
  formSaving.value = true
  try {
    if (formMode.value === 'create') {
      const res = await createInfraConfig({
        regionCode: props.regionCode,
        configType: activeType.value,
        configName: form.configName,
        configData: { ...form.configData },
      })
      if (res.code !== 0) return
      message.success('已新增')
    } else {
      const res = await updateInfraConfig({
        id: form.id,
        configName: form.configName,
        configData: { ...form.configData },
      })
      if (res.code !== 0) return
      message.success('已保存')
    }
    formOpen.value = false
    load()
  } finally {
    formSaving.value = false
  }
}

function handleDelete(record) {
  modal.confirm({
    title: `确认删除「${record.configName}」？`,
    okText: '删除',
    okButtonProps: { danger: true },
    cancelText: '取消',
    onOk: async () => {
      const res = await deleteInfraConfig({ id: record.id })
      if (res.code !== 0) return
      message.success('已删除')
      load()
    },
  })
}

async function handleSetDefault(record) {
  const res = await setDefaultInfra({ id: record.id })
  if (res.code !== 0) return
  message.success('已设为默认')
  load()
}

async function handleVerify(record) {
  const res = await verifyInfraConfig({ id: record.id })
  if (res.code !== 0) return
  message.success(res.data?.message || '验证通过')
  load()
}
</script>

<template>
  <a-drawer
    v-model:open="open"
    :title="`基础设施配置 - ${regionName || regionCode}`"
    :size="820"
    :mask-closable="false"
    destroy-on-hidden
  >
    <a-spin :spinning="loading">
      <div v-if="status?.warnings?.length" class="mb-12">
        <a-alert type="warning" show-icon :message="status.warnings.join('；')" />
      </div>

      <div class="flex items-center gap-12 mb-12">
        <a-select v-model:value="activeType" :options="typeOptions" style="width: 160px" />
        <a-button @click="load">
          <template #icon><ReloadOutlined /></template>
          刷新
        </a-button>
        <div class="flex-1"></div>
        <a-button type="primary" @click="openCreate">
          <template #icon><PlusOutlined /></template>
          添加配置
        </a-button>
      </div>

      <a-table
        :data-source="list"
        :columns="columns"
        row-key="id"
        bordered
        size="middle"
        :scroll="{ x: 830 }"
        :pagination="false"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'summary'">{{ summary(record) }}</template>
          <template v-else-if="column.key === 'status'">
            <a-tag :color="statusColor(record.status)">{{ statusText(record.status) }}</a-tag>
          </template>
          <template v-else-if="column.key === 'isDefault'">
            <a-tag v-if="record.isDefault" color="success">默认</a-tag>
            <span v-else class="c-secondary">-</span>
          </template>
          <template v-else-if="column.key === 'action'">
            <a-space :size="8">
              <a-button type="link" size="small" class="p-0" @click="handleVerify(record)">
                <template #icon><CheckOutlined /></template>
                验证连通性
              </a-button>
              <a-button
                v-if="record.configType === 'llm' && !record.isDefault"
                type="link"
                size="small"
                class="p-0"
                @click="handleSetDefault(record)"
              >
                <template #icon><StarOutlined /></template>
                设为默认
              </a-button>
              <a-button type="link" size="small" class="p-0" @click="openEdit(record)">
                <template #icon><EditOutlined /></template>
                编辑
              </a-button>
              <a-button type="link" size="small" class="p-0" danger @click="handleDelete(record)">
                <template #icon><DeleteOutlined /></template>
                删除
              </a-button>
            </a-space>
          </template>
        </template>
        <template #emptyText>
          <a-empty v-if="!loading" description="暂无配置" />
        </template>
      </a-table>
    </a-spin>

    <a-modal
      v-model:open="formOpen"
      :title="formMode === 'create' ? '添加配置' : '编辑配置'"
      :width="560"
      :mask="{ closable: false }"
      destroy-on-hidden
    >
      <a-form ref="formRef" :model="form" :rules="formRules" layout="vertical">
        <a-form-item label="配置名称" name="configName">
          <a-input v-model:value="form.configName" placeholder="如：GPT-4o、Qdrant-北美" />
        </a-form-item>
        <a-form-item v-for="field in currentFields" :key="field.key" :label="field.label">
          <a-input v-model:value="form.configData[field.key]" :placeholder="field.label" />
        </a-form-item>
      </a-form>
      <template #footer>
        <a-button @click="formOpen = false">取消</a-button>
        <a-button type="primary" :loading="formSaving" @click="handleSave">确定</a-button>
      </template>
    </a-modal>
  </a-drawer>
</template>
