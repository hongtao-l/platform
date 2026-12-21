<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { App } from 'antdv-next'
import { PlusOutlined, ReloadOutlined, SearchOutlined } from '@antdv-next/icons'
import dayjs from 'dayjs'
import { getCompanyList2 } from '@/api/company.js'
import {
  createCsProductLine,
  deleteAdminCompanyStaff,
  deleteCsProductLine,
  getAdminCompanyStaffList,
  getAdminEnterpriseList,
  getCsProductLineList,
  resetAdminCompanyStaffPassword,
  updateAdminCompanyStaff,
  updateCsProductLine,
} from '@/api/customer/csEnterpriseManage.js'
import {
  createCsEnterprise,
  deleteCsEnterprise,
  updateCsEnterprise,
} from '@/api/customer/admin/csAdmin.js'
import {
  getEnterpriseRegions,
  saveEnterpriseRegions,
} from '@/api/customer/csEnterpriseRegion.js'
import { getCsBusinessConfig, saveCsBusinessConfig } from '@/api/customer/csBillingAdmin.js'

const { message, modal } = App.useApp()

const keyword = ref('')
const list = ref([])
const total = ref(0)
const page = ref(1)
const pageSize = ref(20)
const loading = ref(false)

const columns = [
  { title: '企业名称', key: 'name', width: 220 },
  { title: '企业ID', key: 'enterpriseCode', width: 160 },
  { title: '席位配额', dataIndex: 'seatQuota', key: 'seatQuota', width: 100, align: 'center' },
  { title: '已用席位', key: 'usedSeats', width: 100, align: 'center' },
  { title: '状态', key: 'status', width: 100, align: 'center' },
  { title: '创建时间', key: 'createdAt', width: 170 },
  { title: '更新时间', key: 'updatedAt', width: 170 },
  { title: '操作', key: 'action', width: 340, fixed: 'right', align: 'center' },
]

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

function formatTs(ts) {
  return ts ? dayjs(ts * 1000).format('YYYY-MM-DD HH:mm:ss') : '-'
}

function statusText(status) {
  return { 1: '启用', 0: '停用' }[status] || '-'
}

function statusColor(status) {
  return { 1: 'green', 0: 'default' }[status] || 'default'
}

async function fetchList() {
  loading.value = true
  try {
    const res = await getAdminEnterpriseList({
      keyword: keyword.value || undefined,
      page: page.value,
      pageSize: pageSize.value,
    })
    if (res.code === 0) {
      list.value = res.data?.list || []
      total.value = res.data?.total || 0
    }
  } finally {
    loading.value = false
  }
}

function handleSearch() {
  page.value = 1
  fetchList()
}

function handleReset() {
  keyword.value = ''
  page.value = 1
  fetchList()
}

// ---------- 展开行 Tab 数据 ----------
const staffMap = reactive({})
const staffLoading = reactive({})
const plMap = reactive({})
const plLoading = reactive({})
const regionMap = reactive({})
const allRegionsMap = reactive({})
const regionLoading = reactive({})
const regionError = reactive({})

const staffColumns = [
  { title: '用户名', dataIndex: 'username', key: 'username', width: 160 },
  { title: '姓名', dataIndex: 'name', key: 'name', width: 140 },
  { title: '邮箱', dataIndex: 'email', key: 'email', width: 200 },
  { title: '状态', key: 'status', width: 90, align: 'center' },
  { title: '操作', key: 'action', width: 220, align: 'center' },
]

const plColumns = [
  { title: '产品线名称', dataIndex: 'name', key: 'name', width: 200 },
  { title: '描述', dataIndex: 'description', key: 'description' },
  { title: '创建时间', key: 'createdAt', width: 170 },
  { title: '操作', key: 'action', width: 140, align: 'center' },
]

const regionColumns = [
  { title: '区域编码', dataIndex: 'regionCode', key: 'regionCode', width: 110 },
  { title: '区域名称', dataIndex: 'displayName', key: 'displayName', width: 150 },
  { title: '同步状态', key: 'authStatus', width: 110, align: 'center' },
  { title: '授权时间', key: 'authorizedAt', width: 170 },
]

const authStatusMap = {
  pending_initial_sync: { label: '待同步', color: 'gold' },
  synced: { label: '已同步', color: 'green' },
  sync_failed: { label: '同步失败', color: 'red' },
}

async function loadStaff(companyId) {
  staffLoading[companyId] = true
  try {
    const res = await getAdminCompanyStaffList({ companyId, page: 1, pageSize: 200 })
    staffMap[companyId] = res.code === 0 ? res.data?.list || [] : []
  } catch {
    staffMap[companyId] = []
  } finally {
    staffLoading[companyId] = false
  }
}

async function loadProductLines(companyId) {
  plLoading[companyId] = true
  try {
    const res = await getCsProductLineList({ companyId })
    plMap[companyId] = res.code === 0 ? res.data?.list || [] : []
  } catch {
    plMap[companyId] = []
  } finally {
    plLoading[companyId] = false
  }
}

async function loadRegions(companyId) {
  regionLoading[companyId] = true
  regionError[companyId] = false
  try {
    const res = await getEnterpriseRegions({ companyId })
    if (res.code === 0) {
      regionMap[companyId] = res.data?.authorized || []
      allRegionsMap[companyId] = res.data?.allRegions || []
    } else {
      regionMap[companyId] = []
      allRegionsMap[companyId] = []
      regionError[companyId] = true
    }
  } catch {
    regionMap[companyId] = []
    allRegionsMap[companyId] = []
    regionError[companyId] = true
  } finally {
    regionLoading[companyId] = false
  }
}

function handleExpand(expanded, record) {
  if (!expanded) return
  const id = record.companyId
  loadStaff(id)
  loadProductLines(id)
  loadRegions(id)
}

// ---------- 区域授权：添加区域 ----------
// 中心区域（cn）是配置写入源，不参与企业授权；只允许添加尚未授权的节点区域。
const regionModalOpen = ref(false)
const regionSaving = ref(false)
const regionCompanyId = ref('')
const regionSelected = ref([])

const regionOptions = computed(() => {
  const id = regionCompanyId.value
  const authorized = new Set((regionMap[id] || []).map((r) => r.regionCode))
  return (allRegionsMap[id] || [])
    .filter((r) => !r.isCentral && !authorized.has(r.regionCode))
    .map((r) => ({
      value: r.regionCode,
      label: `${r.displayName || r.regionCode}（${r.regionCode}）`,
    }))
})

function openAddRegion(companyId) {
  regionCompanyId.value = companyId
  regionSelected.value = []
  regionModalOpen.value = true
}

async function saveRegions() {
  if (!regionSelected.value.length) {
    message.warning('请选择要添加的区域')
    return
  }
  const id = regionCompanyId.value
  const current = (regionMap[id] || []).map((r) => r.regionCode)
  regionSaving.value = true
  try {
    const res = await saveEnterpriseRegions({
      companyId: id,
      regionCodes: [...current, ...regionSelected.value],
    })
    if (res.code !== 0) return
    message.success('区域已添加')
    regionModalOpen.value = false
    loadRegions(id)
  } finally {
    regionSaving.value = false
  }
}

// ---------- 企业账号（员工）编辑 ----------
// 企业下账号统一由平台角色开通，企业管理只允许编辑/禁用/重置密码，不再提供新增入口。
const staffModalOpen = ref(false)
const staffSaving = ref(false)
const staffCompanyId = ref('')
const staffForm = reactive({ userId: 0, username: '', nickname: '', email: '', isDisabled: false })

function openEditStaff(companyId, staff) {
  staffCompanyId.value = companyId
  Object.assign(staffForm, {
    userId: staff.userId,
    username: staff.username,
    nickname: staff.name || '',
    email: staff.email || '',
    isDisabled: !!staff.isDisabled,
  })
  staffModalOpen.value = true
}

async function saveStaff() {
  staffSaving.value = true
  try {
    const res = await updateAdminCompanyStaff({
      companyId: staffCompanyId.value,
      userId: staffForm.userId,
      nickname: staffForm.nickname || undefined,
      email: staffForm.email || undefined,
      isDisabled: staffForm.isDisabled,
    })
    if (res.code !== 0) return
    message.success('已保存')
    staffModalOpen.value = false
    loadStaff(staffCompanyId.value)
    fetchList()
  } finally {
    staffSaving.value = false
  }
}

const pwdModalOpen = ref(false)
const pwdSaving = ref(false)
const pwdCompanyId = ref('')
const pwdUserId = ref(0)
const pwdUsername = ref('')
const pwdForm = reactive({ newPassword: '' })

function openResetStaffPassword(companyId, staff) {
  pwdCompanyId.value = companyId
  pwdUserId.value = staff.userId
  pwdUsername.value = staff.username
  pwdForm.newPassword = ''
  pwdModalOpen.value = true
}

async function saveResetStaffPassword() {
  if (!pwdForm.newPassword || pwdForm.newPassword.length < 6) {
    message.warning('新密码至少 6 位')
    return
  }
  pwdSaving.value = true
  try {
    const res = await resetAdminCompanyStaffPassword({
      companyId: pwdCompanyId.value,
      userId: pwdUserId.value,
      newPassword: pwdForm.newPassword,
    })
    if (res.code !== 0) return
    message.success('密码已重置')
    pwdModalOpen.value = false
  } finally {
    pwdSaving.value = false
  }
}

function removeStaff(companyId, staff) {
  modal.confirm({
    title: '确认删除',
    content: `确定删除员工「${staff.username}」吗？其坐席与工作台账号会一并删除。`,
    okText: '确定',
    cancelText: '取消',
    okButtonProps: { danger: true },
    onOk: async () => {
      const res = await deleteAdminCompanyStaff({ companyId, userId: staff.userId })
      if (res.code !== 0) return
      message.success('已删除')
      loadStaff(companyId)
      fetchList()
    },
  })
}

// ---------- 产品线 CRUD ----------
const plModalOpen = ref(false)
const plModalMode = ref('create')
const plSaving = ref(false)
const plCompanyId = ref('')
const plForm = reactive({ id: 0, name: '', description: '' })

function openCreatePl(companyId) {
  plCompanyId.value = companyId
  plModalMode.value = 'create'
  Object.assign(plForm, { id: 0, name: '', description: '' })
  plModalOpen.value = true
}

function openEditPl(companyId, pl) {
  plCompanyId.value = companyId
  plModalMode.value = 'edit'
  Object.assign(plForm, { id: pl.id, name: pl.name || '', description: pl.description || '' })
  plModalOpen.value = true
}

async function savePl() {
  if (!plForm.name.trim()) {
    message.warning('请输入产品线名称')
    return
  }
  plSaving.value = true
  try {
    const payload = {
      companyId: plCompanyId.value,
      name: plForm.name.trim(),
      description: plForm.description || '',
    }
    const res =
      plModalMode.value === 'create'
        ? await createCsProductLine(payload)
        : await updateCsProductLine({ id: plForm.id, ...payload })
    if (res.code !== 0) return
    message.success(plModalMode.value === 'create' ? '已创建' : '已保存')
    plModalOpen.value = false
    loadProductLines(plCompanyId.value)
  } finally {
    plSaving.value = false
  }
}

function removePl(companyId, pl) {
  modal.confirm({
    title: '确认删除',
    content: `确定删除产品线「${pl.name}」吗？`,
    okText: '确定',
    cancelText: '取消',
    okButtonProps: { danger: true },
    onOk: async () => {
      const res = await deleteCsProductLine({ id: pl.id, companyId })
      if (res.code !== 0) return
      message.success('已删除')
      loadProductLines(companyId)
    },
  })
}

// ---------- 新增 / 编辑 ----------
// 与原版一致：企业名称 + 企业ID + 席位配额 + 配置信息；
// 差异：企业名称/企业ID 通过选择生态企业自动带入。
const formOpen = ref(false)
const formMode = ref('create')
const formSaving = ref(false)
const form = reactive({
  id: 0,
  companyId: '',
  name: '',
  enterpriseCode: '',
  seatQuota: 0,
  configJson: '',
})

const companyOptions = ref([])
const companyLoading = ref(false)

async function fetchCompanyOptions(search) {
  companyLoading.value = true
  try {
    const res = await getCompanyList2({ name: search || undefined, page: 1, pageSize: 50 })
    if (res.code === 0) {
      companyOptions.value = (res.data?.list || []).map((c) => ({
        value: c.companyId,
        label: `${c.name || '-'}（${c.companyId}）`,
        name: c.name || '',
      }))
    }
  } finally {
    companyLoading.value = false
  }
}

// 选中生态企业后，把名称与企业ID 带入原版表单字段
function handleCompanySelect(companyId) {
  const opt = companyOptions.value.find((o) => o.value === companyId)
  form.name = opt?.name || ''
  form.enterpriseCode = companyId || ''
}

function openCreate() {
  formMode.value = 'create'
  Object.assign(form, {
    id: 0,
    companyId: '',
    name: '',
    enterpriseCode: '',
    seatQuota: 0,
    configJson: '',
  })
  formOpen.value = true
  fetchCompanyOptions('')
}

function openEdit(record) {
  formMode.value = 'edit'
  form.companyId = record.companyId
  form.name = record.enterpriseName || record.name || ''
  form.enterpriseCode = record.enterpriseCode || record.companyId || ''
  form.seatQuota = record.seatQuota ?? 0
  form.configJson = record.configJson || ''
  // 保证编辑时下拉能显示当前企业
  if (record.companyId && !companyOptions.value.some((o) => o.value === record.companyId)) {
    companyOptions.value.unshift({
      value: record.companyId,
      label: `${record.name || record.companyId}（${record.companyId}）`,
      name: record.name || '',
    })
  }
  formOpen.value = true
  if (!companyOptions.value.length) fetchCompanyOptions('')
}

async function handleSubmit() {
  if (!form.companyId) {
    message.warning('请选择企业')
    return
  }
  if (!form.name.trim()) {
    message.warning('请输入企业名称')
    return
  }
  const quota = Number(form.seatQuota)
  if (form.seatQuota === null || form.seatQuota === undefined || Number.isNaN(quota) || quota < 0) {
    message.warning('请输入有效的席位配额')
    return
  }
  const configJson = form.configJson.trim()
  if (configJson) {
    try {
      JSON.parse(configJson)
    } catch {
      message.warning('配置信息必须是合法的 JSON')
      return
    }
  }
  formSaving.value = true
  try {
    const payload = {
      enterpriseName: form.name.trim(),
      enterpriseCode: form.enterpriseCode.trim() || undefined,
      seatQuota: quota,
      configJson: configJson || undefined,
    }
    const res =
      formMode.value === 'create'
        ? await createCsEnterprise({ companyId: form.companyId, ...payload })
        : await updateCsEnterprise({ id: form.id, ...payload })
    if (res.code !== 0) return
    message.success(formMode.value === 'create' ? '创建成功' : '更新成功')
    formOpen.value = false
    fetchList()
  } finally {
    formSaving.value = false
  }
}

function handleToggleStatus(record) {
  const next = record.status === 1 ? 0 : 1
  const label = record.enterpriseName || record.name || record.companyId
  modal.confirm({
    title: next === 0 ? `确认停用企业「${label}」？` : `确认启用企业「${label}」？`,
    okText: '确定',
    cancelText: '取消',
    onOk: async () => {
      const res = await updateCsEnterprise({ id: record.id, status: next })
      if (res.code !== 0) return
      message.success(next === 0 ? '已停用' : '已启用')
      fetchList()
    },
  })
}

function handleDelete(record) {
  const label = record.enterpriseName || record.name || record.companyId
  modal.confirm({
    title: '确认删除',
    content: `确定删除企业「${label}」吗？若存在关联的席位或产品线将无法删除。`,
    okText: '确定',
    cancelText: '取消',
    onOk: async () => {
      const res = await deleteCsEnterprise(record.id)
      if (res.code !== 0) return
      message.success('删除成功')
      fetchList()
    },
  })
}

// ---------- 商务配置 ----------
const bizOpen = ref(false)
const bizLoading = ref(false)
const bizSaving = ref(false)
const bizCompany = reactive({ companyId: '', name: '' })
const bizForm = reactive({
  includedSeats: 2,
  seatBillingModes: 3,
  seatPrice: 0,
  seatPermanentPrice: 0,
  defaultDurationMonths: 1,
  maxSeats: 0,
  tokenPrice: 0,
  includedTokensDaily: 5,
  status: 1,
})

async function openBusinessConfig(record) {
  bizCompany.companyId = record.companyId || ''
  bizCompany.name = record.enterpriseName || record.name || ''
  bizOpen.value = true
  bizLoading.value = true
  try {
    const res = await getCsBusinessConfig({ companyId: bizCompany.companyId })
    if (res.code !== 0) {
      message.error(res.message || '查询失败')
      return
    }
    const d = res.data || {}
    Object.assign(bizForm, {
      includedSeats: d.includedSeats ?? 2,
      seatBillingModes: d.seatBillingModes ?? 3,
      seatPrice: (d.seatPrice || 0) / 100,
      seatPermanentPrice: (d.seatPermanentPrice || 0) / 100,
      defaultDurationMonths: d.defaultDurationMonths ?? 1,
      maxSeats: d.maxSeats ?? 0,
      tokenPrice: (d.tokenPrice || 0) / 100,
      includedTokensDaily: d.includedTokensDaily ?? 5,
      status: d.status ?? 1,
    })
  } finally {
    bizLoading.value = false
  }
}

async function saveBusinessConfig() {
  if (!bizCompany.companyId) return
  bizSaving.value = true
  try {
    const res = await saveCsBusinessConfig({
      companyId: bizCompany.companyId,
      includedSeats: bizForm.includedSeats,
      seatBillingModes: bizForm.seatBillingModes,
      seatPrice: Math.round(Number(bizForm.seatPrice || 0) * 100),
      seatPermanentPrice: Math.round(Number(bizForm.seatPermanentPrice || 0) * 100),
      defaultDurationMonths: bizForm.defaultDurationMonths,
      maxSeats: bizForm.maxSeats,
      tokenPrice: Math.round(Number(bizForm.tokenPrice || 0) * 100),
      includedTokensDaily: bizForm.includedTokensDaily,
      status: bizForm.status ? 1 : 0,
    })
    if (res.code !== 0) {
      message.error(res.message || '保存失败')
      return
    }
    message.success('已保存')
    bizOpen.value = false
  } finally {
    bizSaving.value = false
  }
}

onMounted(fetchList)
</script>

<template>
  <hmContainer>
    <a-card variant="borderless">
      <div class="flex items-center gap-12 mb-12">
        <a-input
          v-model:value="keyword"
          placeholder="企业名称 / 企业ID"
          allow-clear
          style="width: 280px"
          @press-enter="handleSearch"
        />
        <a-button type="primary" @click="handleSearch">
          <template #icon><SearchOutlined /></template>
          查询
        </a-button>
        <a-button @click="handleReset">
          <template #icon><ReloadOutlined /></template>
          重置
        </a-button>
        <div class="flex-1"></div>
        <a-button type="primary" @click="openCreate">
          <template #icon><PlusOutlined /></template>
          新增企业
        </a-button>
      </div>

      <a-table
        :data-source="list"
        :columns="columns"
        :loading="loading"
        row-key="id"
        bordered
        size="middle"
        :scroll="{ x: 1600 }"
        :pagination="tablePagination"
        :expandable="{ onExpand: handleExpand }"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'name'">{{ record.enterpriseName || record.name || '-' }}</template>
          <template v-else-if="column.key === 'enterpriseCode'">{{ record.enterpriseCode || '-' }}</template>
          <template v-else-if="column.key === 'usedSeats'">{{ record.usedSeats }} / {{ record.seatQuota }}</template>
          <template v-else-if="column.key === 'status'">
            <a-tag :color="statusColor(record.status)">{{ statusText(record.status) }}</a-tag>
          </template>
          <template v-else-if="column.key === 'createdAt'">{{ formatTs(record.createdAt) }}</template>
          <template v-else-if="column.key === 'updatedAt'">{{ formatTs(record.updatedAt) }}</template>
          <template v-else-if="column.key === 'action'">
            <a-button type="link" size="small" class="p-0" @click="openEdit(record)">编辑</a-button>
            <a-button type="link" size="small" class="p-0" style="margin: 0 8px" @click="openBusinessConfig(record)">商务配置</a-button>
            <a-switch
              :checked="record.status === 1"
              checked-children="启用"
              un-checked-children="禁用"
              size="small"
              style="margin: 0 8px"
              @change="handleToggleStatus(record)"
            />
            <a-button type="link" size="small" class="p-0" danger @click="handleDelete(record)">删除</a-button>
          </template>
        </template>

        <template #expandedRowRender="{ record }">
          <div class="p-12">
            <a-tabs size="small">
              <a-tab-pane key="staff" tab="企业账号">
                <a-table
                  :data-source="staffMap[record.companyId] || []"
                  :columns="staffColumns"
                  :loading="staffLoading[record.companyId]"
                  row-key="userId"
                  size="small"
                  :pagination="false"
                >
                  <template #bodyCell="{ column: staffColumn, record: staff }">
                    <template v-if="staffColumn.key === 'status'">
                      <a-tag :color="staff.isDisabled ? 'default' : 'green'">{{ staff.isDisabled ? '禁用' : '启用' }}</a-tag>
                    </template>
                    <template v-else-if="staffColumn.key === 'action'">
                      <a-space :size="4">
                        <a-button type="link" size="small" class="p-0" @click="openEditStaff(record.companyId, staff)">编辑</a-button>
                        <a-button type="link" size="small" class="p-0" @click="openResetStaffPassword(record.companyId, staff)">重置密码</a-button>
                        <a-button type="link" size="small" class="p-0" danger @click="removeStaff(record.companyId, staff)">删除</a-button>
                      </a-space>
                    </template>
                  </template>
                </a-table>
              </a-tab-pane>

              <a-tab-pane key="productLine" tab="产品线">
                <div class="flex items-center mb-8">
                  <div class="flex-1"></div>
                  <a-button size="small" type="primary" @click="openCreatePl(record.companyId)">
                    <template #icon><PlusOutlined /></template>
                    新增产品线
                  </a-button>
                </div>
                <a-table
                  :data-source="plMap[record.companyId] || []"
                  :columns="plColumns"
                  :loading="plLoading[record.companyId]"
                  row-key="id"
                  size="small"
                  :pagination="false"
                >
                  <template #bodyCell="{ column: plColumn, record: pl }">
                    <template v-if="plColumn.key === 'createdAt'">{{ formatTs(pl.createdAt) }}</template>
                    <template v-else-if="plColumn.key === 'description'">{{ pl.description || '-' }}</template>
                    <template v-else-if="plColumn.key === 'action'">
                      <a-space :size="4">
                        <a-button type="link" size="small" class="p-0" @click="openEditPl(record.companyId, pl)">编辑</a-button>
                        <a-button type="link" size="small" class="p-0" danger @click="removePl(record.companyId, pl)">删除</a-button>
                      </a-space>
                    </template>
                  </template>
                </a-table>
              </a-tab-pane>

              <a-tab-pane key="region" tab="区域授权">
                <div class="flex items-center mb-8">
                  <div class="flex-1"></div>
                  <a-button size="small" type="primary" @click="openAddRegion(record.companyId)">
                    <template #icon><PlusOutlined /></template>
                    添加区域
                  </a-button>
                </div>
                <a-empty v-if="regionError[record.companyId]" description="暂未接入" />
                <a-table
                  v-else
                  :data-source="regionMap[record.companyId] || []"
                  :columns="regionColumns"
                  :loading="regionLoading[record.companyId]"
                  row-key="regionCode"
                  size="small"
                  :pagination="false"
                >
                  <template #bodyCell="{ column: regionColumn, record: region }">
                    <template v-if="regionColumn.key === 'authStatus'">
                      <a-tag :color="authStatusMap[region.authStatus]?.color || 'default'">
                        {{ authStatusMap[region.authStatus]?.label || region.authStatus || '-' }}
                      </a-tag>
                    </template>
                    <template v-else-if="regionColumn.key === 'authorizedAt'">{{ formatTs(region.authorizedAt) }}</template>
                  </template>
                </a-table>
              </a-tab-pane>
            </a-tabs>
          </div>
        </template>
      </a-table>
    </a-card>

    <a-modal
      v-model:open="formOpen"
      :title="formMode === 'create' ? '新增企业' : '编辑企业'"
      :width="520"
      :mask="{ closable: false }"
      destroy-on-hidden
    >
      <a-form layout="vertical">
        <a-form-item label="选择企业" required>
          <a-select
            v-model:value="form.companyId"
            show-search
            allow-clear
            :filter-option="false"
            :loading="companyLoading"
            :disabled="formMode === 'edit'"
            :options="companyOptions"
            placeholder="搜索并选择生态企业"
            @search="fetchCompanyOptions"
            @focus="!companyOptions.length && fetchCompanyOptions('')"
            @change="handleCompanySelect"
          />
          <div class="c-secondary mt-4" style="font-size: 12px">
            选择后自动带入下方企业名称与企业ID。
          </div>
        </a-form-item>
        <a-form-item label="企业名称" required>
          <a-input v-model:value="form.name" :maxlength="128" placeholder="请输入企业名称" />
        </a-form-item>
        <a-form-item label="企业ID">
          <a-input v-model:value="form.enterpriseCode" :maxlength="64" placeholder="自定义企业标识（可选）" />
        </a-form-item>
        <a-form-item label="席位配额" required>
          <a-input-number v-model:value="form.seatQuota" :min="0" style="width: 100%" />
        </a-form-item>
        <a-form-item label="配置信息">
          <a-textarea v-model:value="form.configJson" :rows="4" placeholder="JSON 格式配置（可选）" />
        </a-form-item>
      </a-form>
      <template #footer>
        <a-space>
          <a-button @click="formOpen = false">取消</a-button>
          <a-button type="primary" :loading="formSaving" @click="handleSubmit">确定</a-button>
        </a-space>
      </template>
    </a-modal>

    <a-modal
      v-model:open="staffModalOpen"
      title="编辑员工"
      :width="520"
      :mask="{ closable: false }"
    >
      <a-form layout="vertical">
        <a-form-item label="用户名">
          <a-input v-model:value="staffForm.username" :maxlength="100" disabled />
        </a-form-item>
        <a-form-item label="姓名">
          <a-input v-model:value="staffForm.nickname" :maxlength="100" placeholder="缺省同用户名" />
        </a-form-item>
        <a-form-item label="邮箱">
          <a-input v-model:value="staffForm.email" :maxlength="255" placeholder="选填" />
        </a-form-item>
        <a-form-item label="禁用账号">
          <a-switch v-model:checked="staffForm.isDisabled" />
        </a-form-item>
      </a-form>
      <template #footer>
        <a-space>
          <a-button @click="staffModalOpen = false">取消</a-button>
          <a-button type="primary" :loading="staffSaving" @click="saveStaff">保存</a-button>
        </a-space>
      </template>
    </a-modal>

    <a-modal v-model:open="pwdModalOpen" :title="`重置密码 · ${pwdUsername}`" :width="440" :mask="{ closable: false }">
      <a-form layout="vertical">
        <a-form-item label="新密码" required>
          <a-input-password v-model:value="pwdForm.newPassword" placeholder="至少 6 位" />
        </a-form-item>
      </a-form>
      <template #footer>
        <a-space>
          <a-button @click="pwdModalOpen = false">取消</a-button>
          <a-button type="primary" :loading="pwdSaving" @click="saveResetStaffPassword">确定</a-button>
        </a-space>
      </template>
    </a-modal>

    <a-modal
      v-model:open="plModalOpen"
      :title="plModalMode === 'create' ? '新增产品线' : '编辑产品线'"
      :width="520"
      :mask="{ closable: false }"
    >
      <a-form layout="vertical">
        <a-form-item label="产品线名称" required>
          <a-input v-model:value="plForm.name" :maxlength="200" placeholder="请输入产品线名称" />
        </a-form-item>
        <a-form-item label="描述">
          <a-textarea v-model:value="plForm.description" :rows="2" placeholder="选填" />
        </a-form-item>
      </a-form>
      <template #footer>
        <a-space>
          <a-button @click="plModalOpen = false">取消</a-button>
          <a-button type="primary" :loading="plSaving" @click="savePl">保存</a-button>
        </a-space>
      </template>
    </a-modal>

    <a-modal
      v-model:open="regionModalOpen"
      title="添加区域"
      :width="480"
      :mask="{ closable: false }"
    >
      <a-form layout="vertical">
        <a-form-item label="选择区域" required>
          <a-select
            v-model:value="regionSelected"
            mode="multiple"
            :options="regionOptions"
            :placeholder="regionOptions.length ? '请选择要授权的区域' : '暂无可添加的区域'"
            :disabled="!regionOptions.length"
            style="width: 100%"
          />
          <div class="c-secondary mt-4" style="font-size: 12px">
            中心区域（cn）为配置写入源，不参与企业授权。
          </div>
        </a-form-item>
      </a-form>
      <template #footer>
        <a-space>
          <a-button @click="regionModalOpen = false">取消</a-button>
          <a-button type="primary" :loading="regionSaving" @click="saveRegions">确定</a-button>
        </a-space>
      </template>
    </a-modal>
    <!-- 客服商务配置抽屉 -->
    <a-drawer
      v-model:open="bizOpen"
      placement="right"
      :size="560"
      title="客服商务配置"
      :mask="{ closable: false }"
    >
      <a-spin :spinning="bizLoading">
        <a-form layout="vertical">
          <a-form-item label="企业">
            <a-input :value="`${bizCompany.name || '-'}（${bizCompany.companyId}）`" disabled />
          </a-form-item>
          <a-row :gutter="16">
            <a-col :span="12">
              <a-form-item label="免费坐席">
                <a-input-number v-model:value="bizForm.includedSeats" :min="0" style="width: 100%" />
              </a-form-item>
            </a-col>
            <a-col :span="12">
              <a-form-item label="支持购买方式">
                <a-select
                  v-model:value="bizForm.seatBillingModes"
                  :options="[
                    { value: 1, label: '只月费' },
                    { value: 2, label: '只长期' },
                    { value: 3, label: '月费 + 长期' },
                  ]"
                />
              </a-form-item>
            </a-col>
            <a-col :span="12">
              <a-form-item label="月费价（元/席/月）">
                <a-input-number v-model:value="bizForm.seatPrice" :min="0" :precision="2" style="width: 100%" />
              </a-form-item>
            </a-col>
            <a-col :span="12">
              <a-form-item label="长期价（元/席）">
                <a-input-number v-model:value="bizForm.seatPermanentPrice" :min="0" :precision="2" style="width: 100%" />
              </a-form-item>
            </a-col>
            <a-col :span="12">
              <a-form-item label="默认购买月数">
                <a-input-number v-model:value="bizForm.defaultDurationMonths" :min="1" style="width: 100%" />
              </a-form-item>
            </a-col>
            <a-col :span="12">
              <a-form-item label="最大坐席数（0=不限）">
                <a-input-number v-model:value="bizForm.maxSeats" :min="0" style="width: 100%" />
              </a-form-item>
            </a-col>
            <a-col :span="12">
              <a-form-item label="默认 Token 价（元/百万 token）">
                <a-input-number v-model:value="bizForm.tokenPrice" :min="0" :precision="2" style="width: 100%" />
              </a-form-item>
            </a-col>
            <a-col :span="12">
              <a-form-item label="每日免费 Token（百万）">
                <a-input-number v-model:value="bizForm.includedTokensDaily" :min="0" :precision="0" style="width: 100%" />
              </a-form-item>
            </a-col>
            <a-col :span="12">
              <a-form-item label="状态">
                <a-switch v-model:checked="bizForm.status" :checked-value="1" :un-checked-value="0" checked-children="启用" un-checked-children="停用" />
              </a-form-item>
            </a-col>
          </a-row>
        </a-form>
      </a-spin>
      <template #footer>
        <a-space>
          <a-button @click="bizOpen = false">取消</a-button>
          <a-button type="primary" :loading="bizSaving" @click="saveBusinessConfig">保存</a-button>
        </a-space>
      </template>
    </a-drawer>
  </hmContainer>
</template>
