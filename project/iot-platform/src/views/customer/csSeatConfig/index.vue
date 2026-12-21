<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { App } from 'antdv-next'
import { DeleteOutlined, EditOutlined, PlusOutlined, ReloadOutlined, TeamOutlined, UserAddOutlined } from '@antdv-next/icons'
import dayjs from 'dayjs'
import { getSeatList, getSkillTags } from '@/api/customer/ent/csSeat.js'
import { getCsUserOptions } from '@/api/customer/csUser.js'
import CsTodoTag from '@/components/CsTodoTag.vue'
import {
  addSeatGroupMembers,
  createSeat,
  createSeatGroup,
  createSessionTag,
  createRegionTag,
  createSkillTag,
  createStaff,
  deleteSeat,
  deleteSeatGroup,
  deleteSessionTag,
  deleteRegionTag,
  deleteSkillTag,
  deleteStaff,
  getRegionTags,
  getSeatDetail,
  getSeatGroupDetail,
  getSeatGroups,
  getSeatOnlineLogs,
  getSeatSchedule,
  getSessionTags,
  getSessionTagStats,
  getStaffList,
  getStaffSchedule,
  removeSeatGroupMember,
  resetStaffPassword,
  saveSeatSchedule,
  saveStaffSchedule,
  setSeatGroupDefault,
  updateSeat,
  updateSeatGroup,
  updateSessionTag,
  updateStaff,
} from '@/api/customer/csSeatConfig.js'

const { message, modal } = App.useApp()
const activeTab = ref('seats')

// ---------- 坐席 ----------
const seats = ref([])
const seatLoading = ref(false)
const seatKeyword = ref('')
const skillTags = ref([])
const regionTags = ref([])
const seatGroups = ref([])

const seatColumns = [
  { title: '账号', dataIndex: 'username', key: 'username', width: 130 },
  { title: '姓名', dataIndex: 'name', key: 'name', width: 120 },
  { title: '展示名', key: 'displayName', width: 120 },
  { title: '状态', key: 'status', width: 90, align: 'center' },
  { title: '负载', dataIndex: 'currentLoad', key: 'currentLoad', width: 80, align: 'center' },
  { title: '技能标签', key: 'skill', width: 180 },
  { title: '客服组', key: 'groups', width: 180 },
  { title: '操作', key: 'action', width: 240 },
]

async function fetchSeats() {
  seatLoading.value = true
  try {
    const res = await getSeatList({ page: 1, pageSize: 200, keyword: seatKeyword.value || undefined })
    if (res.code === 0) seats.value = res.data?.list || []
  } finally {
    seatLoading.value = false
  }
}

async function fetchTagsAndGroups() {
  const [s, r, g] = await Promise.all([getSkillTags(), getRegionTags(''), getSeatGroups({ page: 1, pageSize: 200 })])
  if (s.code === 0) skillTags.value = s.data?.list || []
  if (r.code === 0) regionTags.value = r.data?.list || []
  if (g.code === 0) seatGroups.value = g.data?.list || []
}

const seatOpen = ref(false)
const seatMode = ref('create')
const seatSaving = ref(false)
const seatForm = reactive({
  seatId: 0,
  userId: undefined,
  displayName: '',
  skillTagIds: [],
  regionTagIds: [],
  seatGroupIds: [],
})

function openSeatCreate() {
  seatMode.value = 'create'
  Object.assign(seatForm, { seatId: 0, userId: undefined, displayName: '', skillTagIds: [], regionTagIds: [], seatGroupIds: [] })
  loadAccountOptions()
  seatOpen.value = true
}

// 新增坐席只能从客服账号中选（不再使用生态用户）
const accountOptions = ref([])
async function loadAccountOptions() {
  const res = await getCsUserOptions()
  accountOptions.value = (res.data?.list || []).map((o) => ({
    value: o.id,
    label: `${o.nickname || o.username} (${o.username})`,
  }))
}

async function openSeatEdit(record) {
  seatMode.value = 'edit'
  const res = await getSeatDetail(record.seatId)
  if (res.code !== 0) return
  const d = res.data || {}
  Object.assign(seatForm, {
    seatId: d.seatId,
    userId: d.userId,
    displayName: d.displayName,
    skillTagIds: (d.skillTags || []).map((x) => x.id),
    regionTagIds: (d.regionTags || []).map((x) => x.id),
    seatGroupIds: (d.seatGroups || []).map((x) => x.id),
  })
  seatOpen.value = true
}

async function saveSeat() {
  seatSaving.value = true
  try {
    const res =
      seatMode.value === 'create'
        ? await createSeat({
            userId: seatForm.userId,
            displayName: seatForm.displayName,
            skillTagIds: seatForm.skillTagIds,
            regionTagIds: seatForm.regionTagIds,
            seatGroupIds: seatForm.seatGroupIds,
          })
        : await updateSeat({ ...seatForm, hasTags: true })
    if (res.code !== 0) return
    message.success('已保存')
    seatOpen.value = false
    fetchSeats()
  } finally {
    seatSaving.value = false
  }
}

function removeSeat(record) {
  modal.confirm({
    title: `确认删除坐席「${record.displayName || record.name}」？`,
    okButtonProps: { danger: true },
    onOk: async () => {
      const res = await deleteSeat(record.seatId)
      if (res.code !== 0) return
      message.success('已删除')
      fetchSeats()
    },
  })
}

// 排班
const scheduleOpen = ref(false)
const scheduleSaving = ref(false)
const scheduleSeat = ref(null)
const scheduleForm = reactive({ workDays: [1, 2, 3, 4, 5], startTime: '09:00', endTime: '18:00' })

const weekOptions = [
  { value: 1, label: '周一' },
  { value: 2, label: '周二' },
  { value: 3, label: '周三' },
  { value: 4, label: '周四' },
  { value: 5, label: '周五' },
  { value: 6, label: '周六' },
  { value: 7, label: '周日' },
]

async function openSchedule(record) {
  scheduleSeat.value = record
  const res = await getSeatSchedule(record.seatId)
  if (res.code === 0) {
    const d = res.data || {}
    scheduleForm.workDays = d.workDays?.length ? d.workDays : [1, 2, 3, 4, 5]
    scheduleForm.startTime = d.startTime || '09:00'
    scheduleForm.endTime = d.endTime || '18:00'
  }
  scheduleOpen.value = true
}

async function saveSchedule() {
  scheduleSaving.value = true
  try {
    const res = await saveSeatSchedule({ seatId: scheduleSeat.value.seatId, ...scheduleForm })
    if (res.code !== 0) return
    message.success('已保存')
    scheduleOpen.value = false
  } finally {
    scheduleSaving.value = false
  }
}

// 在线日志
const logOpen = ref(false)
const logLoading = ref(false)
const logList = ref([])
const logColumns = [
  { title: '上线时间', key: 'onlineAt', width: 180 },
  { title: '下线时间', key: 'offlineAt', width: 180 },
  { title: '时长(分钟)', key: 'duration', width: 120, align: 'center' },
]

async function openLogs(record) {
  logOpen.value = true
  logLoading.value = true
  try {
    const res = await getSeatOnlineLogs(record.seatId, 1, 50)
    if (res.code === 0) logList.value = res.data?.list || []
  } finally {
    logLoading.value = false
  }
}

// ---------- 客服组 ----------
const groups = ref([])
const groupLoading = ref(false)
const groupKeyword = ref('')

const groupColumns = [
  { title: '名称', dataIndex: 'name', key: 'name', width: 200 },
  { title: '描述', dataIndex: 'description', key: 'description', ellipsis: true },
  { title: '成员数', dataIndex: 'memberCount', key: 'memberCount', width: 90, align: 'center' },
  { title: '映射', key: 'mapped', width: 180 },
  { title: '默认', key: 'isDefault', width: 80, align: 'center' },
  { title: '操作', key: 'action', width: 260 },
]

async function fetchGroups() {
  groupLoading.value = true
  try {
    const res = await getSeatGroups({ keyword: groupKeyword.value || undefined, page: 1, pageSize: 200 })
    if (res.code === 0) groups.value = res.data?.list || []
  } finally {
    groupLoading.value = false
  }
}

const groupOpen = ref(false)
const groupMode = ref('create')
const groupSaving = ref(false)
const groupForm = reactive({ id: 0, name: '', description: '', isDefault: false })

function openGroupCreate() {
  groupMode.value = 'create'
  Object.assign(groupForm, { id: 0, name: '', description: '', isDefault: false })
  groupOpen.value = true
}

function openGroupEdit(record) {
  groupMode.value = 'edit'
  Object.assign(groupForm, {
    id: record.id,
    name: record.name,
    description: record.description,
    isDefault: record.isDefault,
  })
  groupOpen.value = true
}

async function saveGroup() {
  if (!groupForm.name.trim()) {
    message.warning('请输入客服组名称')
    return
  }
  groupSaving.value = true
  try {
    const res = groupMode.value === 'create' ? await createSeatGroup(groupForm) : await updateSeatGroup(groupForm)
    if (res.code !== 0) return
    message.success('已保存')
    groupOpen.value = false
    fetchGroups()
    fetchTagsAndGroups()
  } finally {
    groupSaving.value = false
  }
}

async function setDefaultGroup(record) {
  const res = await setSeatGroupDefault(record.id)
  if (res.code !== 0) return
  message.success('已设为默认')
  fetchGroups()
}

function removeGroup(record) {
  modal.confirm({
    title: `确认删除客服组「${record.name}」？`,
    okButtonProps: { danger: true },
    onOk: async () => {
      const res = await deleteSeatGroup(record.id)
      if (res.code !== 0) return
      message.success('已删除')
      fetchGroups()
      fetchTagsAndGroups()
    },
  })
}

// 成员
const memberOpen = ref(false)
const memberLoading = ref(false)
const memberGroup = ref(null)
const members = ref([])
const addSeatId = ref(undefined)
const memberColumns = [
  { title: '坐席', key: 'name', width: 160 },
  { title: '账号', dataIndex: 'username', key: 'username', width: 130 },
  { title: '状态', dataIndex: 'status', key: 'status', width: 90, align: 'center' },
  { title: '负载', dataIndex: 'currentLoad', key: 'currentLoad', width: 80, align: 'center' },
  { title: '操作', key: 'action', width: 90 },
]

async function openMembers(record) {
  memberGroup.value = record
  memberOpen.value = true
  await fetchMembers()
}

async function fetchMembers() {
  memberLoading.value = true
  try {
    const res = await getSeatGroupDetail(memberGroup.value.id)
    if (res.code === 0) members.value = res.data?.members || []
  } finally {
    memberLoading.value = false
  }
}

async function addMember() {
  if (!addSeatId.value) {
    message.warning('请输入坐席ID')
    return
  }
  const res = await addSeatGroupMembers(memberGroup.value.id, [addSeatId.value])
  if (res.code !== 0) return
  message.success('已添加')
  addSeatId.value = undefined
  fetchMembers()
  fetchGroups()
}

async function removeMember(record) {
  const res = await removeSeatGroupMember(memberGroup.value.id, record.seatId)
  if (res.code !== 0) return
  message.success('已移除')
  fetchMembers()
  fetchGroups()
}

// ---------- 标签 ----------
const newSkill = reactive({ name: '', description: '' })
const newRegion = reactive({ name: '', description: '' })

const tagColumns = [
  { title: '名称', dataIndex: 'name', key: 'name' },
  { title: '描述', dataIndex: 'description', key: 'description', ellipsis: true },
  { title: '操作', key: 'action', width: 90 },
]

async function addSkill() {
  if (!newSkill.name.trim()) return message.warning('请输入名称')
  const res = await createSkillTag(newSkill.name.trim(), newSkill.description)
  if (res.code !== 0) return
  newSkill.name = ''
  newSkill.description = ''
  fetchTagsAndGroups()
}

async function addRegion() {
  if (!newRegion.name.trim()) return message.warning('请输入名称')
  const res = await createRegionTag(newRegion.name.trim(), newRegion.description)
  if (res.code !== 0) return
  newRegion.name = ''
  newRegion.description = ''
  fetchTagsAndGroups()
}

async function removeSkill(record) {
  const res = await deleteSkillTag(record.id)
  if (res.code !== 0) return
  message.success('已删除')
  fetchTagsAndGroups()
}

async function removeRegion(record) {
  const res = await deleteRegionTag(record.id)
  if (res.code !== 0) return
  message.success('已删除')
  fetchTagsAndGroups()
}

// ---------- 会话标签 ----------
const sessionTags = ref([])
const sessionTagLoading = ref(false)
const sessionTagOpen = ref(false)
const sessionTagMode = ref('create')
const sessionTagSaving = ref(false)
const sessionTagForm = reactive({ id: 0, name: '', description: '', color: '#E3F2FD' })

const sessionTagColumns = [
  { title: '名称', key: 'name', width: 200 },
  { title: '颜色', key: 'color', width: 100, align: 'center' },
  { title: '描述', dataIndex: 'description', key: 'description', ellipsis: true },
  { title: '使用次数', dataIndex: 'usageCount', key: 'usageCount', width: 100, align: 'center' },
  { title: '操作', key: 'action', width: 160 },
]

async function fetchSessionTags() {
  sessionTagLoading.value = true
  try {
    const res = await getSessionTags('')
    if (res.code === 0) sessionTags.value = res.data?.list || []
  } finally {
    sessionTagLoading.value = false
  }
}

function openSessionTagCreate() {
  sessionTagMode.value = 'create'
  Object.assign(sessionTagForm, { id: 0, name: '', description: '', color: '#E3F2FD' })
  sessionTagOpen.value = true
}

function openSessionTagEdit(record) {
  sessionTagMode.value = 'edit'
  Object.assign(sessionTagForm, record)
  sessionTagOpen.value = true
}

async function saveSessionTag() {
  if (!sessionTagForm.name.trim()) return message.warning('请输入名称')
  sessionTagSaving.value = true
  try {
    const res =
      sessionTagMode.value === 'create' ? await createSessionTag(sessionTagForm) : await updateSessionTag(sessionTagForm)
    if (res.code !== 0) return
    message.success('已保存')
    sessionTagOpen.value = false
    fetchSessionTags()
  } finally {
    sessionTagSaving.value = false
  }
}

function removeSessionTag(record) {
  modal.confirm({
    title: `确认删除会话标签「${record.name}」？`,
    okButtonProps: { danger: true },
    onOk: async () => {
      const res = await deleteSessionTag(record.id)
      if (res.code !== 0) return
      message.success('已删除')
      fetchSessionTags()
    },
  })
}

// 标签统计
const tagStatsOpen = ref(false)
const tagStatsLoading = ref(false)
const tagStats = ref([])
const tagStatsRange = ref([])
const tagStatsTotal = ref(0)
const tagStatsColumns = [
  { title: '标签', key: 'tag', width: 200 },
  { title: '次数', dataIndex: 'count', key: 'count', width: 100, align: 'center' },
  { title: '占比', key: 'ratio', width: 120, align: 'center' },
]

async function openTagStats() {
  tagStatsOpen.value = true
  await fetchTagStats()
}

async function fetchTagStats() {
  tagStatsLoading.value = true
  try {
    const params = tagStatsRange.value?.length === 2
      ? { startTime: dayjs(tagStatsRange.value[0]).unix(), endTime: dayjs(tagStatsRange.value[1]).unix() }
      : {}
    const res = await getSessionTagStats(params.startTime, params.endTime)
    if (res.code === 0) {
      tagStats.value = res.data?.items || []
      tagStatsTotal.value = res.data?.totalTaggedSessions || 0
    }
  } finally {
    tagStatsLoading.value = false
  }
}

function formatTs(ts) {
  return ts ? dayjs(ts * 1000).format('YYYY-MM-DD HH:mm:ss') : '-'
}

function handleTabChange(key) {
  if (key === 'seats') {
    fetchSeats()
    fetchTagsAndGroups()
  }
  if (key === 'groups') fetchGroups()
  if (key === 'tags') fetchTagsAndGroups()
  if (key === 'sessionTags') fetchSessionTags()
  if (key === 'staff') fetchStaff()
}

// ---------- 员工账号 ----------
const staffList = ref([])
const staffLoading = ref(false)
const staffKeyword = ref('')
const staffOpen = ref(false)
const staffMode = ref('create')
const staffSaving = ref(false)
const staffForm = reactive({ userId: 0, username: '', password: '', nickname: '', email: '', isDisabled: false, seatGroupIds: [] })

const staffColumns = [
  { title: '账号', dataIndex: 'username', key: 'username', width: 130 },
  { title: '姓名', dataIndex: 'name', key: 'name', width: 110 },
  { title: '邮箱', dataIndex: 'email', key: 'email', width: 180 },
  { title: '坐席', dataIndex: 'seatId', key: 'seatId', width: 80, align: 'center' },
  { title: '状态', key: 'status', width: 90, align: 'center' },
  { title: '客服组', key: 'groups', width: 180 },
  { title: '操作', key: 'action', width: 240 },
]

async function fetchStaff() {
  staffLoading.value = true
  try {
    const res = await getStaffList({ keyword: staffKeyword.value || undefined, page: 1, pageSize: 200 })
    if (res.code === 0) staffList.value = res.data?.list || []
  } finally {
    staffLoading.value = false
  }
}

function openStaffCreate() {
  staffMode.value = 'create'
  Object.assign(staffForm, { userId: 0, username: '', password: '', nickname: '', email: '', isDisabled: false, seatGroupIds: [] })
  staffOpen.value = true
}

function openStaffEdit(record) {
  staffMode.value = 'edit'
  Object.assign(staffForm, {
    userId: record.userId, username: record.username, password: '',
    nickname: record.name, email: record.email, isDisabled: !!record.isDisabled,
    seatGroupIds: (record.seatGroups || []).map((g) => g.id),
  })
  staffOpen.value = true
}

async function saveStaff() {
  staffSaving.value = true
  try {
    const res = staffMode.value === 'create'
      ? await createStaff({
          username: staffForm.username,
          password: staffForm.password,
          nickname: staffForm.nickname,
          email: staffForm.email,
          seatGroupIds: staffForm.seatGroupIds,
        })
      : await updateStaff({
          userId: staffForm.userId,
          nickname: staffForm.nickname,
          email: staffForm.email,
          isDisabled: staffForm.isDisabled,
        })
    if (res.code !== 0) return
    message.success('已保存')
    staffOpen.value = false
    fetchStaff()
  } finally {
    staffSaving.value = false
  }
}

function removeStaff(record) {
  modal.confirm({
    title: `确认删除员工「${record.name || record.username}」？`,
    okButtonProps: { danger: true },
    onOk: async () => {
      const res = await deleteStaff(record.userId)
      if (res.code !== 0) return
      message.success('已删除')
      fetchStaff()
    },
  })
}

const resetOpen = ref(false)
const resetSaving = ref(false)
const resetForm = reactive({ userId: 0, newPassword: '' })

function openReset(record) {
  resetForm.userId = record.userId
  resetForm.newPassword = ''
  resetOpen.value = true
}

async function submitReset() {
  if (resetForm.newPassword.length < 6) {
    message.warning('密码至少 6 位')
    return
  }
  resetSaving.value = true
  try {
    const res = await resetStaffPassword(resetForm.userId, resetForm.newPassword)
    if (res.code !== 0) return
    message.success('已重置')
    resetOpen.value = false
  } finally {
    resetSaving.value = false
  }
}

const staffScheduleOpen = ref(false)
const staffScheduleSaving = ref(false)
const staffScheduleUser = ref(null)
const staffScheduleForm = reactive({ workDays: [1, 2, 3, 4, 5], startTime: '09:00', endTime: '18:00' })

async function openStaffSchedule(record) {
  staffScheduleUser.value = record
  const res = await getStaffSchedule(record.userId)
  if (res.code === 0) {
    const d = res.data || {}
    staffScheduleForm.workDays = d.workDays?.length ? d.workDays : [1, 2, 3, 4, 5]
    staffScheduleForm.startTime = d.startTime || '09:00'
    staffScheduleForm.endTime = d.endTime || '18:00'
  }
  staffScheduleOpen.value = true
}

async function saveStaffScheduleForm() {
  staffScheduleSaving.value = true
  try {
    const res = await saveStaffSchedule({ userId: staffScheduleUser.value.userId, ...staffScheduleForm })
    if (res.code !== 0) return
    message.success('已保存')
    staffScheduleOpen.value = false
  } finally {
    staffScheduleSaving.value = false
  }
}

onMounted(() => {
  fetchSeats()
  fetchTagsAndGroups()
})
</script>

<template>
  <hmContainer>
    <a-card variant="borderless">
      <a-tabs v-model:active-key="activeTab" @change="handleTabChange">
        <a-tab-pane key="seats" tab="坐席管理">
          <div class="flex items-center gap-12 mb-12">
            <a-input v-model:value="seatKeyword" placeholder="账号/姓名/邮箱" allow-clear style="width: 220px" @press-enter="fetchSeats" />
            <a-button type="primary" @click="fetchSeats">查询</a-button>
            <a-button @click="seatKeyword = ''; fetchSeats()">
              <template #icon><ReloadOutlined /></template>
              重置
            </a-button>
            <div class="flex-1"></div>
            <a-button type="primary" @click="openSeatCreate">
              <template #icon><UserAddOutlined /></template>
              新增坐席
            </a-button>
          </div>
          <a-table :data-source="seats" :columns="seatColumns" :loading="seatLoading" row-key="seatId" bordered size="middle" :pagination="false">
            <template #bodyCell="{ column, record }">
              <template v-if="column.key === 'status'">
                <a-tag>{{ record.status }}</a-tag>
              </template>
              <template v-else-if="column.key === 'displayName'">{{ record.displayName || record.name || '-' }}</template>
              <template v-else-if="column.key === 'skill'">
                <a-tag v-for="t in record.skillTags" :key="t.id" class="mr-4">{{ t.name }}</a-tag>
              </template>
              <template v-else-if="column.key === 'groups'">
                <a-tag v-for="g in record.seatGroups" :key="g.id" color="blue" class="mr-4">{{ g.name }}</a-tag>
              </template>
              <template v-else-if="column.key === 'action'">
                <a-space :size="8" wrap>
                  <a-button type="link" size="small" class="p-0" @click="openSeatEdit(record)">
                    <template #icon><EditOutlined /></template>
                    编辑
                  </a-button>
                  <a-button type="link" size="small" class="p-0" @click="openSchedule(record)">排班</a-button>
                  <a-button type="link" size="small" class="p-0" @click="openLogs(record)">
                    在线日志
                    <CsTodoTag note="功能开发中" />
                  </a-button>
                  <a-button type="link" size="small" class="p-0" danger @click="removeSeat(record)">删除</a-button>
                </a-space>
              </template>
            </template>
            <template #emptyText>
              <a-empty v-if="!seatLoading" description="暂无坐席" />
            </template>
          </a-table>
        </a-tab-pane>

        <a-tab-pane key="groups" tab="客服组">
          <div class="flex items-center gap-12 mb-12">
            <a-input v-model:value="groupKeyword" placeholder="客服组名称" allow-clear style="width: 220px" @press-enter="fetchGroups" />
            <a-button type="primary" @click="fetchGroups">查询</a-button>
            <div class="flex-1"></div>
            <a-button type="primary" @click="openGroupCreate">
              <template #icon><PlusOutlined /></template>
              新增客服组
            </a-button>
          </div>
          <a-table :data-source="groups" :columns="groupColumns" :loading="groupLoading" row-key="id" bordered size="middle" :pagination="false">
            <template #bodyCell="{ column, record }">
              <template v-if="column.key === 'mapped'">
                License {{ record.mappedLicenseCount }} / 产品 {{ record.mappedProductCount }} / 企业 {{ record.mappedCompanyCount }}
              </template>
              <template v-else-if="column.key === 'isDefault'">
                <a-tag :color="record.isDefault ? 'green' : 'default'">{{ record.isDefault ? '默认' : '-' }}</a-tag>
              </template>
              <template v-else-if="column.key === 'action'">
                <a-space :size="8">
                  <a-button type="link" size="small" class="p-0" @click="openGroupEdit(record)">编辑</a-button>
                  <a-button type="link" size="small" class="p-0" @click="openMembers(record)">
                    <template #icon><TeamOutlined /></template>
                    成员
                  </a-button>
                  <a-button type="link" size="small" class="p-0" :disabled="record.isDefault" @click="setDefaultGroup(record)">设默认</a-button>
                  <a-button type="link" size="small" class="p-0" danger @click="removeGroup(record)">删除</a-button>
                </a-space>
              </template>
            </template>
          </a-table>
        </a-tab-pane>

        <a-tab-pane key="tags" tab="技能/区域标签">
          <a-row :gutter="24">
            <a-col :span="12">
              <a-divider title-placement="start">技能标签</a-divider>
              <div class="flex items-center gap-8 mb-12">
                <a-input v-model:value="newSkill.name" placeholder="名称" style="width: 140px" />
                <a-input v-model:value="newSkill.description" placeholder="描述（可选）" />
                <a-button type="primary" @click="addSkill">添加</a-button>
              </div>
              <a-table :data-source="skillTags" :columns="tagColumns" row-key="id" size="small" :pagination="false">
                <template #bodyCell="{ column, record }">
                  <template v-if="column.key === 'action'">
                    <a-button type="link" size="small" danger class="p-0" @click="removeSkill(record)">删除</a-button>
                  </template>
                </template>
              </a-table>
            </a-col>
            <a-col :span="12">
              <a-divider title-placement="start">区域标签</a-divider>
              <div class="flex items-center gap-8 mb-12">
                <a-input v-model:value="newRegion.name" placeholder="名称" style="width: 140px" />
                <a-input v-model:value="newRegion.description" placeholder="描述（可选）" />
                <a-button type="primary" @click="addRegion">添加</a-button>
              </div>
              <a-table :data-source="regionTags" :columns="tagColumns" row-key="id" size="small" :pagination="false">
                <template #bodyCell="{ column, record }">
                  <template v-if="column.key === 'action'">
                    <a-button type="link" size="small" danger class="p-0" @click="removeRegion(record)">删除</a-button>
                  </template>
                </template>
              </a-table>
            </a-col>
          </a-row>
        </a-tab-pane>

        <a-tab-pane key="sessionTags" tab="会话标签">
          <div class="flex items-center gap-12 mb-12">
            <a-button @click="fetchSessionTags">
              <template #icon><ReloadOutlined /></template>
              刷新
            </a-button>
            <div class="flex-1"></div>
            <a-button @click="openTagStats">使用统计</a-button>
            <a-button type="primary" @click="openSessionTagCreate">
              <template #icon><PlusOutlined /></template>
              新增标签
            </a-button>
          </div>
          <a-table :data-source="sessionTags" :columns="sessionTagColumns" :loading="sessionTagLoading" row-key="id" bordered size="middle" :pagination="false">
            <template #bodyCell="{ column, record }">
              <template v-if="column.key === 'name'">
                <a-tag :color="record.color">{{ record.name }}</a-tag>
              </template>
              <template v-else-if="column.key === 'color'">
                <span :style="{ display: 'inline-block', width: '16px', height: '16px', background: record.color, borderRadius: '3px' }"></span>
              </template>
              <template v-else-if="column.key === 'action'">
                <a-space :size="8">
                  <a-button type="link" size="small" class="p-0" @click="openSessionTagEdit(record)">编辑</a-button>
                  <a-button type="link" size="small" class="p-0" danger @click="removeSessionTag(record)">删除</a-button>
                </a-space>
              </template>
            </template>
          </a-table>
        </a-tab-pane>
        <a-tab-pane key="staff" tab="员工账号">
          <div class="flex items-center gap-12 mb-12">
            <a-input v-model:value="staffKeyword" placeholder="账号/姓名/邮箱" allow-clear style="width: 220px" @press-enter="fetchStaff" />
            <a-button type="primary" @click="fetchStaff">查询</a-button>
            <div class="flex-1"></div>
            <a-button type="primary" @click="openStaffCreate">
              <template #icon><PlusOutlined /></template>
              新增员工
            </a-button>
          </div>
          <a-table :data-source="staffList" :columns="staffColumns" :loading="staffLoading" row-key="userId" bordered size="middle" :pagination="false">
            <template #bodyCell="{ column, record }">
              <template v-if="column.key === 'status'">
                <a-tag :color="record.status === 'online' ? 'green' : 'default'">{{ record.status || 'offline' }}</a-tag>
              </template>
              <template v-else-if="column.key === 'groups'">
                <a-tag v-for="g in record.seatGroups" :key="g.id" color="blue" class="mr-4">{{ g.name }}</a-tag>
              </template>
              <template v-else-if="column.key === 'action'">
                <a-space :size="8" wrap>
                  <a-button type="link" size="small" class="p-0" @click="openStaffEdit(record)">编辑</a-button>
                  <a-button type="link" size="small" class="p-0" @click="openReset(record)">重置密码</a-button>
                  <a-button type="link" size="small" class="p-0" @click="openStaffSchedule(record)">排班</a-button>
                  <a-button type="link" size="small" class="p-0" danger @click="removeStaff(record)">删除</a-button>
                </a-space>
              </template>
            </template>
            <template #emptyText>
              <a-empty v-if="!staffLoading" description="暂无员工" />
            </template>
          </a-table>
        </a-tab-pane>
      </a-tabs>
    </a-card>

    <!-- 员工新增/编辑 -->
    <a-modal v-model:open="staffOpen" :title="staffMode === 'create' ? '新增员工' : '编辑员工'" :width="560">
      <a-form layout="vertical">
        <a-form-item label="账号">
          <a-input v-model:value="staffForm.username" :disabled="staffMode === 'edit'" :maxlength="100" />
        </a-form-item>
        <a-form-item v-if="staffMode === 'create'" label="密码（至少 6 位）">
          <a-input-password v-model:value="staffForm.password" />
        </a-form-item>
        <a-form-item label="姓名">
          <a-input v-model:value="staffForm.nickname" :maxlength="100" />
        </a-form-item>
        <a-form-item label="邮箱">
          <a-input v-model:value="staffForm.email" :maxlength="255" />
        </a-form-item>
        <a-form-item v-if="staffMode === 'create'" label="客服组">
          <a-select v-model:value="staffForm.seatGroupIds" mode="multiple" :options="seatGroups.map((g) => ({ value: g.id, label: g.name }))" />
        </a-form-item>
        <a-form-item v-else label="停用账号">
          <a-switch v-model:checked="staffForm.isDisabled" />
        </a-form-item>
      </a-form>
      <template #footer>
        <a-space>
          <a-button @click="staffOpen = false">取消</a-button>
          <a-button type="primary" :loading="staffSaving" @click="saveStaff">保存</a-button>
        </a-space>
      </template>
    </a-modal>

    <!-- 重置密码 -->
    <a-modal v-model:open="resetOpen" title="重置密码" :width="460">
      <a-form layout="vertical">
        <a-form-item label="新密码（至少 6 位）">
          <a-input-password v-model:value="resetForm.newPassword" />
        </a-form-item>
      </a-form>
      <template #footer>
        <a-space>
          <a-button @click="resetOpen = false">取消</a-button>
          <a-button type="primary" :loading="resetSaving" @click="submitReset">确定</a-button>
        </a-space>
      </template>
    </a-modal>

    <!-- 员工排班 -->
    <a-modal v-model:open="staffScheduleOpen" title="员工排班" :width="520">
      <a-form layout="vertical">
        <a-form-item label="工作日">
          <a-select v-model:value="staffScheduleForm.workDays" mode="multiple" :options="weekOptions" />
        </a-form-item>
        <a-form-item label="开始时间">
          <a-input v-model:value="staffScheduleForm.startTime" placeholder="09:00" />
        </a-form-item>
        <a-form-item label="结束时间">
          <a-input v-model:value="staffScheduleForm.endTime" placeholder="18:00" />
        </a-form-item>
      </a-form>
      <template #footer>
        <a-space>
          <a-button @click="staffScheduleOpen = false">取消</a-button>
          <a-button type="primary" :loading="staffScheduleSaving" @click="saveStaffScheduleForm">保存</a-button>
        </a-space>
      </template>
    </a-modal>

    <!-- 坐席编辑 -->
    <a-modal v-model:open="seatOpen" :title="seatMode === 'create' ? '新增坐席' : '编辑坐席'" :width="620">
      <a-form layout="vertical">
        <a-form-item label="客服账号">
          <a-select
            v-model:value="seatForm.userId"
            :options="accountOptions"
            :disabled="seatMode === 'edit'"
            placeholder="请选择客服账号"
            show-search
            option-filter-prop="label"
            style="width: 100%"
          />
        </a-form-item>
        <a-form-item label="展示名">
          <a-input v-model:value="seatForm.displayName" />
        </a-form-item>
        <a-form-item label="技能标签">
          <a-select v-model:value="seatForm.skillTagIds" mode="multiple" :options="skillTags.map((x) => ({ value: x.id, label: x.name }))" />
        </a-form-item>
        <a-form-item label="区域标签">
          <a-select v-model:value="seatForm.regionTagIds" mode="multiple" :options="regionTags.map((x) => ({ value: x.id, label: x.name }))" />
        </a-form-item>
        <a-form-item label="客服组">
          <a-select v-model:value="seatForm.seatGroupIds" mode="multiple" :options="seatGroups.map((x) => ({ value: x.id, label: x.name }))" />
        </a-form-item>
      </a-form>
      <template #footer>
        <a-space>
          <a-button @click="seatOpen = false">取消</a-button>
          <a-button type="primary" :loading="seatSaving" @click="saveSeat">保存</a-button>
        </a-space>
      </template>
    </a-modal>

    <!-- 排班 -->
    <a-modal v-model:open="scheduleOpen" title="坐席排班" :width="520">
      <a-form layout="vertical">
        <a-form-item label="工作日">
          <a-select v-model:value="scheduleForm.workDays" mode="multiple" :options="weekOptions" />
        </a-form-item>
        <a-form-item label="开始时间">
          <a-input v-model:value="scheduleForm.startTime" placeholder="09:00" />
        </a-form-item>
        <a-form-item label="结束时间">
          <a-input v-model:value="scheduleForm.endTime" placeholder="18:00" />
        </a-form-item>
      </a-form>
      <template #footer>
        <a-space>
          <a-button @click="scheduleOpen = false">取消</a-button>
          <a-button type="primary" :loading="scheduleSaving" @click="saveSchedule">保存</a-button>
        </a-space>
      </template>
    </a-modal>

    <!-- 在线日志 -->
    <a-drawer v-model:open="logOpen" placement="right" :size="640" title="坐席在线日志" :mask="{ closable: false }">
      <a-alert
        class="mb-12"
        type="warning"
        show-icon
        :closable="false"
        message="TODO：功能开发中"
      />
      <a-table :data-source="logList" :columns="logColumns" :loading="logLoading" row-key="id" size="small" :pagination="false">
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'onlineAt'">{{ formatTs(record.onlineAt) }}</template>
          <template v-else-if="column.key === 'offlineAt'">{{ formatTs(record.offlineAt) }}</template>
          <template v-else-if="column.key === 'duration'">{{ Math.round((record.durationSeconds || 0) / 60) }}</template>
        </template>
      </a-table>
    </a-drawer>

    <!-- 客服组编辑 -->
    <a-modal v-model:open="groupOpen" :title="groupMode === 'create' ? '新增客服组' : '编辑客服组'" :width="520">
      <a-form layout="vertical">
        <a-form-item label="名称">
          <a-input v-model:value="groupForm.name" :maxlength="200" />
        </a-form-item>
        <a-form-item label="描述">
          <a-textarea v-model:value="groupForm.description" :rows="3" :maxlength="500" />
        </a-form-item>
        <a-form-item label="设为默认">
          <a-switch v-model:checked="groupForm.isDefault" />
        </a-form-item>
      </a-form>
      <template #footer>
        <a-space>
          <a-button @click="groupOpen = false">取消</a-button>
          <a-button type="primary" :loading="groupSaving" @click="saveGroup">保存</a-button>
        </a-space>
      </template>
    </a-modal>

    <!-- 成员 -->
    <a-drawer v-model:open="memberOpen" placement="right" :size="720" :title="`客服组成员 - ${memberGroup?.name || ''}`" :mask="{ closable: false }">
      <div class="flex items-center gap-8 mb-12">
        <a-input-number v-model:value="addSeatId" :min="1" placeholder="坐席ID" style="width: 180px" />
        <a-button type="primary" @click="addMember">添加成员</a-button>
      </div>
      <a-table :data-source="members" :columns="memberColumns" :loading="memberLoading" row-key="seatId" size="small" :pagination="false">
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'name'">{{ record.displayName || record.name }}</template>
          <template v-else-if="column.key === 'action'">
            <a-button type="link" size="small" danger class="p-0" @click="removeMember(record)">移除</a-button>
          </template>
        </template>
      </a-table>
    </a-drawer>

    <!-- 会话标签编辑 -->
    <a-modal v-model:open="sessionTagOpen" :title="sessionTagMode === 'create' ? '新增会话标签' : '编辑会话标签'" :width="520">
      <a-form layout="vertical">
        <a-form-item label="名称">
          <a-input v-model:value="sessionTagForm.name" :maxlength="100" />
        </a-form-item>
        <a-form-item label="颜色">
          <a-input v-model:value="sessionTagForm.color" placeholder="#E3F2FD" />
        </a-form-item>
        <a-form-item label="描述">
          <a-textarea v-model:value="sessionTagForm.description" :rows="3" :maxlength="300" />
        </a-form-item>
      </a-form>
      <template #footer>
        <a-space>
          <a-button @click="sessionTagOpen = false">取消</a-button>
          <a-button type="primary" :loading="sessionTagSaving" @click="saveSessionTag">保存</a-button>
        </a-space>
      </template>
    </a-modal>

    <!-- 标签统计 -->
    <a-drawer v-model:open="tagStatsOpen" placement="right" :size="640" title="会话标签使用统计" :mask="{ closable: false }">
      <div class="flex items-center gap-12 mb-12">
        <a-range-picker v-model:value="tagStatsRange" style="width: 300px" />
        <a-button type="primary" @click="fetchTagStats">查询</a-button>
        <span style="color: #999">已标记会话：{{ tagStatsTotal }}</span>
      </div>
      <a-table :data-source="tagStats" :columns="tagStatsColumns" :loading="tagStatsLoading" row-key="tagId" size="small" :pagination="false">
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'tag'">
            <a-tag :color="record.tagColor">{{ record.tagName }}</a-tag>
          </template>
          <template v-else-if="column.key === 'ratio'">{{ (Number(record.ratio || 0) * 100).toFixed(1) }}%</template>
        </template>
      </a-table>
    </a-drawer>
  </hmContainer>
</template>
