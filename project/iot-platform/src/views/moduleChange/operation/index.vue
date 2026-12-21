<template>
  <hmContainer>
    <a-card variant="borderless">
      <a-alert type="info" show-icon :closable="false" class="mb-16"
        title="仅适用已烧录 License 的 PCBA模组的所属方案产品 ID 修改为 整机产品 ID使用。由方案商发起改号。" />
      <div class="toolbar">
        <div class="toolbar__filters">
          <a-input v-model:value="search.operationNo" placeholder="操作编号" allow-clear style="width: 190px" />
          <a-input v-model:value="search.license" placeholder="License" allow-clear style="width: 190px" />
          <a-select v-model:value="search.pcbaProductId" :options="pcbaOptions" show-search allow-clear
            :filter-option="filterProduct" :field-names="{ label: 'productName', value: 'productId' }"
            placeholder="方案产品" style="width: 220px" @change="handleSearchPcbaChange" />
          <a-select v-model:value="search.targetProductId" :options="machineOptions" show-search allow-clear
            :filter-option="filterProduct" :field-names="{ label: 'productName', value: 'productId' }"
            placeholder="请先选择方案产品" :disabled="!search.pcbaProductId" :loading="machineLoading"
            style="width: 220px" />
          <a-button type="primary" @click="handleSearch">
            <template #icon><SearchOutlined /></template>查询
          </a-button>
          <a-button @click="handleReset">
            <template #icon><ReloadOutlined /></template>重置
          </a-button>
        </div>
        <div class="toolbar__actions">
          <a-button v-hasPermi="'moduleChange:operation:create'" type="primary" @click="openCreate">
            <template #icon><PlusOutlined /></template>发起改号
          </a-button>
        </div>
      </div>

      <a-table :data-source="tableData" :columns="columns" :loading="loading" :scroll="{ x: 1500 }" row-key="id"
        :pagination="tablePagination" @change="handleTableChange">
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'name'">
            <div>{{ record.operationName }}</div>
            <div class="sub-text">{{ record.operationNo }}</div>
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
          <template v-else-if="column.key === 'createdAt'">
            {{ formatDateTime(record.createdAt) }}
          </template>
          <template v-else-if="column.key === 'action'">
            <a-button type="link" size="small" class="p-0" @click="openDetail(record)">
              <template #icon><EyeOutlined /></template>明细
            </a-button>
            <a-button v-hasPermi="'moduleChange:operation:export'" type="link" size="small" class="p-0 ml-8" @click="handleExport(record)">
              <template #icon><DownloadOutlined /></template>导出
            </a-button>
          </template>
        </template>
      </a-table>
    </a-card>

    <!-- 发起改号 -->
    <a-modal v-model:open="createVisible" title="发起改号" :mask="{ closable: false }" destroy-on-hidden
      :confirm-loading="submitting" width="680px" @ok="submitCreate">
      <a-form ref="formRef" :model="form" :rules="rules" layout="vertical">
        <a-form-item label="操作名称" name="operationName">
          <a-input v-model:value="form.operationName" placeholder="请输入操作名称" :maxlength="64" show-count />
        </a-form-item>
        <a-form-item v-if="app.isPlatform" label="操作产品企业" name="companyId">
          <companyAllSelect v-model="form.companyId" style="width: 100%" placeholder="请选择操作产品企业" />
        </a-form-item>
        <a-form-item label="方案产品" name="pcbaProductId">
          <a-select v-model:value="form.pcbaProductId" :options="createPcbaOptions" show-search allow-clear
            :filter-option="filterProduct" :field-names="{ label: 'productName', value: 'productId' }"
            :disabled="app.isPlatform && !form.companyId" placeholder="请选择方案产品" @change="handlePcbaChange" />
        </a-form-item>
        <a-form-item label="整机产品" name="targetProductId">
          <a-select v-model:value="form.targetProductId" :options="createMachineOptions" show-search allow-clear
            :filter-option="filterProduct" :field-names="{ label: 'productName', value: 'productId' }"
            placeholder="请先选择方案产品" :disabled="!form.pcbaProductId" :loading="createMachineLoading"
            @change="handleMachineChange" />
        </a-form-item>
        <a-form-item label="整机企业">
          <a-input :value="machineCompanyName" disabled placeholder="选择整机后自动带出" />
        </a-form-item>
        <a-form-item label="License 文件" name="fileUrl">
          <uploadDragOnceFile v-model="form.fileUrl" accept="xlsx,csv" label="点击或拖拽 License 文件上传"
            hint="支持 .xlsx / .csv，单次最多 5000 条" @success="handleFileUploaded" />
          <div class="upload-tip">
            还没有可用模板？<a-button type="link" size="small" class="p-0" @click="downloadTemplate">下载导入模板</a-button>
          </div>
        </a-form-item>
        <a-alert v-if="checkResult" :type="checkResult.invalidCount > 0 ? 'warning' : 'success'" show-icon
          :message="checkMessage" class="mb-12" />
      </a-form>
      <template #footer>
        <a-button @click="createVisible = false">
          <template #icon><CloseOutlined /></template>取消
        </a-button>
        <a-button :loading="checking" :disabled="!form.fileUrl" @click="handleCheck">
          <template #icon><SafetyCertificateOutlined /></template>校验
        </a-button>
        <a-button type="primary" :loading="submitting" :disabled="invalidBlocked" @click="submitCreate">
          <template #icon><CheckOutlined /></template>确定
        </a-button>
      </template>
    </a-modal>

    <!-- 明细 -->
    <a-drawer v-model:open="detailVisible" title="改号操作明细" :size="720" :mask="{ closable: false }">
      <a-descriptions :column="2" bordered :items="detailItems" />
      <a-table class="mt-16" :data-source="detailLicenses" :columns="licenseColumns" row-key="license"
        :pagination="false" size="small">
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'result'">
            <a-tag :color="record.result === 1 ? 'green' : 'red'">{{ record.result === 1 ? '成功' : '失败' }}</a-tag>
          </template>
        </template>
      </a-table>
    </a-drawer>
  </hmContainer>
</template>

<script setup>
import { ref, reactive, computed, watch } from 'vue'
import { App } from 'antdv-next'
import {
  SearchOutlined, ReloadOutlined, PlusOutlined, EyeOutlined, DownloadOutlined,
  CloseOutlined, CheckOutlined, SafetyCertificateOutlined,
} from '@antdv-next/icons'
import uploadDragOnceFile from '@/components/upload/uploadDragOnceFile.vue'
import companyAllSelect from '@/components/searchSelect/companyAllSelect.vue'
import { useAppStore } from '@/stores/app.js'
import {
  createModuleChangeOperation, listModuleChangeOperations, getModuleChangeOperation,
  exportModuleChangeOperation, checkModuleChangeLicenses,
} from '@/api/moduleChange/index.js'
import { getProductOptions } from '@/api/productManage/product.js'
import { formatDateTime } from '@/utils/index.js'

const { message } = App.useApp()
const app = useAppStore()

const loading = ref(false)
const tableData = ref([])
const total = ref(0)
const page = ref(1)
const pageSize = ref(10)
const pcbaOptions = ref([])
const machineOptions = ref([])
const machineLoading = ref(false)
const search = reactive({
  operationNo: '', license: '', pcbaProductId: undefined, targetProductId: undefined,
})

const columns = [
  { key: 'name', title: '操作名称/编号', width: 220 },
  { key: 'pcba', title: '方案产品', width: 200 },
  { key: 'target', title: '整机产品', width: 200 },
  { key: 'targetCompany', title: '整机企业', width: 180 },
  { key: 'licenseCount', title: 'License数', dataIndex: 'licenseCount', width: 100, align: 'center' },
  { key: 'operatorName', title: '操作人', dataIndex: 'operatorName', width: 140 },
  { key: 'createdAt', title: '操作时间', width: 180, align: 'center' },
  { key: 'action', title: '操作', width: 160, align: 'center', fixed: 'right' },
]
const licenseColumns = [
  { key: 'license', title: 'License', dataIndex: 'license' },
  { key: 'result', title: '结果', width: 100, align: 'center' },
  { key: 'failReason', title: '失败原因', dataIndex: 'failReason' },
]

const tablePagination = computed(() => ({
  current: page.value,
  pageSize: pageSize.value,
  total: total.value,
  showSizeChanger: true,
  pageSizeOptions: ['10', '20', '50'],
  showTotal: (t) => `共${t}条记录`,
}))

function filterProduct(input, option) {
  return String(option.productName || '').toLowerCase().includes(String(input).toLowerCase()) ||
    String(option.productId || '').toLowerCase().includes(String(input).toLowerCase())
}

async function loadPcbaOptions() {
  const res = await getProductOptions({ productKind: 1 })
  if (res?.code === 0) pcbaOptions.value = res.data || []
}

async function handleSearchPcbaChange(pcbaProductId) {
  search.targetProductId = undefined
  machineOptions.value = []
  if (!pcbaProductId) return
  machineLoading.value = true
  try {
    // 整机产品不限制企业：返回该方案产品下所有整机产品（companyId=0 表示不按企业过滤）
    const res = await getProductOptions({ productKind: 2, parentsPcbaId: pcbaProductId, companyId: '0' })
    if (search.pcbaProductId !== pcbaProductId) return
    if (res?.code === 0) machineOptions.value = res.data || []
  } finally {
    if (search.pcbaProductId === pcbaProductId) machineLoading.value = false
  }
}

async function getList() {
  loading.value = true
  try {
    const res = await listModuleChangeOperations({
      ...search,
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
  search.operationNo = ''
  search.license = ''
  search.pcbaProductId = undefined
  search.targetProductId = undefined
  machineOptions.value = []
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
const checking = ref(false)
const formRef = ref(null)
const createPcbaOptions = ref([])
const createMachineOptions = ref([])
const createMachineLoading = ref(false)
const machineCompanyName = ref('')
const checkResult = ref(null)
const form = reactive({
  operationName: '',
  companyId: undefined,
  pcbaProductId: undefined,
  targetProductId: undefined,
  fileUrl: '',
})
const rules = {
  operationName: [{ required: true, message: '请输入操作名称', trigger: 'blur' }],
  companyId: [{ required: true, message: '请选择操作产品企业', trigger: 'change' }],
  pcbaProductId: [{ required: true, message: '请选择方案产品', trigger: 'change' }],
  targetProductId: [{ required: true, message: '请选择整机产品', trigger: 'change' }],
  fileUrl: [{ required: true, message: '请上传 License 文件', trigger: 'change' }],
}
const invalidBlocked = computed(() => checkResult.value && checkResult.value.invalidCount > 0)
const checkMessage = computed(() => {
  if (!checkResult.value) return ''
  const r = checkResult.value
  return `解析 ${r.parseTotal} 条，可提交 ${r.validCount} 条，不可提交 ${r.invalidCount} 条`
})

let createOptionsSeq = 0
async function loadCreateProductOptions(companyId) {
  const seq = ++createOptionsSeq
  createPcbaOptions.value = []
  createMachineOptions.value = []
  createMachineLoading.value = false
  if (!companyId) return
  const pcbaRes = await getProductOptions({ productKind: 1, companyId })
  if (seq !== createOptionsSeq) return
  // 仅允许选择已发布（4）的方案产品，与创建改号工单口径一致
  if (pcbaRes?.code === 0) createPcbaOptions.value = (pcbaRes.data || []).filter((p) => Number(p.productStatus) === 4)
}

watch(
  () => form.companyId,
  (companyId) => {
    if (!createVisible.value) return
    form.pcbaProductId = undefined
    form.targetProductId = undefined
    machineCompanyName.value = ''
    createMachineOptions.value = []
    checkResult.value = null
    loadCreateProductOptions(companyId)
  }
)

function openCreate() {
  form.operationName = ''
  form.companyId = app.isPlatform ? undefined : app.companyId
  form.pcbaProductId = undefined
  form.targetProductId = undefined
  form.fileUrl = ''
  machineCompanyName.value = ''
  createPcbaOptions.value = []
  createMachineOptions.value = []
  createMachineLoading.value = false
  checkResult.value = null
  createVisible.value = true
  loadCreateProductOptions(form.companyId)
}

async function handlePcbaChange() {
  form.targetProductId = undefined
  machineCompanyName.value = ''
  checkResult.value = null
  createMachineOptions.value = []
  const pcbaProductId = form.pcbaProductId
  if (!pcbaProductId) return
  createMachineLoading.value = true
  try {
    // 整机产品不限制企业：其他企业可基于该方案派生整机，companyId=0 表示不按企业过滤
    const res = await getProductOptions({ productKind: 2, parentsPcbaId: pcbaProductId, companyId: '0' })
    if (form.pcbaProductId !== pcbaProductId) return
    if (res?.code === 0) {
      createMachineOptions.value = (res.data || []).filter((p) => Number(p.productStatus) === 4)
    }
  } catch {
    if (form.pcbaProductId === pcbaProductId) createMachineOptions.value = []
  } finally {
    if (form.pcbaProductId === pcbaProductId) createMachineLoading.value = false
  }
}
function handleMachineChange(productId) {
  const machine = createMachineOptions.value.find((p) => p.productId === productId)
  machineCompanyName.value = machine?.companyName || machine?.companyId || ''
  checkResult.value = null
}
function handleFileUploaded() {
  checkResult.value = null
}
function downloadTemplate() {
  window.open('/license模版.xlsx')
}

async function handleCheck() {
  if (!form.fileUrl) return
  checking.value = true
  try {
    const res = await checkModuleChangeLicenses({
      companyId: form.companyId,
      pcbaProductId: form.pcbaProductId,
      targetProductId: form.targetProductId,
      fileUrl: form.fileUrl,
    })
    if (res?.code === 0) {
      checkResult.value = res.data
      if (res.data.invalidCount > 0) {
        const first = res.data.invalidList?.[0]
        message.warning(first ? `${first.license}：${first.reason}` : '存在不可提交的 License')
      } else {
        message.success('校验通过')
      }
    }
  } finally {
    checking.value = false
  }
}

async function submitCreate() {
  await formRef.value.validate()
  if (invalidBlocked.value) {
    message.error('存在不可提交的 License，请先校验并修正')
    return
  }
  submitting.value = true
  try {
    const res = await createModuleChangeOperation({ ...form })
    if (res?.code === 0) {
      message.success(`发起成功，操作编号：${res.data.operationNo}`)
      createVisible.value = false
      getList()
    }
  } finally {
    submitting.value = false
  }
}

// ===== 明细 / 导出 =====
const detailVisible = ref(false)
const detailRecord = ref({})
const detailLicenses = ref([])
const detailItems = computed(() => [
  { label: '操作名称', content: detailRecord.value.operationName || '-' },
  { label: '操作编号', content: detailRecord.value.operationNo || '-' },
  { label: '方案产品', content: `${detailRecord.value.pcbaProductName || '-'}（${detailRecord.value.pcbaProductId || '-'}）` },
  { label: '整机产品', content: `${detailRecord.value.targetProductName || '-'}（${detailRecord.value.targetProductId || '-'}）` },
  { label: '整机企业', content: `${detailRecord.value.targetCompanyName || '-'}（${detailRecord.value.targetCompanyId || '-'}）` },
  { label: 'License数', content: String(detailRecord.value.licenseCount ?? 0) },
  { label: '操作人', content: detailRecord.value.operatorName || '-' },
  { label: '操作时间', content: formatDateTime(detailRecord.value.createdAt) },
])

async function openDetail(record) {
  detailVisible.value = true
  detailRecord.value = record
  detailLicenses.value = []
  const res = await getModuleChangeOperation(record.id)
  if (res?.code === 0) {
    detailRecord.value = res.data
    detailLicenses.value = res.data.licenses || []
  }
}

async function handleExport(record) {
  const res = await exportModuleChangeOperation(record.id)
  if (res?.code === 0 && res.data?.fileUrl) {
    window.open(res.data.fileUrl, '_blank')
  }
}

getList()
loadPcbaOptions()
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

.mb-12 {
  margin-bottom: 12px;
}

.upload-tip {
  margin-top: 4px;
  font-size: 12px;
  color: #909399;
}
</style>
