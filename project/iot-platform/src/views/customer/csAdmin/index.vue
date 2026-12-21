<script setup>
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { App } from 'antdv-next'
import { CopyOutlined, DeleteOutlined, EditOutlined, PlusOutlined, ReloadOutlined } from '@antdv-next/icons'
import dayjs from 'dayjs'
import {
  addPlatformSeatGroupMembers,
  createPlatformSeatGroup,
  deletePlatformSeatGroup,
  getAllLicenses,
  getCsEnterpriseOptions,
  getPlatformSeatGroupDetail,
  getPlatformSeatGroups,
  removePlatformSeatGroupMember,
  updatePlatformSeatGroup,
} from '@/api/customer/admin/csAdmin.js'
import { getCsAdminSeatList } from '@/api/customer/admin/csSeat.js'

const { message, modal } = App.useApp()
const props = defineProps({ onlyTab: { type: String, default: '' } })
const route = useRoute()
const activeTab = ref(props.onlyTab || route.meta?.tab || (typeof route.query.tab === 'string' && route.query.tab ? route.query.tab : 'groups'))
watch(
  () => [route.meta?.tab, route.query.tab],
  ([metaTab, queryTab]) => {
    const tab = metaTab || (typeof queryTab === 'string' ? queryTab : '')
    if (tab) activeTab.value = tab
  }
)
watch(
  () => props.onlyTab,
  (tab) => {
    if (tab) activeTab.value = tab
  }
)

// ---------- 平台客服组 ----------
const groups = ref([])
const groupTotal = ref(0)
const groupLoading = ref(false)
const groupPage = ref(1)
const groupPageSize = ref(20)
const groupKeyword = ref('')
const groupCompanyId = ref(undefined)
const companyOptions = ref([])
const companyLoading = ref(false)

const groupColumns = [
  { title: 'UUID', key: 'uuid', width: 300 },
  { title: '名称', dataIndex: 'name', key: 'name', width: 160 },
  { title: '所属企业', key: 'company', width: 200 },
  { title: '描述', key: 'description', width: 200, ellipsis: true },
  { title: '成员数', dataIndex: 'memberCount', key: 'memberCount', width: 90, align: 'right' },
  { title: 'License 数', dataIndex: 'licenseCount', key: 'licenseCount', width: 110, align: 'right' },
  { title: 'DevModel 数', dataIndex: 'devModelCount', key: 'devModelCount', width: 120, align: 'right' },
  { title: '默认', key: 'isDefault', width: 80, align: 'center' },
  { title: '创建时间', key: 'createdAt', width: 180 },
  { title: '操作', key: 'action', width: 220, align: 'center' },
]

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

async function copyUuid(uuid) {
  if (!uuid) return
  try {
    await navigator.clipboard.writeText(uuid)
    message.success('UUID 已复制')
  } catch {
    message.warning('复制失败，请手动复制')
  }
}

const groupPagination = computed(() => ({
  current: groupPage.value,
  pageSize: groupPageSize.value,
  total: groupTotal.value,
  showTotal: (t) => `共 ${t} 条`,
  onChange: (cur, size) => {
    groupPage.value = cur
    groupPageSize.value = size
    fetchGroups()
  },
}))

async function fetchGroups() {
  groupLoading.value = true
  try {
    const res = await getPlatformSeatGroups({
      companyId: groupCompanyId.value || undefined,
      keyword: groupKeyword.value || undefined,
      page: groupPage.value,
      pageSize: groupPageSize.value,
    })
    if (res.code === 0) {
      groups.value = res.data?.list || []
      groupTotal.value = res.data?.total || 0
    }
  } finally {
    groupLoading.value = false
  }
}

const groupOpen = ref(false)
const groupSaving = ref(false)
const editingGroup = ref(null)
const groupForm = reactive({ companyId: undefined, name: '', description: '', isDefault: false })

function openCreateGroup() {
  editingGroup.value = null
  Object.assign(groupForm, { companyId: groupCompanyId.value, name: '', description: '', isDefault: false })
  groupOpen.value = true
}

function openEditGroup(record) {
  editingGroup.value = record
  Object.assign(groupForm, {
    companyId: record.companyId,
    name: record.name || '',
    description: record.description || '',
    isDefault: !!record.isDefault,
  })
  groupOpen.value = true
}

async function saveGroup() {
  if (!groupForm.name.trim()) {
    message.warning('请输入客服组名称')
    return
  }
  if (!editingGroup.value && !groupForm.companyId) {
    message.warning('请选择所属企业')
    return
  }
  groupSaving.value = true
  try {
    const payload = {
      name: groupForm.name.trim(),
      description: groupForm.description || '',
      isDefault: groupForm.isDefault,
    }
    const res = editingGroup.value
      ? await updatePlatformSeatGroup({ id: editingGroup.value.id, ...payload })
      : await createPlatformSeatGroup({ companyId: groupForm.companyId, ...payload })
    if (res.code !== 0) return
    message.success(editingGroup.value ? '已保存' : '已创建')
    groupOpen.value = false
    fetchGroups()
  } finally {
    groupSaving.value = false
  }
}

function removeGroup(record) {
  modal.confirm({
    title: '确认删除',
    content: `确定删除客服组「${record.name}」吗？默认客服组或被路由映射引用的客服组不可删除。`,
    okText: '确定',
    cancelText: '取消',
    okButtonProps: { danger: true },
    onOk: async () => {
      const res = await deletePlatformSeatGroup(record.id)
      if (res.code !== 0) return
      message.success('已删除')
      fetchGroups()
    },
  })
}

// ---------- 客服组成员 ----------
const membersOpen = ref(false)
const membersLoading = ref(false)
const members = ref([])
const memberGroup = ref(null)
const memberColumns = [
  { title: '姓名', key: 'name', width: 160 },
  { title: '用户 ID', dataIndex: 'userId', key: 'userId', width: 110 },
  { title: '状态', key: 'status', width: 100, align: 'center' },
  { title: '负载', dataIndex: 'currentLoad', key: 'currentLoad', width: 80, align: 'center' },
  { title: '操作', key: 'action', width: 90, align: 'center' },
]

function memberStatusText(status) {
  return { online: '在线', busy: '忙碌', offline: '离线' }[status] || status || '-'
}

function memberStatusColor(status) {
  return { online: 'success', busy: 'warning', offline: 'default' }[status] || 'default'
}

async function loadMemberDetail() {
  if (!memberGroup.value) return
  membersLoading.value = true
  try {
    const res = await getPlatformSeatGroupDetail(memberGroup.value.id)
    if (res.code === 0) members.value = res.data?.members || []
  } finally {
    membersLoading.value = false
  }
}

async function openMembers(record) {
  memberGroup.value = record
  membersOpen.value = true
  await loadMemberDetail()
}

const addMembersOpen = ref(false)
const addMembersLoading = ref(false)
const addMembersSaving = ref(false)
const seatOptions = ref([])
const selectedSeatIds = ref([])

async function openAddMembers() {
  if (!memberGroup.value) return
  selectedSeatIds.value = []
  addMembersOpen.value = true
  addMembersLoading.value = true
  try {
    const res = await getCsAdminSeatList({ companyId: memberGroup.value.companyId, page: 1, pageSize: 100 })
    if (res.code !== 0) return
    const existing = new Set(members.value.map((m) => m.seatId))
    seatOptions.value = (res.data?.list || [])
      .filter((seat) => !existing.has(seat.seatId))
      .map((seat) => ({
        value: seat.seatId,
        label: `${seat.displayName || seat.nickname || seat.username || '坐席'} (#${seat.seatId})`,
      }))
  } finally {
    addMembersLoading.value = false
  }
}

async function saveAddMembers() {
  if (!selectedSeatIds.value.length) {
    message.warning('请选择坐席')
    return
  }
  addMembersSaving.value = true
  try {
    const res = await addPlatformSeatGroupMembers({ id: memberGroup.value.id, seatIds: selectedSeatIds.value })
    if (res.code !== 0) return
    message.success(`已添加 ${res.data?.added || 0} 个成员`)
    addMembersOpen.value = false
    await loadMemberDetail()
    fetchGroups()
  } finally {
    addMembersSaving.value = false
  }
}

async function removeMember(record) {
  const res = await removePlatformSeatGroupMember(memberGroup.value.id, record.seatId)
  if (res.code !== 0) return
  message.success('已移除成员')
  await loadMemberDetail()
  fetchGroups()
}

// ---------- 授权码 ----------
const licenses = ref([])
const licenseLoading = ref(false)
const licenseColumns = [
  { title: '区域', dataIndex: 'regionCode', key: 'regionCode', width: 100, align: 'center' },
  { title: 'Key 前缀', dataIndex: 'keyPrefix', key: 'keyPrefix', width: 140 },
  { title: '状态', dataIndex: 'status', key: 'status', width: 100, align: 'center' },
  { title: '签发时间', key: 'issuedAt', width: 170 },
  { title: '过期时间', key: 'expiresAt', width: 170 },
  { title: '激活时间', key: 'activatedAt', width: 170 },
]

async function fetchLicenses() {
  licenseLoading.value = true
  try {
    const res = await getAllLicenses()
    if (res.code === 0) licenses.value = res.data?.list || []
  } finally {
    licenseLoading.value = false
  }
}

function formatTs(ts) {
  return ts ? dayjs(ts * 1000).format('YYYY-MM-DD HH:mm:ss') : '-'
}

function handleTabChange(key) {
  if (key === 'groups') {
    fetchGroups()
    fetchCompanyOptions()
  }
  if (key === 'licenses') fetchLicenses()
}

onMounted(() => {
  if (activeTab.value === 'licenses') {
    fetchLicenses()
  } else {
    fetchGroups()
    fetchCompanyOptions()
  }
})
</script>

<template>
  <hmContainer>
    <a-card variant="borderless">
      <a-tabs v-model:active-key="activeTab" :class="{ 'single-tab': !!props.onlyTab }" @change="handleTabChange">
        <a-tab-pane key="groups" tab="平台客服组" v-if="!props.onlyTab || props.onlyTab === 'groups'">
          <div class="flex items-center gap-12 mb-12">
            <a-select
              v-model:value="groupCompanyId"
              :options="companyOptions"
              :loading="companyLoading"
              placeholder="按企业筛选"
              allow-clear
              show-search
              option-filter-prop="label"
              style="width: 220px"
            />
            <a-input v-model:value="groupKeyword" placeholder="按名称模糊搜索" allow-clear style="width: 220px" @press-enter="groupPage = 1; fetchGroups()" />
            <a-button type="primary" @click="groupPage = 1; fetchGroups()">搜索</a-button>
            <a-button @click="groupCompanyId = undefined; groupKeyword = ''; groupPage = 1; fetchGroups()">
              <template #icon><ReloadOutlined /></template>
              重置
            </a-button>
            <div class="flex-1"></div>
            <a-button type="primary" @click="openCreateGroup">
              <template #icon><PlusOutlined /></template>
              新增客服组
            </a-button>
          </div>
          <a-table
            :data-source="groups"
            :columns="groupColumns"
            :loading="groupLoading"
            row-key="id"
            bordered
            size="middle"
            :scroll="{ x: 1660 }"
            :pagination="groupPagination"
          >
            <template #bodyCell="{ column, record }">
              <template v-if="column.key === 'uuid'">
                <div class="flex items-center gap-8">
                  <span class="uuid-code">{{ record.uuid || '-' }}</span>
                  <a-button v-if="record.uuid" type="link" size="small" class="p-0" @click="copyUuid(record.uuid)">
                    <template #icon><CopyOutlined /></template>
                  </a-button>
                </div>
              </template>
              <template v-else-if="column.key === 'company'">{{ record.companyName || record.companyId }}</template>
              <template v-else-if="column.key === 'description'">{{ record.description || '-' }}</template>
              <template v-else-if="column.key === 'isDefault'">
                <a-tag :color="record.isDefault ? 'green' : 'default'">{{ record.isDefault ? '默认' : '-' }}</a-tag>
              </template>
              <template v-else-if="column.key === 'createdAt'">{{ formatTs(record.createdAt) }}</template>
              <template v-else-if="column.key === 'action'">
                <a-space :size="4">
                  <a-button type="link" size="small" class="p-0" @click="openMembers(record)">查看成员</a-button>
                  <a-button type="link" size="small" class="p-0" @click="openEditGroup(record)">
                    <template #icon><EditOutlined /></template>
                    编辑
                  </a-button>
                  <a-button type="link" size="small" class="p-0" danger @click="removeGroup(record)">
                    <template #icon><DeleteOutlined /></template>
                    删除
                  </a-button>
                </a-space>
              </template>
            </template>
          </a-table>
        </a-tab-pane>

        <a-tab-pane key="licenses" tab="授权码" v-if="!props.onlyTab || props.onlyTab === 'licenses'">
          <div class="flex items-center mb-12">
            <a-button @click="fetchLicenses">
              <template #icon><ReloadOutlined /></template>
              刷新
            </a-button>
          </div>
          <a-table :data-source="licenses" :columns="licenseColumns" :loading="licenseLoading" row-key="id" bordered size="middle" :pagination="{ pageSize: 20 }">
            <template #bodyCell="{ column, record }">
              <template v-if="column.key === 'issuedAt'">{{ formatTs(record.issuedAt) }}</template>
              <template v-else-if="column.key === 'expiresAt'">{{ formatTs(record.expiresAt) }}</template>
              <template v-else-if="column.key === 'activatedAt'">{{ formatTs(record.activatedAt) }}</template>
            </template>
          </a-table>
        </a-tab-pane>
      </a-tabs>
    </a-card>

    <a-modal v-model:open="groupOpen" :title="editingGroup ? '编辑客服组' : '新增客服组'" :width="560">
      <a-form layout="vertical">
        <a-form-item label="所属企业" required>
          <a-select
            v-model:value="groupForm.companyId"
            :options="companyOptions"
            :loading="companyLoading"
            :disabled="!!editingGroup"
            placeholder="请选择企业"
            show-search
            option-filter-prop="label"
          />
        </a-form-item>
        <a-form-item label="客服组名称" required>
          <a-input v-model:value="groupForm.name" :maxlength="200" placeholder="请输入客服组名称" />
        </a-form-item>
        <a-form-item label="描述">
          <a-textarea v-model:value="groupForm.description" :maxlength="500" :rows="3" placeholder="选填" />
        </a-form-item>
        <a-form-item label="设为默认组">
          <a-switch v-model:checked="groupForm.isDefault" />
          <span class="c-secondary ml-8" style="font-size: 12px">同企业仅一个默认组，设为默认会自动取消旧默认</span>
        </a-form-item>
      </a-form>
      <template #footer>
        <a-space>
          <a-button @click="groupOpen = false">取消</a-button>
          <a-button type="primary" :loading="groupSaving" @click="saveGroup">保存</a-button>
        </a-space>
      </template>
    </a-modal>

    <a-drawer v-model:open="membersOpen" placement="right" :size="760" :title="`成员管理 · ${memberGroup?.name || ''}`" :mask="{ closable: false }">
      <div class="flex items-center gap-12 mb-12">
        <span class="c-secondary">成员总数：{{ members.length }}</span>
        <div class="flex-1"></div>
        <a-button type="primary" @click="openAddMembers">
          <template #icon><PlusOutlined /></template>
          添加成员
        </a-button>
      </div>
      <a-table :data-source="members" :columns="memberColumns" :loading="membersLoading" row-key="seatId" size="small" :pagination="false">
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'name'">{{ record.displayName || record.name }}</template>
          <template v-else-if="column.key === 'status'">
            <a-tag :color="memberStatusColor(record.status)">{{ memberStatusText(record.status) }}</a-tag>
          </template>
          <template v-else-if="column.key === 'action'">
            <a-button type="link" size="small" class="p-0" danger @click="removeMember(record)">移除</a-button>
          </template>
        </template>
      </a-table>
    </a-drawer>

    <a-modal v-model:open="addMembersOpen" title="添加成员" :width="560">
      <a-form layout="vertical">
        <a-form-item label="选择坐席">
          <a-select
            v-model:value="selectedSeatIds"
            mode="multiple"
            :options="seatOptions"
            :loading="addMembersLoading"
            placeholder="仅可选择本企业坐席"
            show-search
            option-filter-prop="label"
          />
        </a-form-item>
      </a-form>
      <template #footer>
        <a-space>
          <a-button @click="addMembersOpen = false">取消</a-button>
          <a-button type="primary" :loading="addMembersSaving" @click="saveAddMembers">添加</a-button>
        </a-space>
      </template>
    </a-modal>
  </hmContainer>
</template>

<style scoped>
.single-tab :deep(.ant-tabs-nav) {
  display: none;
}
.uuid-code {
  background: #f5f5f7;
  padding: 2px 6px;
  border-radius: 4px;
  font-size: 12px;
  font-family: Menlo, Consolas, monospace;
  word-break: break-all;
}
</style>
