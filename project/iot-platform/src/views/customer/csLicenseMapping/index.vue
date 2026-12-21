<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { App } from 'antdv-next'
import { PlusOutlined, ReloadOutlined, EditOutlined, DeleteOutlined, SearchOutlined, UploadOutlined } from '@antdv-next/icons'
import dayjs from 'dayjs'
import {
  getMappingList,
  createMapping,
  updateMapping,
  deleteMapping,
  importMappings,
  getSeatGroupOptions,
} from '@/api/customer/csLicenseRouting.js'
import { getLicenseFailedCsv, getLicenseTemplate, getCsEnterpriseOptions } from '@/api/customer/admin/csAdmin.js'

const { message, modal } = App.useApp()

const mappingTypeOptions = [
  { value: 'license', label: 'License' },
  { value: 'product_id', label: 'ProductID' },
  { value: 'company_id', label: 'CompanyID' },
]

const list = ref([])
const loading = ref(false)
const total = ref(0)
const page = ref(1)
const pageSize = ref(20)
const mappingType = ref(undefined)
const licenseKey = ref('')
const productId = ref('')
const companyIdKey = ref('')
const companyId = ref(undefined)
const seatGroupId = ref(undefined)
const seatGroupPath = ref([])
const seatGroups = ref([])
const companyOptions = ref([])
const companyLoading = ref(false)

const filteredSeatGroups = computed(() => {
  if (companyId.value == null) return seatGroups.value
  return seatGroups.value.filter((g) => String(g.companyId) === String(companyId.value))
})

const tablePagination = computed(() => ({
  current: page.value,
  pageSize: pageSize.value,
  total: total.value,
  showSizeChanger: true,
  pageSizeOptions: ['10', '20', '50', '100'],
  showTotal: (t) => `共 ${t} 条`,
  onChange: (cur, size) => {
    page.value = cur
    pageSize.value = size
    fetchList()
  },
}))

const columns = [
  { title: '类型', key: 'mappingType', width: 110 },
  { title: 'Key 值', dataIndex: 'mappingValue', key: 'mappingValue', width: 220 },
  { title: '所属企业', key: 'company', width: 180 },
  { title: '目标客服组', dataIndex: 'seatGroupName', key: 'seatGroupName', width: 160 },
  { title: '创建时间', key: 'createdAt', width: 180 },
  { title: '操作', key: 'action', fixed: 'right', width: 160 },
]

const seatGroupOptions = computed(() =>
  seatGroups.value.map((g) => ({
    value: g.id,
    label: `${g.name}（${g.companyName || g.companyId}）`,
  })),
)

// 筛选下拉改为「企业 → 客服组」二级级联，避免多个企业的同名默认组混淆
const seatGroupCascaderOptions = computed(() => {
  const map = new Map()
  for (const g of filteredSeatGroups.value) {
    const key = String(g.companyId)
    if (!map.has(key)) {
      map.set(key, { value: key, label: g.companyName || key, children: [] })
    }
    map.get(key).children.push({ value: g.id, label: g.name })
  }
  return Array.from(map.values())
})

async function fetchList() {
  loading.value = true
  try {
    const res = await getMappingList({
      page: page.value,
      pageSize: pageSize.value,
      mappingType: mappingType.value || undefined,
      license: licenseKey.value.trim() || undefined,
      productId: productId.value.trim() || undefined,
      companyIdKey: companyIdKey.value.trim() || undefined,
      companyId: companyId.value || undefined,
      seatGroupId: seatGroupId.value || undefined,
    })
    if (res.code !== 0) return
    list.value = res.data?.list || []
    total.value = res.data?.total || 0
  } finally {
    loading.value = false
  }
}

async function fetchSeatGroups() {
  const res = await getSeatGroupOptions({})
  if (res.code === 0) seatGroups.value = res.data?.list || []
}

async function fetchCompanyOptions() {
  if (companyOptions.value.length) return
  companyLoading.value = true
  try {
    const res = await getCsEnterpriseOptions({})
    if (res.code !== 0) return
    companyOptions.value = (res.data?.list || []).map((item) => ({
      value: item.companyId,
      label: item.name || item.companyId,
    }))
  } finally {
    companyLoading.value = false
  }
}

function handleSearch() {
  page.value = 1
  fetchList()
}

function handleCompanyChange() {
  seatGroupId.value = undefined
  seatGroupPath.value = []
}

function handleSeatGroupChange(path) {
  seatGroupId.value = Array.isArray(path) && path.length ? path[path.length - 1] : undefined
}

function handleReset() {
  mappingType.value = undefined
  licenseKey.value = ''
  productId.value = ''
  companyIdKey.value = ''
  companyId.value = undefined
  seatGroupId.value = undefined
  seatGroupPath.value = []
  page.value = 1
  fetchList()
}

function typeText(t) {
  return { license: 'License', product_id: 'ProductID', company_id: 'CompanyID' }[t] || t
}

function keyPlaceholder() {
  if (form.mappingType === 'license') return '请输入 License'
  if (form.mappingType === 'product_id') return '请输入 ProductID'
  return '请输入 CompanyID'
}

function formatTs(ts) {
  if (!ts) return '-'
  return dayjs(ts * 1000).format('YYYY-MM-DD HH:mm:ss')
}

// ---- 新增/编辑 ----
const formOpen = ref(false)
const formMode = ref('create')
const formSaving = ref(false)
const formRef = ref()
const form = reactive({ id: 0, mappingType: 'license', mappingValue: '', seatGroupId: undefined })

const formRules = {
  mappingType: [{ required: true, message: '请选择映射类型', trigger: 'change' }],
  mappingValue: [{ required: true, message: '请输入 Key 值', trigger: 'blur' }],
  seatGroupId: [{ required: true, message: '请选择目标客服组', trigger: 'change' }],
}

function openCreate() {
  formMode.value = 'create'
  form.id = 0
  form.mappingType = 'license'
  form.mappingValue = ''
  form.seatGroupId = undefined
  formOpen.value = true
}

function openEdit(record) {
  formMode.value = 'edit'
  form.id = record.id
  form.mappingType = record.mappingType
  form.mappingValue = record.mappingValue
  form.seatGroupId = record.seatGroupId
  formOpen.value = true
}

async function handleSave() {
  await formRef.value.validate()
  formSaving.value = true
  try {
    if (formMode.value === 'create') {
      const res = await createMapping({
        mappingType: form.mappingType,
        mappingValue: form.mappingValue,
        seatGroupId: form.seatGroupId,
      })
      if (res.code !== 0) return
      message.success('已新增')
    } else {
      const res = await updateMapping({ id: form.id, seatGroupId: form.seatGroupId })
      if (res.code !== 0) return
      message.success('已保存')
    }
    formOpen.value = false
    fetchList()
  } finally {
    formSaving.value = false
  }
}

function handleDelete(record) {
  modal.confirm({
    title: '确认删除',
    content: `确认删除该映射？${typeText(record.mappingType)}：${record.mappingValue}`,
    okText: '删除',
    okButtonProps: { danger: true },
    cancelText: '取消',
    onOk: async () => {
      const res = await deleteMapping({ id: record.id })
      if (res.code !== 0) return
      message.success('已删除')
      fetchList()
    },
  })
}

// ---- 批量导入 ----
const importOpen = ref(false)
const importing = ref(false)
const importMode = ref('text')
const importText = ref('')
const importFileName = ref('')
const importFileItems = ref([])
const importFileParsing = ref(false)
const importResult = ref(null)

function openImport() {
  importMode.value = 'text'
  importText.value = ''
  importFileName.value = ''
  importFileItems.value = []
  importResult.value = null
  importOpen.value = true
}

function downloadCsv(filename, content) {
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

async function handleDownloadTemplate() {
  const res = await getLicenseTemplate()
  if (res.code !== 0) return
  downloadCsv(res.data?.filename || 'license_mapping_template.csv', res.data?.content || '')
}

async function handleDownloadFailed() {
  if (!importResult.value?.importId) return
  const res = await getLicenseFailedCsv(importResult.value.importId)
  if (res.code !== 0) return
  downloadCsv(res.data?.filename || 'failed.csv', res.data?.content || '')
}

function resolveGroupId(token) {
  const t = String(token || '').trim()
  if (!t) return 0
  const byUuid = seatGroups.value.find((g) => String(g.uuid || '') === t)
  if (byUuid) return byUuid.id
  const byId = seatGroups.value.find((g) => String(g.id) === t)
  if (byId) return byId.id
  const byName = seatGroups.value.find(
    (g) => g.name === t || `${g.name}（${g.companyName || g.companyId}）` === t,
  )
  if (byName) return byName.id
  return Number(t) || 0
}

// 解析单行 CSV，支持双引号包裹的字段（Excel 导出常见）
function parseCsvLine(line) {
  const cols = []
  let cur = ''
  let quoted = false
  for (let i = 0; i < line.length; i++) {
    const ch = line[i]
    if (quoted) {
      if (ch === '"') {
        if (line[i + 1] === '"') {
          cur += '"'
          i++
        } else {
          quoted = false
        }
      } else {
        cur += ch
      }
    } else if (ch === '"') {
      quoted = true
    } else if (ch === ',' || ch === '，') {
      cols.push(cur)
      cur = ''
    } else {
      cur += ch
    }
  }
  cols.push(cur)
  return cols
}

const HEADER_ALIASES = {
  mapping_type: ['mapping_type', '类型', '映射类型'],
  key: ['key', '映射值', 'key值'],
  seat_group_uuid: ['seat_group_uuid', '客服组', '客服组uuid', '客服组id', '客服组名称'],
}

// 解析导入内容：兼容带表头的 CSV 模板，也兼容直接粘贴「类型,值,客服组」
function parseImportCsv(text) {
  const cleaned = String(text || '').replace(/^\uFEFF/, '')
  const items = []
  let header = null
  for (const raw of cleaned.split(/\r?\n/)) {
    const line = raw.trim()
    if (!line || line.startsWith('#')) continue
    const cols = parseCsvLine(line).map((s) => s.trim())
    if (!header) {
      const normalized = cols.map((c) => c.toLowerCase().replace(/\s+/g, '_'))
      const hasHeader = Object.values(HEADER_ALIASES).some((aliases) =>
        aliases.some((a) => normalized.includes(a.toLowerCase())),
      )
      if (hasHeader) {
        header = {}
        Object.entries(HEADER_ALIASES).forEach(([field, aliases]) => {
          const idx = cols.findIndex((c) => aliases.includes(c.toLowerCase().replace(/\s+/g, '_')))
          if (idx >= 0) header[field] = idx
        })
        continue
      }
    }
    const pick = (field, fallbackIdx) => {
      if (header) return cols[header[field] ?? -1] ?? ''
      return cols[fallbackIdx] ?? ''
    }
    items.push({
      mappingType: pick('mapping_type', 0),
      mappingValue: pick('key', 1),
      seatGroupId: resolveGroupId(pick('seat_group_uuid', 2)),
    })
  }
  return items
}

function readFileText(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result || ''))
    reader.onerror = () => reject(reader.error)
    reader.readAsText(file, 'utf-8')
  })
}

async function handleCsvFile(file) {
  if (!/\.csv$/i.test(file.name || '')) {
    message.error('请选择 .csv 文件')
    return false
  }
  importFileParsing.value = true
  try {
    const text = await readFileText(file)
    const items = parseImportCsv(text)
    if (!items.length) {
      message.warning('CSV 中未解析到有效数据')
      importFileName.value = ''
      importFileItems.value = []
      return false
    }
    importFileName.value = file.name
    importFileItems.value = items
    message.success(`已解析 ${items.length} 条数据`)
  } catch (err) {
    message.error(`读取 CSV 失败：${err?.message || err}`)
  } finally {
    importFileParsing.value = false
  }
  return false
}

async function handleImport() {
  const items = importMode.value === 'file' ? importFileItems.value : parseImportCsv(importText.value)
  if (!items.length) {
    message.warning(importMode.value === 'file' ? '请先上传 CSV 文件' : '请粘贴导入内容')
    return
  }
  if (items.length > 500) {
    message.error(`单次最多导入 500 条，当前 ${items.length} 条`)
    return
  }
  importing.value = true
  try {
    const res = await importMappings({ items })
    if (res.code !== 0) return
    importResult.value = res.data || null
    message.success(`导入完成：成功 ${res.data?.success || 0}，失败 ${res.data?.failed || 0}`)
    fetchList()
  } finally {
    importing.value = false
  }
}

onMounted(() => {
  fetchList()
  fetchSeatGroups()
  fetchCompanyOptions()
})
</script>

<template>
  <hmContainer>
    <div class="flex items-center gap-12 mb-12 flex-wrap">
      <a-select
        v-model:value="mappingType"
        :options="mappingTypeOptions"
        placeholder="按类型筛选"
        allow-clear
        style="width: 150px"
      />
      <a-input
        v-model:value="licenseKey"
        placeholder="License 精确匹配"
        allow-clear
        style="width: 190px"
        @press-enter="handleSearch"
      />
      <a-input
        v-model:value="productId"
        placeholder="ProductID 精确匹配"
        allow-clear
        style="width: 190px"
        @press-enter="handleSearch"
      />
      <a-input
        v-model:value="companyIdKey"
        placeholder="CompanyID 精确匹配"
        allow-clear
        style="width: 190px"
        @press-enter="handleSearch"
      />
      <a-select
        v-model:value="companyId"
        :options="companyOptions"
        :loading="companyLoading"
        placeholder="按企业筛选"
        allow-clear
        show-search
        option-filter-prop="label"
        style="width: 210px"
        @change="handleCompanyChange"
      />
      <a-cascader
        v-model:value="seatGroupPath"
        :options="seatGroupCascaderOptions"
        placeholder="按客服组筛选（企业 / 客服组）"
        allow-clear
        show-search
        style="width: 260px"
        @change="handleSeatGroupChange"
      />
      <a-button type="primary" @click="handleSearch">
        <template #icon><SearchOutlined /></template>
        搜索
      </a-button>
      <a-button @click="handleReset">
        <template #icon><ReloadOutlined /></template>
        重置
      </a-button>
      <div class="flex-1"></div>
      <a-button @click="handleDownloadTemplate">下载 CSV 模板</a-button>
      <a-button @click="openImport">批量导入</a-button>
      <a-button type="primary" @click="openCreate">
        <template #icon><PlusOutlined /></template>
        新建映射
      </a-button>
    </div>

    <a-card variant="borderless">
      <a-table
        :data-source="list"
        :columns="columns"
        :loading="loading"
        row-key="id"
        bordered
        size="middle"
        :scroll="{ x: 1010 }"
        :pagination="tablePagination"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'mappingType'">
            <a-tag>{{ typeText(record.mappingType) }}</a-tag>
          </template>
          <template v-else-if="column.key === 'mappingValue'">
            <span style="font-family: monospace">{{ record.mappingValue }}</span>
          </template>
          <template v-else-if="column.key === 'company'">
            {{ record.companyName || record.companyId || '-' }}
          </template>
          <template v-else-if="column.key === 'createdAt'">{{ formatTs(record.createdAt) }}</template>
          <template v-else-if="column.key === 'action'">
            <a-space :size="8">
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
          <a-empty v-if="!loading" description="暂无映射" />
        </template>
      </a-table>
    </a-card>

    <!-- 新增/编辑 -->
    <a-modal
      v-model:open="formOpen"
      :title="formMode === 'create' ? '新建映射' : '编辑映射'"
      :width="520"
      :mask="{ closable: false }"
      destroy-on-hidden
    >
      <a-form ref="formRef" :model="form" :rules="formRules" layout="vertical">
        <a-form-item label="映射类型" name="mappingType">
          <a-select v-model:value="form.mappingType" :options="mappingTypeOptions" :disabled="formMode === 'edit'" />
        </a-form-item>
        <a-form-item label="Key 值" name="mappingValue">
          <div class="flex items-center gap-8" style="width: 100%">
            <a-input v-model:value="form.mappingValue" :disabled="formMode === 'edit'" :placeholder="keyPlaceholder()" />
            <span v-if="formMode === 'edit'" class="c-secondary" style="white-space: nowrap">（Key 不可修改）</span>
          </div>
        </a-form-item>
        <a-form-item label="目标客服组" name="seatGroupId">
          <a-select
            v-model:value="form.seatGroupId"
            show-search
            :options="seatGroupOptions"
            placeholder="请选择目标客服组"
            option-filter-prop="label"
          />
        </a-form-item>
      </a-form>
      <template #footer>
        <a-button @click="formOpen = false">取消</a-button>
        <a-button type="primary" :loading="formSaving" @click="handleSave">{{ formMode === 'create' ? '创建' : '保存' }}</a-button>
      </template>
    </a-modal>

    <!-- 批量导入 -->
    <a-modal
      v-model:open="importOpen"
      title="批量导入映射"
      :width="640"
      :mask="{ closable: false }"
      destroy-on-hidden
    >
      <a-alert
        type="info"
        show-icon
        title="支持上传 CSV 文件或直接粘贴文本，二者选其一"
        description="每行一条：mapping_type,key,seat_group_uuid。mapping_type 支持 license / product_id / company_id；seat_group_uuid 填客服组 UUID、ID 或名称均可；以 # 开头的注释行会被忽略。"
      />
      <div class="mt-12">
        <a-radio-group
          v-model:value="importMode"
          option-type="button"
          :options="[
            { label: '粘贴文本', value: 'text' },
            { label: '上传 CSV 文件', value: 'file' },
          ]"
        />
      </div>
      <a-textarea
        v-if="importMode === 'text'"
        v-model:value="importText"
        class="mt-12"
        :rows="10"
        placeholder="mapping_type,key,seat_group_uuid&#10;license,LIC-001,3&#10;product_id,1001,北美客服组"
      />
      <div v-else class="mt-12">
        <a-upload accept=".csv" :show-upload-list="false" :before-upload="handleCsvFile">
          <a-button :loading="importFileParsing">
            <template #icon><UploadOutlined /></template>
            选择 CSV 文件
          </a-button>
        </a-upload>
        <span v-if="importFileName" class="c-secondary" style="margin-left: 12px; font-size: 12px">
          已选择：{{ importFileName }}（解析 {{ importFileItems.length }} 条）
        </span>
        <div v-else class="c-secondary" style="margin-top: 8px; font-size: 12px">
          仅支持 .csv 文件，表头格式与「下载 CSV 模板」一致
        </div>
      </div>
      <div v-if="importResult" class="mt-12">
        <div>总数 {{ importResult.total }}，成功 {{ importResult.success }}，失败 {{ importResult.failed }}</div>
        <div v-if="importResult.errors?.length" class="mt-8" style="max-height: 160px; overflow: auto">
          <div v-for="(e, i) in importResult.errors" :key="i" class="c-error">{{ e }}</div>
          <a-button v-if="importResult.importId" size="small" class="mt-8" @click="handleDownloadFailed">下载失败明细 CSV</a-button>
        </div>
      </div>
      <template #footer>
        <a-button @click="importOpen = false">关闭</a-button>
        <a-button type="primary" :loading="importing" @click="handleImport">开始导入</a-button>
      </template>
    </a-modal>
  </hmContainer>
</template>
