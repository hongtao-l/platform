<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { App } from 'antdv-next'
import {
  ApartmentOutlined,
  CalendarOutlined,
  CheckOutlined,
  CloseOutlined,
  DeleteOutlined,
  EditOutlined,
  GlobalOutlined,
  KeyOutlined,
  PlusOutlined,
  PoweroffOutlined,
  SearchOutlined,
} from '@antdv-next/icons'
import dayjs from 'dayjs'
import {
  createStaff,
  deleteStaff,
  getSeatGroups,
  getStaffList,
  getStaffSchedule,
  resetStaffPassword,
  saveStaffSchedule,
  updateStaff,
} from '@/api/customer/csSeatConfig.js'
import { getSeatAvailableRegions, getSeatRouting, updateSeatRouting } from '@/api/customer/ent/csSeat.js'
import { WORKSPACE_NODES, buildWorkspaceLoginUrl } from './workspaceNodes.js'

const { message, modal } = App.useApp()

const keyword = ref('')
const statusFilter = ref('all')
const list = ref([])
const total = ref(0)
const page = ref(1)
const pageSize = ref(20)
const loading = ref(false)

const seatGroups = ref([])

const filteredList = computed(() => {
  if (statusFilter.value === 'normal') return list.value.filter((s) => !s.isDisabled)
  if (statusFilter.value === 'disabled') return list.value.filter((s) => s.isDisabled)
  return list.value
})

const onlineCount = computed(() => list.value.filter((s) => s.status === 'online').length)

const onlinePercent = computed(() => {
  if (!list.value.length) return 0
  return (onlineCount.value / list.value.length) * 100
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
  { title: '状态', key: 'status', width: 110 },
  { title: '账号', key: 'username', width: 140 },
  { title: '姓名', key: 'name', width: 130 },
  { title: '邮箱', key: 'email', width: 180 },
  { title: '主节点', key: 'primaryNode', width: 120 },
  { title: '创建时间', key: 'createdAt', width: 130 },
  { title: '账号状态', key: 'accountStatus', width: 100 },
  { title: '操作', key: 'action', fixed: 'right', width: 320, align: 'right' },
]

const weekOptions = [
  { value: 1, label: '周一' },
  { value: 2, label: '周二' },
  { value: 3, label: '周三' },
  { value: 4, label: '周四' },
  { value: 5, label: '周五' },
  { value: 6, label: '周六' },
  { value: 7, label: '周日' },
]

function statusText(status) {
  return { online: '在线', busy: '忙碌', offline: '离线' }[status] || status || '离线'
}

function formatTs(ts) {
  return ts ? dayjs(ts * 1000).format('YYYY-MM-DD HH:mm:ss') : '-'
}

async function fetchList() {
  loading.value = true
  try {
    const res = await getStaffList({
      keyword: keyword.value || undefined,
      page: page.value,
      pageSize: pageSize.value,
    })
    if (res.code !== 0) return
    list.value = res.data?.list || []
    total.value = Number(res.data?.total || 0)
  } finally {
    loading.value = false
  }
}

async function fetchSeatGroups() {
  const res = await getSeatGroups({ page: 1, pageSize: 200 })
  if (res.code === 0) seatGroups.value = res.data?.list || []
}

function handleSearch() {
  page.value = 1
  fetchList()
}

// ---------- 停用 / 启用 / 删除 ----------
function handleToggleDisable(record) {
  const action = record.isDisabled ? '启用' : '停用'
  modal.confirm({
    title: `确认${action}「${record.name || record.username}」？`,
    okText: '确定',
    cancelText: '取消',
    onOk: async () => {
      const res = await updateStaff({ userId: record.userId, isDisabled: !record.isDisabled })
      if (res.code !== 0) return
      message.success(`已${action}`)
      fetchList()
    },
  })
}

function handleDelete(record) {
  modal.confirm({
    title: `确认删除客服「${record.username}」？`,
    content: '删除后该账号将无法登录，且不可恢复。',
    okText: '删除',
    okButtonProps: { danger: true },
    cancelText: '取消',
    onOk: async () => {
      const res = await deleteStaff(record.userId)
      if (res.code !== 0) return
      message.success('已删除')
      fetchList()
    },
  })
}

// ---------- 新增 / 编辑 ----------
const formOpen = ref(false)
const formMode = ref('create')
const formSaving = ref(false)
const form = reactive({ userId: 0, username: '', password: '', name: '', email: '', seatGroupIds: [] })

function openCreate() {
  formMode.value = 'create'
  Object.assign(form, { userId: 0, username: '', password: '', name: '', email: '', seatGroupIds: [] })
  formOpen.value = true
}

function openEdit(record) {
  formMode.value = 'edit'
  Object.assign(form, {
    userId: record.userId,
    username: record.username,
    password: '',
    name: record.name || '',
    email: record.email || '',
    seatGroupIds: (record.seatGroups || []).map((g) => g.id),
  })
  formOpen.value = true
}

async function submitForm() {
  if (formMode.value === 'create') {
    if (!form.username.trim()) return message.warning('请输入账号')
    if ((form.password || '').length < 6) return message.warning('密码至少 6 位')
  }
  formSaving.value = true
  try {
    const res =
      formMode.value === 'create'
        ? await createStaff({
            username: form.username.trim(),
            password: form.password,
            nickname: form.name.trim() || undefined,
            email: form.email.trim() || undefined,
            seatGroupIds: form.seatGroupIds,
          })
        : await updateStaff({
            userId: form.userId,
            nickname: form.name.trim() || undefined,
            email: form.email.trim() || undefined,
          })
    if (res.code !== 0) return
    message.success('已保存')
    formOpen.value = false
    fetchList()
  } finally {
    formSaving.value = false
  }
}

// ---------- 重置密码 ----------
const resetOpen = ref(false)
const resetSaving = ref(false)
const resetForm = reactive({ userId: 0, username: '', newPassword: '' })

function openReset(record) {
  Object.assign(resetForm, { userId: record.userId, username: record.username, newPassword: '' })
  resetOpen.value = true
}

async function submitReset() {
  if (resetForm.newPassword.length < 6) return message.warning('密码至少 6 位')
  resetSaving.value = true
  try {
    const res = await resetStaffPassword(resetForm.userId, resetForm.newPassword)
    if (res.code !== 0) return
    message.success('密码已重置')
    resetOpen.value = false
  } finally {
    resetSaving.value = false
  }
}

// ---------- 排班 ----------
const scheduleOpen = ref(false)
const scheduleSaving = ref(false)
const scheduleUser = ref(null)
const scheduleForm = reactive({ workDays: [1, 2, 3, 4, 5], startTime: '09:00', endTime: '18:00' })

async function openSchedule(record) {
  scheduleUser.value = record
  const res = await getStaffSchedule(record.userId)
  if (res.code === 0) {
    const d = res.data || {}
    scheduleForm.workDays = d.workDays?.length ? d.workDays : [1, 2, 3, 4, 5]
    scheduleForm.startTime = d.startTime || '09:00'
    scheduleForm.endTime = d.endTime || '18:00'
  }
  scheduleOpen.value = true
}

async function submitSchedule() {
  scheduleSaving.value = true
  try {
    const res = await saveStaffSchedule({ userId: scheduleUser.value.userId, ...scheduleForm })
    if (res.code !== 0) return
    message.success('排班已保存')
    scheduleOpen.value = false
    fetchList()
  } finally {
    scheduleSaving.value = false
  }
}

// ---------- 路由配置 ----------
const routingOpen = ref(false)
const routingLoading = ref(false)
const routingSaving = ref(false)
const routingUser = ref(null)
const routingRegions = ref([])
const routingForm = reactive({ primaryNode: '', responsibleNodes: [] })

const responsibleOptions = computed(() =>
  routingRegions.value.filter((r) => r.regionCode !== routingForm.primaryNode)
)

async function openRouting(record) {
  if (!record.seatId) {
    message.warning('该员工未绑定坐席，暂无路由配置')
    return
  }
  routingUser.value = record
  routingForm.primaryNode = ''
  routingForm.responsibleNodes = []
  routingRegions.value = []
  routingOpen.value = true
  routingLoading.value = true
  try {
    const [routingRes, regionsRes] = await Promise.all([
      getSeatRouting(record.seatId),
      getSeatAvailableRegions(record.seatId),
    ])
    if (routingRes.code === 0) {
      const d = routingRes.data || {}
      routingForm.primaryNode = d.primaryNode || ''
      routingForm.responsibleNodes = d.responsibleNodes || []
      routingRegions.value = d.allRegions || []
    }
    if (regionsRes.code === 0 && !routingRegions.value.length) {
      routingRegions.value = regionsRes.data?.list || []
    }
  } finally {
    routingLoading.value = false
  }
}

async function submitRouting() {
  if (!routingForm.primaryNode) return message.warning('请选择主节点')
  routingSaving.value = true
  try {
    const res = await updateSeatRouting(routingUser.value.seatId, {
      primaryNode: routingForm.primaryNode,
      responsibleNodes: routingForm.responsibleNodes,
    })
    if (res.code !== 0) return
    message.success('路由配置已保存')
    routingOpen.value = false
    fetchList()
  } finally {
    routingSaving.value = false
  }
}

// ---------- 客服工作台节点 ----------
const workspaceOpen = ref(false)

function openWorkspace() {
  workspaceOpen.value = true
}

function openWorkspaceNode(node) {
  const url = buildWorkspaceLoginUrl(node.regionCode)
  if (!url) return
  window.open(url, '_blank', 'noopener,noreferrer')
  workspaceOpen.value = false
}

onMounted(() => {
  fetchList()
  fetchSeatGroups()
})
</script>

<template>
  <hmContainer>
    <div class="staff-page">
      <!-- 页头 -->
      <div class="page-header" style="justify-content: flex-end">
        <div class="header-meta">
          <a-badge status="processing" :text="'已用坐席 ' + total" />
        </div>
        <div class="header-actions">
          <a-button class="btn-secondary" @click="openWorkspace">
            <template #icon><GlobalOutlined /></template>
            客服工作台
          </a-button>
          <a-button type="primary" class="btn-secondary" @click="openCreate">
            <template #icon><PlusOutlined /></template>
            新增客服
          </a-button>
        </div>
      </div>

      <!-- 筛选区 -->
      <div class="filter-bar">
        <div class="filter-search">
          <SearchOutlined class="search-icon" title="查询" @click="handleSearch" />
          <a-input
            v-model:value="keyword"
            placeholder="账号 / 姓名 / 邮箱"
            allow-clear
            variant="borderless"
            class="search-input"
            @press-enter="handleSearch"
            @clear="handleSearch"
          />
          <div class="filter-divider"></div>
          <a-radio-group
            v-model:value="statusFilter"
            option-type="button"
            :options="[
              { label: '全部', value: 'all' },
              { label: '正常', value: 'normal' },
              { label: '已停用', value: 'disabled' },
            ]"
          />
        </div>
        <div class="filter-session">
          <span class="session-label">在线坐席</span>
          <div class="session-bar">
            <div class="session-fill" :style="{ width: onlinePercent + '%' }"></div>
          </div>
          <span class="session-count">{{ onlineCount }}/{{ list.length }}</span>
        </div>
      </div>

      <!-- 列表 -->
      <div class="table-container">
        <a-table
          :data-source="filteredList"
          :columns="columns"
          :loading="loading"
          row-key="userId"
          size="middle"
          :scroll="{ x: 1300 }"
          :pagination="tablePagination"
        >
          <template #bodyCell="{ column, record }">
            <template v-if="column.key === 'status'">
              <a-badge
                :status="record.status === 'online' ? 'success' : record.status === 'busy' ? 'warning' : 'default'"
                :text="statusText(record.status)"
              />
            </template>
            <template v-else-if="column.key === 'username'">
              <span class="td-bold">{{ record.username || '-' }}</span>
            </template>
            <template v-else-if="column.key === 'name'">{{ record.name || '-' }}</template>
            <template v-else-if="column.key === 'email'">{{ record.email || '-' }}</template>
            <template v-else-if="column.key === 'primaryNode'">
              <span :class="record.primaryNode || record.primaryNodeName ? 'td-bold' : 'td-muted'">
                {{ record.primaryNodeName || record.primaryNode || '-' }}
              </span>
            </template>
            <template v-else-if="column.key === 'createdAt'">
              <span class="td-muted">{{ formatTs(record.createdAt) }}</span>
            </template>
            <template v-else-if="column.key === 'accountStatus'">
              <a-tag :color="record.isDisabled ? 'default' : 'green'">
                {{ record.isDisabled ? '停用' : '正常' }}
              </a-tag>
            </template>
            <template v-else-if="column.key === 'action'">
              <a-space :size="8" wrap>
                <a-button type="link" size="small" class="p-0" @click="openEdit(record)">
                  <template #icon><EditOutlined /></template>编辑
                </a-button>
                <a-button type="link" size="small" class="p-0" @click="openRouting(record)">
                  <template #icon><ApartmentOutlined /></template>路由
                </a-button>
                <a-button type="link" size="small" class="p-0" @click="openSchedule(record)">
                  <template #icon><CalendarOutlined /></template>排班
                </a-button>
                <a-button type="link" size="small" class="p-0" @click="openReset(record)">
                  <template #icon><KeyOutlined /></template>密码
                </a-button>
                <a-button
                  type="link"
                  size="small"
                  class="p-0"
                  :danger="!record.isDisabled"
                  @click="handleToggleDisable(record)"
                >
                  <template #icon><PoweroffOutlined /></template>{{ record.isDisabled ? '启用' : '停用' }}
                </a-button>
                <a-button type="link" size="small" class="p-0" danger @click="handleDelete(record)">
                  <template #icon><DeleteOutlined /></template>删除
                </a-button>
              </a-space>
            </template>
          </template>
          <template #emptyText>
            <a-empty v-if="!loading" description="暂无客服人员" />
          </template>
        </a-table>
      </div>

      <!-- 统计卡片 -->
      <div class="stats-grid">
        <a-card :styles="{ body: { padding: '20px 24px' } }">
          <a-statistic title="客服总数" :value="total" />
        </a-card>
        <a-card :styles="{ body: { padding: '20px 24px' } }">
          <a-statistic title="在线坐席" :value="onlineCount" />
        </a-card>
        <a-card :styles="{ body: { padding: '20px 24px' } }">
          <a-statistic title="系统状态" value="正常" />
        </a-card>
      </div>

      <!-- 新增 / 编辑 -->
      <a-modal
        v-model:open="formOpen"
        :title="formMode === 'create' ? '新增客服' : '编辑客服'"
        :width="440"
        :mask="{ closable: false }"
      >
        <a-form :label-col="{ flex: '88px' }" label-align="left">
          <template v-if="formMode === 'create'">
            <a-form-item label="账号">
              <a-input v-model:value="form.username" placeholder="请输入账号" :maxlength="100" />
            </a-form-item>
            <a-form-item label="姓名">
              <a-input v-model:value="form.name" placeholder="选填" :maxlength="100" />
            </a-form-item>
            <a-form-item label="密码">
              <a-input-password v-model:value="form.password" placeholder="至少 6 位" />
            </a-form-item>
            <a-form-item label="邮箱">
              <a-input v-model:value="form.email" placeholder="选填" :maxlength="255" />
            </a-form-item>
            <a-form-item label="客服组">
              <a-select
                v-model:value="form.seatGroupIds"
                mode="multiple"
                :options="seatGroups.map((g) => ({ value: g.id, label: g.name }))"
                placeholder="请选择客服组"
              />
            </a-form-item>
          </template>
          <template v-else>
            <a-form-item label="姓名">
              <a-input v-model:value="form.name" placeholder="请输入姓名" :maxlength="100" />
            </a-form-item>
            <a-form-item label="邮箱">
              <a-input v-model:value="form.email" placeholder="请输入邮箱" :maxlength="255" />
            </a-form-item>
          </template>
        </a-form>
        <template #footer>
          <a-space>
            <a-button @click="formOpen = false">
              <template #icon><CloseOutlined /></template>取消
            </a-button>
            <a-button type="primary" :loading="formSaving" @click="submitForm">
              <template #icon><CheckOutlined /></template>
              {{ formMode === 'create' ? '新增' : '保存' }}
            </a-button>
          </a-space>
        </template>
      </a-modal>

      <!-- 重置密码 -->
      <a-modal
        v-model:open="resetOpen"
        :title="`重置密码 - ${resetForm.username}`"
        :width="400"
        :mask="{ closable: false }"
      >
        <a-form :label-col="{ flex: '88px' }" label-align="left">
          <a-form-item label="新密码">
            <a-input-password v-model:value="resetForm.newPassword" placeholder="至少 6 位" />
          </a-form-item>
        </a-form>
        <template #footer>
          <a-space>
            <a-button @click="resetOpen = false">
              <template #icon><CloseOutlined /></template>取消
            </a-button>
            <a-button type="primary" :loading="resetSaving" @click="submitReset">
              <template #icon><CheckOutlined /></template>确定
            </a-button>
          </a-space>
        </template>
      </a-modal>

      <!-- 排班 -->
      <a-modal
        v-model:open="scheduleOpen"
        :title="`排班 - ${scheduleUser?.name || scheduleUser?.username || ''}`"
        :width="480"
        :mask="{ closable: false }"
      >
        <a-form :label-col="{ flex: '88px' }" label-align="left">
          <a-form-item label="工作日">
            <a-checkbox-group v-model:value="scheduleForm.workDays" :options="weekOptions" />
          </a-form-item>
          <a-form-item label="开始时间">
            <a-time-picker
              v-model:value="scheduleForm.startTime"
              format="HH:mm"
              value-format="HH:mm"
              placeholder="开始时间"
              style="width: 100%"
            />
          </a-form-item>
          <a-form-item label="结束时间">
            <a-time-picker
              v-model:value="scheduleForm.endTime"
              format="HH:mm"
              value-format="HH:mm"
              placeholder="结束时间"
              style="width: 100%"
            />
          </a-form-item>
        </a-form>
        <template #footer>
          <a-space>
            <a-button @click="scheduleOpen = false">
              <template #icon><CloseOutlined /></template>取消
            </a-button>
            <a-button type="primary" :loading="scheduleSaving" @click="submitSchedule">
              <template #icon><CheckOutlined /></template>保存
            </a-button>
          </a-space>
        </template>
      </a-modal>

      <!-- 路由配置 -->
      <a-modal
        v-model:open="routingOpen"
        :title="`路由配置 - ${routingUser?.name || routingUser?.username || ''}`"
        :width="480"
        :mask="{ closable: false }"
      >
        <a-spin :spinning="routingLoading">
          <a-form :label-col="{ flex: '88px' }" label-align="left">
            <a-form-item label="主节点">
              <a-select
                v-model:value="routingForm.primaryNode"
                :options="routingRegions.map((r) => ({ value: r.regionCode, label: r.displayName || r.regionCode }))"
                placeholder="请选择主节点"
                allow-clear
              />
            </a-form-item>
            <a-form-item label="负责节点">
              <a-select
                v-model:value="routingForm.responsibleNodes"
                mode="multiple"
                :options="responsibleOptions.map((r) => ({ value: r.regionCode, label: r.displayName || r.regionCode }))"
                placeholder="请选择负责节点"
              />
            </a-form-item>
          </a-form>
        </a-spin>
        <template #footer>
          <a-space>
            <a-button @click="routingOpen = false">
              <template #icon><CloseOutlined /></template>取消
            </a-button>
            <a-button type="primary" :loading="routingSaving" @click="submitRouting">
              <template #icon><CheckOutlined /></template>保存
            </a-button>
          </a-space>
        </template>
      </a-modal>

      <!-- 客服工作台节点 -->
      <a-modal
        v-model:open="workspaceOpen"
        title="选择工作台节点"
        :width="420"
        :mask="{ closable: false }"
      >
        <div class="workspace-node-grid">
          <button
            v-for="node in WORKSPACE_NODES"
            :key="node.regionCode"
            type="button"
            class="workspace-node-card"
            @click="openWorkspaceNode(node)"
          >
            <div class="workspace-node-icon">
              <GlobalOutlined />
            </div>
            <div class="workspace-node-info">
              <span class="workspace-node-name">{{ node.name }}</span>
              <span class="workspace-node-code">{{ node.regionCode }}</span>
            </div>
          </button>
        </div>
      </a-modal>
    </div>
  </hmContainer>
</template>

<style scoped>
.staff-page {
  max-width: 100%;
  font-family: 'Inter', sans-serif;
}

/* 页头 */
.page-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  margin-bottom: 24px;
  gap: 16px;
}
.header-meta {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: 6px;
  font-size: 13px;
  color: rgba(0, 0, 0, 0.45);
  font-weight: 500;
}
.header-actions {
  display: flex;
  gap: 10px;
}

/* 筛选区 */
.filter-bar {
  display: grid;
  grid-template-columns: 1fr 280px;
  gap: 12px;
  margin-bottom: 16px;
}
.filter-search {
  display: flex;
  align-items: center;
  background: #f5f5f5;
  border-radius: 12px;
  padding: 4px 4px 4px 12px;
  min-height: 44px;
}
.search-icon {
  flex-shrink: 0;
  color: rgba(0, 0, 0, 0.45);
  cursor: pointer;
}
.filter-search :deep(.search-input) {
  flex: 1;
  background: transparent;
  font-size: 13px;
  color: rgba(0, 0, 0, 0.88);
}
.filter-search :deep(.search-input input) {
  background: transparent;
  padding: 8px 10px;
  font-family: inherit;
}
.filter-search :deep(.search-input input::placeholder) {
  color: rgba(68, 71, 76, 0.5);
}
.filter-divider {
  width: 1px;
  height: 20px;
  background: rgba(0, 0, 0, 0.25);
  opacity: 0.3;
  margin: 0 4px;
}
.filter-session {
  display: flex;
  align-items: center;
  gap: 12px;
  background: #f5f5f5;
  border-radius: 12px;
  padding: 0 16px;
  min-height: 44px;
}
.session-label {
  font-size: 10px;
  font-weight: 800;
  color: rgba(68, 71, 76, 0.7);
  text-transform: uppercase;
  letter-spacing: 0.1em;
  white-space: nowrap;
}
.session-bar {
  flex: 1;
  height: 6px;
  background: rgba(196, 198, 205, 0.2);
  border-radius: 3px;
  overflow: hidden;
}
.session-fill {
  height: 100%;
  background: #1677ff;
  border-radius: 3px;
  transition: width 0.3s;
}
.session-count {
  font-size: 12px;
  font-weight: 800;
  color: rgba(0, 0, 0, 0.88);
  white-space: nowrap;
}

/* 表格 */
.table-container {
  background: #fff;
  border-radius: 14px;
  overflow: hidden;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04);
  border: 1px solid rgba(196, 198, 205, 0.1);
}
.table-container :deep(.ant-table) {
  background: transparent;
}
.table-container :deep(.ant-table-thead > tr > th) {
  padding: 14px 20px;
  background: rgba(245, 243, 244, 0.5);
  font-size: 10px;
  font-weight: 800;
  color: rgba(0, 0, 0, 0.65);
  text-transform: uppercase;
  letter-spacing: 0.1em;
  border-bottom: 1px solid rgba(196, 198, 205, 0.1);
}
.table-container :deep(.ant-table-thead > tr > th::before) {
  display: none;
}
.table-container :deep(.ant-table-tbody > tr > td) {
  padding: 14px 20px;
  font-size: 13px;
  color: rgba(0, 0, 0, 0.65);
  border-bottom: 1px solid rgba(196, 198, 205, 0.12);
}
.table-container :deep(.ant-table-tbody > tr:hover > td) {
  background: rgba(245, 243, 244, 0.3);
}
.table-container :deep(.ant-table-pagination) {
  margin: 14px 8px;
}
.td-bold {
  font-weight: 700;
  color: rgba(0, 0, 0, 0.88);
}
.td-muted {
  color: rgba(68, 71, 76, 0.6);
}

/* 统计卡片 */
.stats-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 16px;
  margin-top: 32px;
}

/* 工作台节点弹窗 */
.workspace-node-grid {
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.workspace-node-card {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
  padding: 12px 16px;
  border: 1.5px solid #e2e8f0;
  border-radius: 10px;
  background: #fff;
  cursor: pointer;
  transition: all 0.2s;
  text-align: left;
}
.workspace-node-card:hover {
  border-color: #cbd5e1;
  background: #f8fafc;
}
.workspace-node-icon {
  width: 36px;
  height: 36px;
  border-radius: 8px;
  background: #f1f5f9;
  color: #64748b;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  font-size: 18px;
}
.workspace-node-card:hover .workspace-node-icon {
  background: #1a2b3c;
  color: #fff;
}
.workspace-node-info {
  flex: 1;
  display: flex;
  flex-direction: column;
}
.workspace-node-name {
  font-size: 14px;
  font-weight: 600;
  color: #1a2b3c;
}
.workspace-node-code {
  font-size: 11px;
  color: #94a3b8;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  margin-top: 2px;
}

@media (max-width: 767px) {
  .filter-bar {
    grid-template-columns: 1fr;
  }
  .stats-grid {
    grid-template-columns: 1fr;
    gap: 12px;
  }
  .page-header {
    flex-direction: column;
    align-items: flex-start;
  }
}
</style>
