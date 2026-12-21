<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { App } from 'antdv-next'
import { PlusOutlined, KeyOutlined, EditOutlined, DeleteOutlined, CloudServerOutlined } from '@antdv-next/icons'
import dayjs from 'dayjs'
import InfraDrawer from './components/InfraDrawer.vue'
import {
  getRegionList,
  createRegion,
  updateRegion,
  deleteRegion,
  getRegionLicenses,
  generateLicense,
  revokeLicense,
} from '@/api/customer/csRegion.js'

const { message, modal } = App.useApp()

const list = ref([])
const loading = ref(false)

const columns = [
  { title: '区域编码', dataIndex: 'regionCode', key: 'regionCode', width: 130 },
  { title: '显示名称', dataIndex: 'displayName', key: 'displayName' },
  { title: 'API 端点', dataIndex: 'apiEndpoint', key: 'apiEndpoint', width: 240, ellipsis: true },
  { title: '健康状态', key: 'healthStatus', width: 100, align: 'center' },
  { title: '最后心跳', key: 'lastHeartbeatAt', width: 170 },
  { title: '中心节点', key: 'isCentral', width: 90, align: 'center' },
  { title: '操作', key: 'action', fixed: 'right', width: 420, align: 'center' },
]

async function fetchList() {
  loading.value = true
  try {
    const res = await getRegionList({})
    if (res.code !== 0) return
    list.value = res.data?.list || []
  } finally {
    loading.value = false
  }
}

function healthText(status) {
  return { healthy: '健康', unhealthy: '异常', unknown: '未知' }[status] || '未知'
}

function healthColor(status) {
  return { healthy: 'success', unhealthy: 'error', unknown: 'default' }[status] || 'default'
}

function licenseStatusText(status) {
  return { unused: '未使用', active: '已激活', revoked: '已吊销', expired: '已过期' }[status] || status
}

function licenseStatusColor(status) {
  return { unused: 'default', active: 'success', revoked: 'error', expired: 'warning' }[status] || 'default'
}

function formatTs(ts) {
  if (!ts) return '-'
  return dayjs(ts * 1000).format('YYYY-MM-DD HH:mm:ss')
}

function formatCapabilities(val) {
  if (!val) return '-'
  try {
    const arr = JSON.parse(val)
    if (Array.isArray(arr)) return arr.join('，') || '-'
  } catch {
    // 非 JSON 数组时原样展示
  }
  return val
}

// ---- 区域详情 ----
const detailOpen = ref(false)
const detail = ref(null)

const detailItems = computed(() => {
  const row = detail.value || {}
  return [
    { key: 'regionCode', label: '区域编码', content: row.regionCode || '-' },
    { key: 'displayName', label: '显示名称', content: row.displayName || '-' },
    { key: 'apiEndpoint', label: 'API 端点', content: row.apiEndpoint || '-', span: 2 },
    { key: 'healthStatus', label: '健康状态', content: row.healthStatus },
    { key: 'isCentral', label: '中心节点', content: row.isCentral ? '是' : '否' },
    { key: 'version', label: '版本', content: row.version || '-' },
    { key: 'lastHeartbeatAt', label: '最后心跳', content: formatTs(row.lastHeartbeatAt) },
    { key: 'capabilities', label: '能力', content: formatCapabilities(row.capabilities), span: 2 },
    { key: 'createdAt', label: '创建时间', content: formatTs(row.createdAt) },
    { key: 'updatedAt', label: '更新时间', content: formatTs(row.updatedAt) },
  ]
})

function openDetail(record) {
  detail.value = record
  detailOpen.value = true
}

// ---- 新增 / 编辑 ----
const formOpen = ref(false)
const formMode = ref('create')
const formSaving = ref(false)
const formRef = ref()
const form = reactive({
  regionCode: '',
  displayName: '',
  apiEndpoint: '',
  isCentral: false,
  healthStatus: 'unknown',
})

const formRules = {
  regionCode: [
    { required: true, message: '请输入区域编码', trigger: 'blur' },
    { pattern: /^[a-z0-9]{2,20}$/, message: '2-20 位小写字母或数字', trigger: 'blur' },
  ],
  displayName: [{ required: true, message: '请输入区域名称', trigger: 'blur' }],
}

function openCreate() {
  formMode.value = 'create'
  form.regionCode = ''
  form.displayName = ''
  form.apiEndpoint = ''
  form.isCentral = false
  form.healthStatus = 'unknown'
  formOpen.value = true
}

function openEdit(record) {
  formMode.value = 'edit'
  form.regionCode = record.regionCode
  form.displayName = record.displayName
  form.apiEndpoint = record.apiEndpoint || ''
  form.isCentral = record.isCentral
  form.healthStatus = record.healthStatus || 'unknown'
  formOpen.value = true
}

async function handleSave() {
  await formRef.value.validate()
  formSaving.value = true
  try {
    if (formMode.value === 'create') {
      const res = await createRegion({
        regionCode: form.regionCode,
        displayName: form.displayName,
        apiEndpoint: form.apiEndpoint || undefined,
        isCentral: form.isCentral,
      })
      if (res.code !== 0) return
      formOpen.value = false
      showKey(res.data?.licenseKey || '')
      fetchList()
    } else {
      const res = await updateRegion({
        regionCode: form.regionCode,
        displayName: form.displayName,
        apiEndpoint: form.apiEndpoint || undefined,
        isCentral: form.isCentral,
        healthStatus: form.healthStatus,
      })
      if (res.code !== 0) return
      message.success('已保存')
      formOpen.value = false
      fetchList()
    }
  } finally {
    formSaving.value = false
  }
}

function handleDelete(record) {
  modal.confirm({
    title: `确认删除区域「${record.displayName}」？`,
    content: '删除后该区域下的授权码也会一并清除。',
    okText: '删除',
    okButtonProps: { danger: true },
    cancelText: '取消',
    onOk: async () => {
      const res = await deleteRegion({ regionCode: record.regionCode })
      if (res.code !== 0) return
      message.success('已删除')
      fetchList()
    },
  })
}

// ---- 基础设施 ----
const infraOpen = ref(false)
const infraRegion = ref({ regionCode: '', displayName: '' })

function openInfra(record) {
  infraRegion.value = { regionCode: record.regionCode, displayName: record.displayName }
  infraOpen.value = true
}

// ---- 授权码 ----
const keyOpen = ref(false)
const plainKey = ref('')

function showKey(key) {
  plainKey.value = key
  keyOpen.value = true
}

async function copyKey() {
  try {
    await navigator.clipboard.writeText(plainKey.value)
    message.success('已复制')
  } catch {
    message.warning('复制失败，请手动选择文本复制')
  }
}

const licenseOpen = ref(false)
const licenseLoading = ref(false)
const licenseList = ref([])
const currentRegion = ref('')

const licenseColumns = [
  { title: '密钥前缀', dataIndex: 'keyPrefix', key: 'keyPrefix', width: 140 },
  { title: '状态', key: 'status', width: 100, align: 'center' },
  { title: '签发时间', key: 'issuedAt', width: 170 },
  { title: '过期时间', key: 'expiresAt', width: 170 },
  { title: '操作', key: 'action', width: 100, align: 'center' },
]

async function openLicenses(record) {
  currentRegion.value = record.regionCode
  licenseOpen.value = true
  await fetchLicenses(record.regionCode)
}

async function fetchLicenses(regionCode) {
  licenseLoading.value = true
  try {
    const res = await getRegionLicenses({ regionCode })
    if (res.code !== 0) return
    licenseList.value = res.data?.list || []
  } finally {
    licenseLoading.value = false
  }
}

async function handleGenerate() {
  const res = await generateLicense({ regionCode: currentRegion.value, expiresInDays: 365 })
  if (res.code !== 0) return
  showKey(res.data?.licenseKey || '')
  fetchLicenses(currentRegion.value)
}

function handleRevoke(row) {
  modal.confirm({
    title: '确认吊销该授权码？',
    okText: '吊销',
    okButtonProps: { danger: true },
    cancelText: '取消',
    // 同授权码 modal：需盖住授权码抽屉
    zIndex: 1300,
    onOk: async () => {
      const res = await revokeLicense({ licenseId: row.id })
      if (res.code !== 0) return
      message.success('已吊销')
      fetchLicenses(currentRegion.value)
    },
  })
}

onMounted(fetchList)
</script>

<template>
  <hmContainer>
    <div class="flex items-center mb-12">
      <div class="flex-1"></div>
      <a-button type="primary" @click="openCreate">
        <template #icon><PlusOutlined /></template>
        添加区域
      </a-button>
    </div>

    <a-card variant="borderless">
      <a-table
        :data-source="list"
        :columns="columns"
        :loading="loading"
        row-key="regionCode"
        bordered
        size="middle"
        :scroll="{ x: 1200 }"
        :pagination="false"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'regionCode'">
            <span style="font-family: monospace">{{ record.regionCode }}</span>
          </template>
          <template v-else-if="column.key === 'apiEndpoint'">{{ record.apiEndpoint || '-' }}</template>
          <template v-else-if="column.key === 'isCentral'">
            <a-tag v-if="record.isCentral" color="warning">中心</a-tag>
            <span v-else>-</span>
          </template>
          <template v-else-if="column.key === 'healthStatus'">
            <a-tag :color="healthColor(record.healthStatus)">{{ healthText(record.healthStatus) }}</a-tag>
          </template>
          <template v-else-if="column.key === 'lastHeartbeatAt'">{{ formatTs(record.lastHeartbeatAt) }}</template>
          <template v-else-if="column.key === 'action'">
            <a-space :size="8">
              <a-button size="small" @click="openEdit(record)">
                <template #icon><EditOutlined /></template>
                编辑
              </a-button>
              <a-button size="small" @click="openDetail(record)">查看详情</a-button>
              <a-button size="small" @click="openInfra(record)">
                <template #icon><CloudServerOutlined /></template>
                基础设施配置
              </a-button>
              <a-button size="small" @click="openLicenses(record)">
                <template #icon><KeyOutlined /></template>
                授权码管理
              </a-button>
              <a-button size="small" danger @click="handleDelete(record)">
                <template #icon><DeleteOutlined /></template>
                删除
              </a-button>
            </a-space>
          </template>
        </template>
        <template #emptyText>
          <a-empty v-if="!loading" description="暂无区域节点" />
        </template>
      </a-table>
    </a-card>

    <!-- 区域详情 -->
    <a-modal v-model:open="detailOpen" title="区域详情" :width="560" :mask="{ closable: false }" destroy-on-hidden>
      <a-descriptions :items="detailItems" :column="2" bordered size="small">
        <template #contentRender="{ item }">
          <a-tag v-if="item.key === 'healthStatus'" :color="healthColor(detail?.healthStatus)">
            {{ healthText(detail?.healthStatus) }}
          </a-tag>
          <span v-else>{{ item.content || '-' }}</span>
        </template>
      </a-descriptions>
      <template #footer>
        <a-button @click="detailOpen = false">关闭</a-button>
      </template>
    </a-modal>

    <!-- 新增/编辑 -->
    <a-modal
      v-model:open="formOpen"
      :title="formMode === 'create' ? '添加区域' : '编辑区域'"
      :width="520"
      :mask="{ closable: false }"
      destroy-on-hidden
    >
      <a-form ref="formRef" :model="form" :rules="formRules" layout="vertical">
        <a-form-item label="区域编码" name="regionCode">
          <a-input v-model:value="form.regionCode" :disabled="formMode === 'edit'" placeholder="如 cn-east, us-west" />
          <div v-if="formMode === 'edit'" class="c-secondary mt-4" style="font-size: 12px">区域编码不可修改</div>
        </a-form-item>
        <a-form-item label="显示名称" name="displayName">
          <a-input v-model:value="form.displayName" placeholder="如 华东区域" />
        </a-form-item>
        <a-form-item label="API 端点">
          <a-input v-model:value="form.apiEndpoint" placeholder="https://region-api.example.com/api" />
          <div class="c-secondary mt-4" style="font-size: 12px">客服工作台登录页将跳转到此地址</div>
        </a-form-item>
        <a-form-item label="中心节点">
          <a-switch v-model:checked="form.isCentral" />
        </a-form-item>
        <a-form-item v-if="formMode === 'edit'" label="健康状态">
          <a-select
            v-model:value="form.healthStatus"
            :options="[
              { value: 'healthy', label: '健康' },
              { value: 'unhealthy', label: '异常' },
              { value: 'unknown', label: '未知' },
            ]"
            style="width: 100%"
          />
          <div class="c-secondary mt-4" style="font-size: 12px">只有健康状态的节点才会显示在登录页</div>
        </a-form-item>
      </a-form>
      <template #footer>
        <a-button @click="formOpen = false">取消</a-button>
        <a-button type="primary" :loading="formSaving" @click="handleSave">确定</a-button>
      </template>
    </a-modal>

    <!-- 授权码明文（仅一次） -->
    <!-- modal 容器首次打开后会常驻 body，若先开过弹窗再开抽屉，同层 1000 会被抽屉盖住，故显式抬高 -->
    <a-modal
      v-model:open="keyOpen"
      title="授权码（仅显示一次）"
      :width="560"
      :z-index="1300"
      :mask="{ closable: false }"
    >
      <a-alert type="warning" show-icon message="请立即复制保存，关闭后无法再次查看明文。" />
      <a-input readonly :value="plainKey" class="mt-12">
        <template #suffix>
          <a-button type="link" size="small" @click="copyKey">复制</a-button>
        </template>
      </a-input>
      <template #footer>
        <a-button type="primary" @click="keyOpen = false">我已保存</a-button>
      </template>
    </a-modal>

    <!-- 授权码列表 -->
    <a-drawer
      v-model:open="licenseOpen"
      :title="`授权码管理 - ${currentRegion}`"
      :size="640"
      :mask-closable="false"
      destroy-on-hidden
    >
      <div class="flex justify-end mb-12">
        <a-button type="primary" @click="handleGenerate">
          <template #icon><PlusOutlined /></template>
          生成授权码
        </a-button>
      </div>
      <a-table
        :data-source="licenseList"
        :columns="licenseColumns"
        :loading="licenseLoading"
        row-key="id"
        bordered
        size="middle"
        :pagination="false"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'keyPrefix'">
            <span style="font-family: monospace">{{ record.keyPrefix }}</span>
          </template>
          <template v-else-if="column.key === 'status'">
            <a-tag :color="licenseStatusColor(record.status)">{{ licenseStatusText(record.status) }}</a-tag>
          </template>
          <template v-else-if="column.key === 'issuedAt'">{{ formatTs(record.issuedAt) }}</template>
          <template v-else-if="column.key === 'expiresAt'">{{ formatTs(record.expiresAt) }}</template>
          <template v-else-if="column.key === 'action'">
            <a-button
              v-if="record.status !== 'revoked'"
              type="link"
              size="small"
              class="p-0"
              danger
              @click="handleRevoke(record)"
            >
              吊销
            </a-button>
            <span v-else class="c-secondary">-</span>
          </template>
        </template>
        <template #emptyText>
          <a-empty v-if="!licenseLoading" description="暂无授权码" />
        </template>
      </a-table>
    </a-drawer>

    <InfraDrawer
      v-model:open="infraOpen"
      :region-code="infraRegion.regionCode"
      :region-name="infraRegion.displayName"
    />
  </hmContainer>
</template>
