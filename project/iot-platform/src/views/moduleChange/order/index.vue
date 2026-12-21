<template>
  <hmContainer>
    <a-card variant="borderless">
      <a-alert type="info" show-icon :closable="false" class="mb-16"
        title="仅适用已烧录 License 的 PCBA模组的所属方案产品 ID 修改为 整机产品 ID使用。由方案商创建此类工单，关闭后的工单不会再同步至产测工具。" />
      <div class="toolbar">
        <div class="toolbar__filters">
          <a-select v-model:value="search.queryType" :options="queryTypeOptions" style="width: 130px" />
          <a-input v-model:value="search.keyword" placeholder="请输入工单名称/工单ID" allow-clear style="width: 240px"
            @press-enter="handleSearch" />
          <a-select v-model:value="search.status" :options="statusOptions" placeholder="全部状态" allow-clear
            style="width: 140px" />
          <a-button type="primary" @click="handleSearch">
            <template #icon><SearchOutlined /></template>查询
          </a-button>
          <a-button @click="handleReset">
            <template #icon><ReloadOutlined /></template>重置
          </a-button>
        </div>
        <div class="toolbar__actions">
          <a-button v-hasPermi="'moduleChange:order:add'" type="primary" @click="openCreate">
            <template #icon><PlusOutlined /></template>创建工单
          </a-button>
        </div>
      </div>

      <a-table :data-source="tableData" :columns="columns" :loading="loading" :scroll="{ x: 1400 }" row-key="orderId"
        :pagination="tablePagination" @change="handleTableChange">
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'name'">
            <div>{{ record.name }}</div>
            <div class="sub-text">{{ record.orderId }}</div>
          </template>
          <template v-else-if="column.key === 'pcba'">
            <div>{{ record.pcbaProductName || '-' }}</div>
            <div class="sub-text">{{ record.pcbaProductId || '-' }}</div>
          </template>
          <template v-else-if="column.key === 'target'">
            <div>{{ record.targetProductName || '-' }}</div>
            <div class="sub-text">{{ record.targetProductId || '-' }}</div>
          </template>
          <template v-else-if="column.key === 'targetCompany'">
            <div>{{ record.targetCompanyName || '-' }}</div>
            <div class="sub-text">{{ record.targetCompanyId || '-' }}</div>
          </template>
          <template v-else-if="column.key === 'status'">
            <a-tag :color="record.status === 1 ? 'green' : 'default'">
              {{ record.status === 1 ? '进行中' : '已关闭' }}
            </a-tag>
          </template>
          <template v-else-if="column.key === 'createdAt'">
            {{ formatDateTime(record.createdAt) }}
          </template>
          <template v-else-if="column.key === 'action'">
            <a-button type="link" size="small" class="p-0" @click="openDetail(record)">
              <template #icon><EyeOutlined /></template>明细
            </a-button>
            <a-button v-hasPermi="'moduleChange:order:close'" v-if="record.status === 1" type="link" size="small" danger class="p-0 ml-8"
              @click="handleClose(record)">
              <template #icon><StopOutlined /></template>关闭
            </a-button>
          </template>
        </template>
      </a-table>
    </a-card>

    <!-- 创建工单 -->
    <a-modal v-model:open="createVisible" title="创建改号工单" :mask="{ closable: false }" destroy-on-hidden
      :confirm-loading="submitting" width="640px" @ok="submitCreate">
      <a-form ref="formRef" :model="form" :rules="rules" layout="vertical">
        <a-form-item label="工单名称" name="name">
          <a-input v-model:value="form.name" placeholder="请输入工单名称" :maxlength="64" show-count />
        </a-form-item>
        <a-form-item label="方案产品" name="pcbaProductId">
          <a-select v-model:value="form.pcbaProductId" :options="pcbaOptions" show-search
            :filter-option="filterProduct" :field-names="{ label: 'productName', value: 'productId' }"
            placeholder="请选择方案产品" allow-clear @change="handlePcbaChange" />
        </a-form-item>
        <a-form-item label="目标整机" name="targetProductId">
          <a-select v-model:value="form.targetProductId" :options="machineOptions" show-search
            :filter-option="filterProduct" :field-names="{ label: 'productName', value: 'productId' }"
            placeholder="请先选择方案产品" allow-clear :disabled="!form.pcbaProductId" :loading="machineLoading"
            @change="handleMachineChange" />
        </a-form-item>
        <a-form-item label="整机企业">
          <a-input :value="machineCompanyName" disabled placeholder="选择目标整机后自动带出" />
        </a-form-item>
        <a-form-item label="产测分组" name="testGroupId">
          <a-select v-model:value="form.testGroupId" :options="testGroupOptions" placeholder="请选择产测分组" allow-clear />
        </a-form-item>
        <a-form-item>
          <template #label>
            机身标签
            <a-button type="link" size="small" class="link-btn ml-8" @click="router.push('/production/tag')">
              <template #icon><SettingOutlined /></template>管理标签
            </a-button>
          </template>
          <a-select v-model:value="form.labelTemplateId" :options="bodyLabelOptions" placeholder="请选择（可选）"
            allow-clear :field-names="{ label: 'name', value: 'id' }" />
          <a-button type="link" size="small" class="link-btn" :disabled="!form.labelTemplateId" @click="previewLabel">
            <template #icon><EyeOutlined /></template>预览
          </a-button>
        </a-form-item>
        <a-form-item label="备注">
          <a-textarea v-model:value="form.remark" :rows="3" :maxlength="255" show-count placeholder="请输入备注" />
        </a-form-item>
      </a-form>
    </a-modal>

    <a-modal v-model:open="showImageViewer" title="标签预览" :width="800" destroy-on-hidden>
      <a-image :src="currentLabelPreviewUrl" style="width: 100%; max-height: 600px" />
    </a-modal>

    <!-- 明细 -->
    <a-drawer v-model:open="detailVisible" title="改号工单明细" :size="720" :mask="{ closable: false }">
      <a-descriptions :column="1" bordered :items="detailItems" />
      <div class="detail-license-title">
        License 列表（产测工具已上报）
        <span class="sub-text">共 {{ licenseTotal }} 条</span>
      </div>
      <a-table :data-source="detailLicenses" :columns="licenseColumns" :loading="licenseLoading"
        :pagination="licensePagination" size="small" :scroll="{ x: 640 }" @change="handleLicenseTableChange">
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'result'">
            <a-tag :color="record.result === 1 ? 'green' : 'red'">{{ record.result === 1 ? '成功' : '失败' }}</a-tag>
          </template>
          <template v-else-if="column.key === 'changedAt'">
            {{ record.changedAt ? formatDateTime(record.changedAt) : '-' }}
          </template>
        </template>
      </a-table>
      <div class="mt-16">
        <a-button type="primary" :loading="detailLoading || licenseLoading" @click="refreshDetail">
          <template #icon><ReloadOutlined /></template>刷新
        </a-button>
      </div>
    </a-drawer>
  </hmContainer>
</template>

<script setup>
import { ref, reactive, computed, watch } from 'vue'
import { App } from 'antdv-next'
import { useRouter } from 'vue-router'
import {
  SearchOutlined, ReloadOutlined, PlusOutlined, EyeOutlined, StopOutlined, SettingOutlined,
} from '@antdv-next/icons'
import {
  createModuleChangeOrder,
  listModuleChangeOrders,
  getModuleChangeOrder,
  getModuleChangeOrderLicenses,
  closeModuleChangeOrder,
} from '@/api/moduleChange/index.js'
import { getProductOptions } from '@/api/productManage/product.js'
import { getGroupListAllAPI } from '@/api/production/group.js'
import { getLabeltemplateAll } from '@/api/tag.js'
import { formatDateTime } from '@/utils/index.js'

const { message, modal } = App.useApp()
const router = useRouter()

const loading = ref(false)
const tableData = ref([])
const total = ref(0)
const page = ref(1)
const pageSize = ref(10)

const queryTypeOptions = [
  { value: 'name', label: '工单名称' },
  { value: 'id', label: '工单ID' },
]
const statusOptions = [
  { value: 1, label: '进行中' },
  { value: 2, label: '已关闭' },
]
const search = reactive({ queryType: 'name', keyword: '', status: undefined })

const columns = [
  { key: 'name', title: '工单名称/工单号', width: 220 },
  { key: 'pcba', title: '方案产品', width: 200 },
  { key: 'target', title: '目标整机', width: 200 },
  { key: 'targetCompany', title: '整机企业', width: 180 },
  { key: 'completedCount', title: '已完成', dataIndex: 'completedCount', width: 90, align: 'center' },
  { key: 'status', title: '状态', width: 100, align: 'center' },
  { key: 'testGroupName', title: '产测分组', dataIndex: 'testGroupName', width: 140 },
  { key: 'createdAt', title: '创建时间', width: 180, align: 'center' },
  { key: 'action', title: '操作', width: 160, align: 'center', fixed: 'right' },
]

const tablePagination = computed(() => ({
  current: page.value,
  pageSize: pageSize.value,
  total: total.value,
  showSizeChanger: true,
  pageSizeOptions: ['10', '20', '50'],
  showTotal: (t) => `共${t}条记录`,
}))

async function getList() {
  loading.value = true
  try {
    const res = await listModuleChangeOrders({
      queryType: search.queryType,
      keyword: search.keyword,
      status: search.status,
      page: page.value,
      pageSize: pageSize.value,
    })
    if (res?.code === 0) {
      tableData.value = res.data.list || []
      total.value = res.data.page?.totalCount || 0
    }
  } finally {
    loading.value = false
  }
}

function handleSearch() {
  page.value = 1
  getList()
}
function handleReset() {
  search.queryType = 'name'
  search.keyword = ''
  search.status = undefined
  page.value = 1
  getList()
}
function handleTableChange(pager) {
  if (pager && (pager.current !== page.value || pager.pageSize !== pageSize.value)) {
    page.value = pager.current
    pageSize.value = pager.pageSize
    getList()
  }
}

// ===== 创建 =====
const createVisible = ref(false)
const submitting = ref(false)
const formRef = ref(null)
const pcbaOptions = ref([])
const machineOptions = ref([])
const machineLoading = ref(false)
const testGroupOptions = ref([])
const bodyLabelOptions = ref([])
const machineCompanyName = ref('')
const form = reactive({
  name: '',
  pcbaProductId: '',
  targetProductId: '',
  testGroupId: undefined,
  labelTemplateId: undefined,
  remark: '',
})
const rules = {
  name: [{ required: true, message: '请输入工单名称', trigger: 'blur' }],
  pcbaProductId: [{ required: true, message: '请选择方案产品', trigger: 'change' }],
  targetProductId: [{ required: true, message: '请选择目标整机', trigger: 'change' }],
  testGroupId: [{ required: true, message: '请选择产测分组', trigger: 'change' }],
}

function filterProduct(input, option) {
  return String(option.productName || '').toLowerCase().includes(String(input).toLowerCase()) ||
    String(option.productId || '').toLowerCase().includes(String(input).toLowerCase())
}

async function loadOptions() {
  const [pcbaRes, groupRes, labelRes] = await Promise.all([
    getProductOptions({ productKind: 1 }),
    getGroupListAllAPI(),
    getLabeltemplateAll(),
  ])
  // 仅允许选择已发布（4）的方案产品
  if (pcbaRes?.code === 0) pcbaOptions.value = (pcbaRes.data || []).filter((p) => Number(p.productStatus) === 4)
  if (groupRes?.code === 0) testGroupOptions.value = (groupRes.data || []).map((g) => ({ value: g.id, label: g.name }))
  if (labelRes?.code === 0) {
    bodyLabelOptions.value = (Array.isArray(labelRes.data) ? labelRes.data : []).map((e) => {
      if (e.content && typeof e.content === 'string') {
        try { return { ...e, content: JSON.parse(e.content) } } catch { return e }
      }
      return e
    })
  }
}

const showImageViewer = ref(false)
const currentLabelPreviewUrl = ref('')

watch(
  [() => form.labelTemplateId, bodyLabelOptions],
  ([newId, options]) => {
    if (!newId) {
      currentLabelPreviewUrl.value = ''
      return
    }
    const selected = options.find((item) => item.id === newId)
    if (selected?.content?.PreviewBase64) {
      currentLabelPreviewUrl.value = `data:image/png;base64,${selected.content.PreviewBase64}`
    } else {
      currentLabelPreviewUrl.value = selected?.url || ''
    }
  }
)

function previewLabel() {
  if (!form.labelTemplateId) {
    message.warning('请先选择机身标签')
    return
  }
  if (!currentLabelPreviewUrl.value) {
    message.warning('该标签模板暂无预览图片')
    return
  }
  showImageViewer.value = true
}

async function handlePcbaChange() {
  form.targetProductId = ''
  machineCompanyName.value = ''
  machineOptions.value = []
  const pcbaProductId = form.pcbaProductId
  if (!pcbaProductId) return
  machineLoading.value = true
  try {
    // 目标整机不限制企业：其他企业可基于本企业方案派生整机，companyId=0 表示不按企业过滤
    const res = await getProductOptions({ productKind: 2, parentsPcbaId: pcbaProductId, companyId: '0' })
    if (form.pcbaProductId !== pcbaProductId) return
    if (res?.code === 0) {
      machineOptions.value = (res.data || []).filter((p) => Number(p.productStatus) === 4)
    }
  } catch {
    if (form.pcbaProductId === pcbaProductId) machineOptions.value = []
  } finally {
    if (form.pcbaProductId === pcbaProductId) machineLoading.value = false
  }
}

function handleMachineChange(productId) {
  const machine = machineOptions.value.find((p) => p.productId === productId)
  machineCompanyName.value = machine?.companyName || machine?.companyId || ''
}

function openCreate() {
  form.name = ''
  form.pcbaProductId = ''
  form.targetProductId = ''
  form.testGroupId = undefined
  form.labelTemplateId = undefined
  form.remark = ''
  machineCompanyName.value = ''
  machineOptions.value = []
  createVisible.value = true
  loadOptions()
}

async function submitCreate() {
  await formRef.value.validate()
  submitting.value = true
  try {
    const res = await createModuleChangeOrder({ ...form })
    if (res?.code === 0) {
      message.success('创建成功')
      createVisible.value = false
      getList()
    }
  } finally {
    submitting.value = false
  }
}

// ===== 明细 / 关闭 =====
const detailVisible = ref(false)
const detailLoading = ref(false)
const detailRecord = ref({})
const detailLicenses = ref([])
const licenseLoading = ref(false)
const licensePage = ref(1)
const licensePageSize = ref(10)
const licenseTotal = ref(0)
const licensePagination = computed(() => ({
  current: licensePage.value,
  pageSize: licensePageSize.value,
  total: licenseTotal.value,
  showSizeChanger: true,
  pageSizeOptions: ['10', '20', '50'],
  showTotal: (t) => `共${t}条记录`,
}))
const licenseColumns = [
  { key: 'license', title: 'License', dataIndex: 'license' },
  { key: 'result', title: '结果', width: 90, align: 'center' },
  { key: 'failReason', title: '失败原因', dataIndex: 'failReason' },
  { key: 'changedAt', title: '上报时间', width: 170, align: 'center' },
]
const detailItems = computed(() => [
  { label: '工单名称', content: detailRecord.value.name || '-' },
  { label: '工单号', content: detailRecord.value.orderId || '-' },
  { label: '方案产品', content: `${detailRecord.value.pcbaProductName || '-'}（${detailRecord.value.pcbaProductId || '-'}）` },
  { label: '目标整机', content: `${detailRecord.value.targetProductName || '-'}（${detailRecord.value.targetProductId || '-'}）` },
  { label: '整机企业', content: `${detailRecord.value.targetCompanyName || '-'}（${detailRecord.value.targetCompanyId || '-'}）` },
  { label: '产测分组', content: detailRecord.value.testGroupName || '-' },
  { label: '机身标签', content: detailRecord.value.labelTemplateName || '-' },
  { label: '已完成', content: String(detailRecord.value.completedCount ?? 0) },
  { label: '状态', content: detailRecord.value.status === 1 ? '进行中' : '已关闭' },
  { label: '备注', content: detailRecord.value.remark || '-' },
])

async function openDetail(record) {
  detailVisible.value = true
  detailRecord.value = record
  detailLicenses.value = []
  licensePage.value = 1
  licenseTotal.value = 0
  await refreshDetail()
}

async function refreshDetail() {
  await Promise.all([loadDetail(), loadOrderLicenses()])
}

async function loadDetail() {
  if (!detailRecord.value.id) return
  detailLoading.value = true
  try {
    const res = await getModuleChangeOrder(detailRecord.value.id)
    if (res?.code === 0) {
      detailRecord.value = res.data
    }
  } finally {
    detailLoading.value = false
  }
}

async function loadOrderLicenses() {
  if (!detailRecord.value.id) return
  licenseLoading.value = true
  try {
    const res = await getModuleChangeOrderLicenses(detailRecord.value.id, {
      page: licensePage.value,
      pageSize: licensePageSize.value,
    })
    if (res?.code === 0) {
      detailLicenses.value = res.data.list || []
      licenseTotal.value = res.data.page?.totalCount || 0
    }
  } finally {
    licenseLoading.value = false
  }
}

function handleLicenseTableChange(pager) {
  if (pager && (pager.current !== licensePage.value || pager.pageSize !== licensePageSize.value)) {
    licensePage.value = pager.current
    licensePageSize.value = pager.pageSize
    loadOrderLicenses()
  }
}

function handleClose(record) {
  modal.confirm({
    title: '关闭改号工单',
    content: `确认关闭工单「${record.name}」？关闭后不可继续改号。`,
    okText: '确定',
    cancelText: '取消',
    okButtonProps: { danger: true },
    onOk: async () => {
      const res = await closeModuleChangeOrder(record.id)
      if (res?.code === 0) {
        message.success('已关闭')
        getList()
      }
    },
  })
}

getList()
</script>

<style scoped lang="scss">
.toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  margin-bottom: 16px;

  &__filters {
    display: flex;
    align-items: center;
    gap: 12px;
    flex-wrap: wrap;
  }

  &__actions {
    display: flex;
    align-items: center;
    gap: 12px;
  }
}

.sub-text {
  color: #999;
  font-size: 12px;
}

.ml-8 {
  margin-left: 8px;
}

.mt-16 {
  margin-top: 16px;
}

.detail-license-title {
  display: flex;
  align-items: baseline;
  gap: 8px;
  margin: 20px 0 12px;
  font-weight: 600;
}
</style>
