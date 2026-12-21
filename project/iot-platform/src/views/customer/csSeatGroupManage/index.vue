<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { App } from 'antdv-next'
import { CopyOutlined } from '@antdv-next/icons'
import dayjs from 'dayjs'
import {
  addSeatGroupMembers,
  createSeatGroup,
  deleteSeatGroup,
  getSeatGroupDetail,
  getSeatGroups,
  removeSeatGroupMember,
  setSeatGroupDefault,
  updateSeatGroup,
} from '@/api/customer/csSeatConfig.js'
import { getSeatList } from '@/api/customer/ent/csSeat.js'

const { message, modal } = App.useApp()

const keyword = ref('')
const list = ref([])
const total = ref(0)
const page = ref(1)
const pageSize = ref(20)
const loading = ref(false)

const tablePagination = computed(() => ({
  current: page.value,
  pageSize: pageSize.value,
  total: total.value,
  showSizeChanger: true,
  pageSizeOptions: ['20', '50', '100', '200'],
  showTotal: (t) => `共 ${t} 条`,
  onChange: (cur, size) => {
    page.value = cur
    pageSize.value = size
    fetchList()
  },
}))

const columns = [
  { title: 'UUID', key: 'uuid', width: 260 },
  { title: '名称', key: 'name', width: 180 },
  { title: '成员数', dataIndex: 'memberCount', key: 'memberCount', width: 90, align: 'right' },
  { title: 'License 数', dataIndex: 'mappedLicenseCount', key: 'mappedLicenseCount', width: 110, align: 'right' },
  { title: 'ProductID 数', dataIndex: 'mappedProductCount', key: 'mappedProductCount', width: 120, align: 'right' },
  { title: 'CompanyID 数', dataIndex: 'mappedCompanyCount', key: 'mappedCompanyCount', width: 130, align: 'right' },
  { title: '创建时间', key: 'createdAt', width: 180 },
  { title: '操作', key: 'action', fixed: 'right', width: 320, align: 'right' },
]

function formatTs(ts) {
  return ts ? dayjs(ts * 1000).format('YYYY-MM-DD HH:mm:ss') : '-'
}

async function fetchList() {
  loading.value = true
  try {
    const res = await getSeatGroups({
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

function handleSearch() {
  page.value = 1
  fetchList()
}

async function copyUuid(record) {
  if (!record.uuid) return
  try {
    await navigator.clipboard.writeText(record.uuid)
    message.success('UUID 已复制')
  } catch {
    message.error('复制失败')
  }
}

// ---------- 新增 / 编辑 ----------
const formOpen = ref(false)
const formMode = ref('create')
const formSaving = ref(false)
const form = reactive({ id: 0, name: '', description: '', isDefault: false, isDefaultLocked: false })

function openCreate() {
  formMode.value = 'create'
  Object.assign(form, { id: 0, name: '', description: '', isDefault: false, isDefaultLocked: false })
  formOpen.value = true
}

function openEdit(record) {
  formMode.value = 'edit'
  Object.assign(form, {
    id: record.id,
    name: record.name,
    description: record.description || '',
    isDefault: !!record.isDefault,
    isDefaultLocked: !!record.isDefault,
  })
  formOpen.value = true
}

async function submitForm() {
  if (!form.name.trim()) return message.warning('请输入客服组名称')
  formSaving.value = true
  try {
    const payload = {
      name: form.name.trim(),
      description: form.description.trim() || undefined,
    }
    const res =
      formMode.value === 'create'
        ? await createSeatGroup({ ...payload, isDefault: form.isDefault })
        : await updateSeatGroup({ id: form.id, ...payload, isDefault: form.isDefault })
    if (res.code !== 0) return
    message.success('已保存')
    formOpen.value = false
    fetchList()
  } finally {
    formSaving.value = false
  }
}

function handleSetDefault(record) {
  if (record.isDefault) return
  modal.confirm({
    title: `设「${record.name}」为默认客服组？`,
    okText: '确定',
    cancelText: '取消',
    onOk: async () => {
      const res = await setSeatGroupDefault(record.id)
      if (res.code !== 0) return
      message.success('已设为默认客服组')
      fetchList()
    },
  })
}

function handleDelete(record) {
  if (record.isDefault) return
  modal.confirm({
    title: `确认删除客服组「${record.name}」？`,
    okText: '删除',
    okButtonProps: { danger: true },
    cancelText: '取消',
    onOk: async () => {
      const res = await deleteSeatGroup(record.id)
      if (res.code !== 0) return
      message.success('已删除')
      fetchList()
    },
  })
}

// ---------- 成员 ----------
const memberOpen = ref(false)
const memberLoading = ref(false)
const memberGroup = ref(null)
const members = ref([])

const memberColumns = [
  { title: '成员姓名', key: 'name', width: 140 },
  { title: '账号', key: 'username', width: 140 },
  { title: '状态', key: 'status', width: 100 },
  { title: '当前负载', dataIndex: 'currentLoad', key: 'currentLoad', width: 90 },
  { title: '操作', key: 'action', width: 110, align: 'right' },
]

function memberStatusColor(status) {
  return { online: 'green', busy: 'gold', offline: 'default' }[status] || 'default'
}

function memberStatusText(status) {
  return { online: '在线', busy: '忙碌', offline: '离线' }[status] || status || '离线'
}

async function fetchMembers() {
  if (!memberGroup.value) return
  memberLoading.value = true
  try {
    const res = await getSeatGroupDetail(memberGroup.value.id)
    if (res.code !== 0) return
    members.value = res.data?.members || []
  } finally {
    memberLoading.value = false
  }
}

function openMembers(record) {
  memberGroup.value = record
  members.value = []
  memberOpen.value = true
  fetchMembers()
}

async function handleRemoveMember(member) {
  const res = await removeSeatGroupMember(memberGroup.value.id, member.seatId)
  if (res.code !== 0) return
  message.success('已移除')
  await fetchMembers()
  fetchList()
}

// ---------- 添加成员 ----------
const addOpen = ref(false)
const addLoading = ref(false)
const addSaving = ref(false)
const candidateSeats = ref([])
const selectedSeatIds = ref([])

const addColumns = [
  { title: '成员姓名', key: 'name', width: 140 },
  { title: '账号', key: 'username', width: 140 },
  { title: '状态', key: 'status', width: 100 },
  { title: '当前负载', dataIndex: 'currentLoad', key: 'currentLoad', width: 100 },
]

const rowSelection = computed(() => ({
  selectedRowKeys: selectedSeatIds.value,
  onChange: (keys) => {
    selectedSeatIds.value = keys
  },
}))

async function openAddMember() {
  selectedSeatIds.value = []
  addOpen.value = true
  addLoading.value = true
  try {
    const res = await getSeatList({ page: 1, pageSize: 200 })
    if (res.code !== 0) return
    const existing = new Set(members.value.map((m) => m.seatId))
    candidateSeats.value = (res.data?.list || []).filter((s) => !existing.has(s.seatId))
  } finally {
    addLoading.value = false
  }
}

async function submitAddMember() {
  if (!selectedSeatIds.value.length) return message.warning('请选择要添加的坐席')
  addSaving.value = true
  try {
    const res = await addSeatGroupMembers(memberGroup.value.id, selectedSeatIds.value)
    if (res.code !== 0) return
    message.success(`已添加 ${selectedSeatIds.value.length} 名成员`)
    addOpen.value = false
    await fetchMembers()
    fetchList()
  } finally {
    addSaving.value = false
  }
}

onMounted(fetchList)
</script>

<template>
  <hmContainer>
    <div class="page-container">
      <!-- 页头 -->
      <div class="page-header" style="justify-content: flex-end">
        <a-button type="primary" class="btn-primary" @click="openCreate">新增客服组</a-button>
      </div>

      <!-- 筛选区 -->
      <div class="filter-bar">
        <a-input
          v-model:value="keyword"
          placeholder="客服组名称"
          allow-clear
          style="width: 240px"
          @press-enter="handleSearch"
        />
        <a-button type="primary" :loading="loading" @click="handleSearch">查询</a-button>
      </div>

      <!-- 列表 -->
      <div class="table-container">
        <a-table
          :data-source="list"
          :columns="columns"
          :loading="loading"
          row-key="id"
          bordered
          size="middle"
          :scroll="{ x: 1500 }"
          :pagination="tablePagination"
        >
          <template #bodyCell="{ column, record }">
            <template v-if="column.key === 'uuid'">
              <div class="uuid-cell">
                <code class="uuid-code">{{ record.uuid || '-' }}</code>
                <a-button
                  v-if="record.uuid"
                  type="text"
                  size="small"
                  class="copy-btn"
                  title="复制 UUID"
                  @click="copyUuid(record)"
                >
                  <template #icon><CopyOutlined /></template>
                </a-button>
              </div>
            </template>
            <template v-else-if="column.key === 'name'">
              <span>{{ record.name }}</span>
              <a-tag v-if="record.isDefault" color="warning" class="default-tag">默认</a-tag>
            </template>
            <template v-else-if="column.key === 'createdAt'">{{ formatTs(record.createdAt) }}</template>
            <template v-else-if="column.key === 'action'">
              <div class="row-actions">
                <a-button size="small" @click="openMembers(record)">成员</a-button>
                <a-button size="small" type="primary" ghost @click="openEdit(record)">编辑</a-button>
                <a-button
                  v-if="!record.isDefault"
                  size="small"
                  class="btn-warning"
                  @click="handleSetDefault(record)"
                >
                  设为默认
                </a-button>
                <a-tooltip v-if="record.isDefault" title="默认客服组不可删除">
                  <span>
                    <a-button size="small" danger ghost disabled>删除</a-button>
                  </span>
                </a-tooltip>
                <a-button v-else size="small" danger ghost @click="handleDelete(record)">删除</a-button>
              </div>
            </template>
          </template>
          <template #emptyText>
            <a-empty v-if="!loading" description="暂无客服组" />
          </template>
        </a-table>
      </div>

      <!-- 新增 / 编辑 -->
      <a-modal
        v-model:open="formOpen"
        :title="formMode === 'create' ? '新增客服组' : '编辑客服组'"
        :width="520"
        :mask="{ closable: false }"
      >
        <a-form :label-col="{ style: { width: '88px' } }" label-align="left">
          <a-form-item label="名称">
            <a-input v-model:value="form.name" placeholder="请输入客服组名称" :maxlength="200" show-count />
          </a-form-item>
          <a-form-item label="描述">
            <a-textarea
              v-model:value="form.description"
              placeholder="客服组描述（可选）"
              :rows="3"
              :maxlength="500"
              show-count
            />
          </a-form-item>
          <a-form-item label="设为默认">
            <a-switch v-model:checked="form.isDefault" :disabled="form.isDefaultLocked" />
            <div v-if="form.isDefaultLocked" class="switch-hint">已是默认客服组</div>
          </a-form-item>
        </a-form>
        <template #footer>
          <a-space>
            <a-button @click="formOpen = false">取消</a-button>
            <a-button type="primary" :loading="formSaving" @click="submitForm">
              {{ formMode === 'create' ? '新增' : '保存' }}
            </a-button>
          </a-space>
        </template>
      </a-modal>

      <!-- 成员抽屉 -->
      <a-drawer
        v-model:open="memberOpen"
        placement="right"
        :size="640"
        :title="`成员管理 - ${memberGroup?.name || ''}`"
        :mask-closable="false"
      >
        <div class="drawer-body">
          <div class="drawer-header">
            <div class="member-count">成员总数：<strong>{{ members.length }}</strong></div>
            <a-button type="primary" @click="openAddMember">添加成员</a-button>
          </div>
          <a-table
            :data-source="members"
            :columns="memberColumns"
            :loading="memberLoading"
            row-key="seatId"
            bordered
            size="middle"
            :pagination="false"
            class="drawer-table"
          >
            <template #bodyCell="{ column, record }">
              <template v-if="column.key === 'name'">{{ record.name || record.displayName || '-' }}</template>
              <template v-else-if="column.key === 'username'">
                {{ record.username || `用户 ${record.userId}` }}
              </template>
              <template v-else-if="column.key === 'status'">
                <a-tag :color="memberStatusColor(record.status)">{{ memberStatusText(record.status) }}</a-tag>
              </template>
              <template v-else-if="column.key === 'currentLoad'">{{ record.currentLoad ?? '-' }}</template>
              <template v-else-if="column.key === 'action'">
                <div class="row-actions">
                  <a-popconfirm
                    title="确认移除该成员？"
                    ok-text="移除"
                    cancel-text="取消"
                    @confirm="handleRemoveMember(record)"
                  >
                    <a-button size="small" danger ghost>移除</a-button>
                  </a-popconfirm>
                </div>
              </template>
            </template>
            <template #emptyText>
              <a-empty v-if="!memberLoading" description="暂无成员" />
            </template>
          </a-table>
        </div>
      </a-drawer>

      <!-- 添加成员 -->
      <a-modal v-model:open="addOpen" title="添加成员" :width="640" :mask="{ closable: false }">
        <p class="add-desc">仅可选择本企业坐席，已在组内的坐席不会重复展示。</p>
        <a-table
          :data-source="candidateSeats"
          :columns="addColumns"
          :loading="addLoading"
          row-key="seatId"
          bordered
          size="middle"
          :pagination="false"
          :row-selection="rowSelection"
          :scroll="{ y: 420 }"
        >
          <template #bodyCell="{ column, record }">
            <template v-if="column.key === 'name'">{{ record.name || record.displayName || '-' }}</template>
            <template v-else-if="column.key === 'username'">{{ record.username || `用户 ${record.userId}` }}</template>
            <template v-else-if="column.key === 'status'">
              <a-tag :color="memberStatusColor(record.status)">{{ memberStatusText(record.status) }}</a-tag>
            </template>
            <template v-else-if="column.key === 'currentLoad'">{{ record.currentLoad ?? '-' }}</template>
          </template>
          <template #emptyText>
            <a-empty v-if="!addLoading" description="暂无可添加坐席" />
          </template>
        </a-table>
        <template #footer>
          <a-space>
            <a-button @click="addOpen = false">取消</a-button>
            <a-button
              type="primary"
              :loading="addSaving"
              :disabled="!selectedSeatIds.length"
              @click="submitAddMember"
            >
              添加（{{ selectedSeatIds.length }}）
            </a-button>
          </a-space>
        </template>
      </a-modal>
    </div>
  </hmContainer>
</template>

<style scoped>
.page-container {
  background: #fff;
  padding: 24px;
  border-radius: 12px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04);
}
.page-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 20px;
  gap: 16px;
}
.btn-primary {
  height: 36px;
  padding: 0 18px;
  border-radius: 8px;
  font-size: 13px;
  font-weight: 600;
}

.filter-bar {
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
  align-items: center;
}

.table-container {
  margin-top: 16px;
}
.table-container :deep(.ant-table-thead > tr > th) {
  background: #fafafa;
  color: #606266;
  font-size: 13px;
  font-weight: 600;
  border-bottom: 1px solid #ebeef5;
  white-space: nowrap;
}
.table-container :deep(.ant-table-tbody > tr:nth-child(even) > td) {
  background: #fafafa;
}
.table-container :deep(.ant-table-tbody > tr:hover > td) {
  background: #f0f7ff !important;
}
.table-container :deep(.ant-table-pagination) {
  margin: 16px 0 0;
}

.uuid-cell {
  display: flex;
  align-items: center;
  gap: 6px;
}
.uuid-code {
  background: #f5f5f7;
  padding: 2px 6px;
  border-radius: 4px;
  font-size: 12px;
  font-family: Menlo, Consolas, monospace;
  word-break: break-all;
}
.copy-btn {
  padding: 0 4px;
  color: rgba(0, 0, 0, 0.45);
}
.default-tag {
  margin-left: 6px;
}

.row-actions {
  display: flex;
  justify-content: flex-end;
  gap: 6px;
  flex-wrap: wrap;
}
.row-actions :deep(.btn-warning) {
  color: #faad14;
  border-color: #e1c29b;
  background: #fff;
}
.row-actions :deep(.btn-warning:hover) {
  color: #a4712f;
  border-color: #cfa36a;
  background: #fdf8ef;
}

.switch-hint {
  color: #909399;
  font-size: 12px;
  margin-top: 4px;
}

.drawer-body {
  padding: 0 4px;
  min-height: 200px;
}
.drawer-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.member-count {
  font-size: 14px;
  color: #444;
}
.member-count strong {
  color: rgba(0, 0, 0, 0.88);
  font-size: 16px;
  margin: 0 4px;
}
.drawer-table {
  margin-top: 12px;
}
.drawer-table :deep(.ant-table-thead > tr > th) {
  background: #fafafa;
  color: #606266;
  font-size: 13px;
  font-weight: 600;
}
.drawer-table :deep(.ant-table-tbody > tr:nth-child(even) > td) {
  background: #fafafa;
}

.add-desc {
  margin: 0 0 12px;
  color: #666;
  font-size: 13px;
}
</style>
