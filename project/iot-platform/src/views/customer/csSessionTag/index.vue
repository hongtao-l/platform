<script setup>
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { App } from 'antdv-next'
import { DeleteOutlined, EditOutlined, PlusOutlined } from '@antdv-next/icons'
import dayjs from 'dayjs'
import { getCsEnterpriseOptions } from '@/api/customer/admin/csAdmin.js'
import {
  createSessionTag,
  deleteSessionTag,
  getSessionTags,
  getSessionTagStats,
  updateSessionTag,
} from '@/api/customer/admin/csSeat.js'

const { message, modal } = App.useApp()

const activeTab = ref('list')
const companyOptions = ref([])
const selectedCompanyId = ref(undefined)

const rangeType = ref('7d')
const customStart = ref(null)
const customEnd = ref(null)

const rangeOptions = [
  { value: 'today', label: '今天' },
  { value: 'yesterday', label: '昨天' },
  { value: '7d', label: '近7天' },
  { value: '30d', label: '近30天' },
  { value: 'custom', label: '自定义' },
]

// ---- 颜色 ----
const presetColors = [
  { value: '#E3F2FD', name: '淡蓝' },
  { value: '#FFF3E0', name: '淡橙' },
  { value: '#E8F5E9', name: '淡绿' },
  { value: '#F3E5F5', name: '淡紫' },
  { value: '#E0F7FA', name: '淡青' },
  { value: '#FCE4EC', name: '淡粉' },
  { value: '#F9FBE7', name: '淡黄' },
  { value: '#EFEBE9', name: '淡灰' },
]

function getColorName(hex) {
  return presetColors.find((c) => c.value === hex)?.name || hex || '-'
}

function getColorStyle(hex) {
  const color = hex || '#E3F2FD'
  const lightColors = ['#F9FBE7', '#FFF3E0', '#EFEBE9']
  return {
    backgroundColor: color,
    border: lightColors.includes(color) ? '1px solid #aaa' : '1px solid #ddd',
  }
}

function getTagChipStyle(hex) {
  const color = hex || '#E3F2FD'
  return {
    backgroundColor: color,
    color: '#333',
    border: `1px solid ${color.replace('F', 'D').replace('f', 'd')}`,
    padding: '2px 8px',
    borderRadius: '4px',
    fontSize: '12px',
    display: 'inline-block',
    marginRight: '4px',
  }
}

function formatTs(ts) {
  return ts ? dayjs(ts * 1000).format('YYYY-MM-DD HH:mm:ss') : '-'
}

// ---- 标签列表 ----
const tags = ref([])
const loading = ref(false)

const tagColumns = [
  { title: 'ID', dataIndex: 'id', key: 'id', width: 70 },
  { title: '标签名称', dataIndex: 'name', key: 'name', width: 150 },
  { title: '描述', key: 'description', ellipsis: true },
  { title: '颜色', key: 'color', width: 110 },
  { title: '预览', key: 'preview', width: 160 },
  { title: '使用次数', dataIndex: 'usageCount', key: 'usageCount', width: 90, align: 'center' },
  { title: '创建时间', key: 'createdAt', width: 180 },
  { title: '操作', key: 'action', width: 140, align: 'center' },
]

async function fetchTags() {
  if (!selectedCompanyId.value) {
    tags.value = []
    return
  }
  loading.value = true
  try {
    const res = await getSessionTags({ companyId: selectedCompanyId.value })
    if (res.code !== 0) return
    tags.value = res.data?.list || []
  } finally {
    loading.value = false
  }
}

// ---- 新增 / 编辑 ----
const dialogOpen = ref(false)
const isEditing = ref(false)
const editingId = ref(null)
const formRef = ref()
const formSaving = ref(false)
const form = reactive({ name: '', description: '', color: '#E3F2FD' })

const formRules = {
  name: [{ required: true, message: '请输入标签名称', trigger: 'blur' }],
  color: [{ required: true, message: '请选择颜色', trigger: 'change' }],
}

function openCreate() {
  isEditing.value = false
  editingId.value = null
  Object.assign(form, { name: '', description: '', color: '#E3F2FD' })
  dialogOpen.value = true
}

function openEdit(row) {
  isEditing.value = true
  editingId.value = row.id
  Object.assign(form, {
    name: row.name,
    description: row.description || '',
    color: row.color || '#E3F2FD',
  })
  dialogOpen.value = true
}

async function handleSubmit() {
  if (!formRef.value) return
  await formRef.value.validate()
  if (!selectedCompanyId.value) {
    message.warning('请先选择企业')
    return
  }
  formSaving.value = true
  try {
    const base = {
      companyId: selectedCompanyId.value,
      name: form.name,
      description: form.description.trim() || undefined,
      color: form.color,
    }
    const res = isEditing.value
      ? await updateSessionTag({ ...base, id: editingId.value })
      : await createSessionTag(base)
    if (res.code !== 0) return
    message.success(isEditing.value ? '标签更新成功' : '标签创建成功')
    dialogOpen.value = false
    await fetchTags()
  } finally {
    formSaving.value = false
  }
}

function handleDelete(row) {
  if (!selectedCompanyId.value) return
  const used = Number(row.usageCount || 0)
  modal.confirm({
    title: used > 0 ? '确认删除' : `确认删除标签「${row.name}」？`,
    content:
      used > 0
        ? `标签「${row.name}」当前被 ${used} 个会话使用。强制删除将移除所有关联。`
        : `确定删除标签「${row.name}」吗？`,
    okText: used > 0 ? '强制删除' : '确定',
    okButtonProps: { danger: true },
    cancelText: '取消',
    onOk: async () => {
      const res = await deleteSessionTag(row.id, selectedCompanyId.value)
      if (res.code !== 0) return
      message.success('删除成功')
      await fetchTags()
    },
  })
}

// ---- 标签统计 ----
const stats = ref(null)
const statsLoading = ref(false)

const statsColumns = [
  { title: '标签', key: 'tag', width: 200 },
  { title: '会话数量', key: 'count', width: 220, align: 'center' },
  { title: '占比', key: 'ratio', width: 100, align: 'center' },
]

const maxStatCount = computed(() => {
  const items = stats.value?.items || []
  if (!items.length) return 1
  return Math.max(...items.map((i) => Number(i.count) || 0), 1)
})

function getStatsRange() {
  if (rangeType.value === 'custom' && customStart.value && customEnd.value) {
    return {
      start: dayjs(customStart.value).startOf('day').unix(),
      end: dayjs(customEnd.value).add(1, 'day').startOf('day').unix(),
    }
  }
  const today = dayjs().startOf('day')
  if (rangeType.value === 'today') {
    return { start: today.unix(), end: today.add(1, 'day').unix() }
  }
  if (rangeType.value === 'yesterday') {
    return { start: today.subtract(1, 'day').unix(), end: today.unix() }
  }
  const days = rangeType.value === '7d' ? 7 : 30
  return { start: today.subtract(days, 'day').unix(), end: today.add(1, 'day').unix() }
}

async function fetchStats() {
  if (!selectedCompanyId.value) {
    stats.value = null
    return
  }
  statsLoading.value = true
  try {
    const range = getStatsRange()
    const res = await getSessionTagStats({
      companyId: selectedCompanyId.value,
      startTime: range.start,
      endTime: range.end,
    })
    if (res.code !== 0) return
    stats.value = res.data || null
  } finally {
    statsLoading.value = false
  }
}

function handleTabChange(tab) {
  if (tab === 'stats') fetchStats()
}

function exportCSV() {
  const items = stats.value?.items || []
  if (!items.length) {
    message.warning('暂无数据可导出')
    return
  }
  const range = getStatsRange()
  const header = '标签名称,颜色,会话数量,占比\n'
  const rows = items
    .map((i) => `${i.tagName},${i.tagColor},${i.count},${(Number(i.ratio || 0) * 100).toFixed(1)}%`)
    .join('\n')
  const blob = new Blob([`\uFEFF${header}${rows}`], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `会话标签统计_${dayjs(range.start * 1000).format('YYYY-MM-DD')}_${dayjs(
    range.end * 1000
  ).format('YYYY-MM-DD')}.csv`
  a.click()
  URL.revokeObjectURL(url)
}

async function fetchCompanyOptions() {
  const res = await getCsEnterpriseOptions({})
  if (res.code !== 0) return
  companyOptions.value = (res.data?.list || []).map((item) => ({
    value: item.companyId,
    label: item.name || item.companyId,
  }))
}

watch(selectedCompanyId, (val) => {
  if (!val) return
  fetchTags()
  if (activeTab.value === 'stats') fetchStats()
})

watch([rangeType, customStart, customEnd], () => {
  if (!selectedCompanyId.value || activeTab.value !== 'stats') return
  if (rangeType.value === 'custom') {
    if (customStart.value && customEnd.value) fetchStats()
  } else {
    fetchStats()
  }
})

onMounted(async () => {
  await fetchCompanyOptions()
  if (companyOptions.value.length > 0) {
    selectedCompanyId.value = companyOptions.value[0].value
  }
})
</script>

<template>
  <hmContainer>
    <div class="flex items-center gap-16 mb-12">
      <a-select
        v-model:value="selectedCompanyId"
        :options="companyOptions"
        placeholder="选择企业"
        show-search
        option-filter-prop="label"
        style="width: 220px"
      />
    </div>

    <a-card variant="borderless">
      <a-tabs v-model:active-key="activeTab" @change="handleTabChange">
        <a-tab-pane key="list" tab="标签管理">
          <div class="flex" style="justify-content: flex-end; margin-bottom: 12px">
            <a-button type="primary" size="small" @click="openCreate">
              <template #icon><PlusOutlined /></template>
              新增标签
            </a-button>
          </div>
          <a-table
            :data-source="tags"
            :columns="tagColumns"
            :loading="loading"
            row-key="id"
            stripe
            size="middle"
          >
            <template #bodyCell="{ column, record }">
              <template v-if="column.key === 'description'">{{ record.description || '-' }}</template>
              <template v-else-if="column.key === 'color'">
                <div class="flex items-center gap-6">
                  <span class="color-swatch" :style="getColorStyle(record.color)"></span>
                  <span style="font-size: 12px; color: #999">{{ getColorName(record.color) }}</span>
                </div>
              </template>
              <template v-else-if="column.key === 'preview'">
                <span :style="getTagChipStyle(record.color)">{{ record.name }}</span>
              </template>
              <template v-else-if="column.key === 'usageCount'">{{ record.usageCount ?? 0 }}</template>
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
              <a-empty v-if="!loading" description="暂无会话标签" />
            </template>
          </a-table>
        </a-tab-pane>

        <a-tab-pane key="stats" tab="标签统计">
          <div class="flex items-center gap-12 mb-16 flex-wrap">
            <a-radio-group
              v-model:value="rangeType"
              :options="rangeOptions"
              option-type="button"
              button-style="solid"
            />
            <template v-if="rangeType === 'custom'">
              <a-date-picker v-model:value="customStart" placeholder="开始日期" style="width: 150px" />
              <a-date-picker v-model:value="customEnd" placeholder="结束日期" style="width: 150px" />
            </template>
            <a-button size="small" :disabled="!stats?.items?.length" @click="exportCSV">导出 CSV</a-button>
          </div>

          <div v-if="stats" class="mb-12" style="color: #666">
            统计周期内已打标签会话总数：<strong>{{ stats.totalTaggedSessions || 0 }}</strong>
          </div>

          <a-table
            :data-source="stats?.items || []"
            :columns="statsColumns"
            :loading="statsLoading"
            row-key="tagId"
            stripe
            size="middle"
            :pagination="false"
          >
            <template #bodyCell="{ column, record }">
              <template v-if="column.key === 'tag'">
                <span :style="getTagChipStyle(record.tagColor)">{{ record.tagName }}</span>
              </template>
              <template v-else-if="column.key === 'count'">
                <div class="flex items-center gap-8" style="justify-content: center">
                  <div class="bar-wrapper">
                    <div
                      class="bar-inner"
                      :style="{
                        width: ((record.count || 0) / maxStatCount) * 100 + '%',
                        backgroundColor: record.tagColor || '#409EFF',
                      }"
                    ></div>
                  </div>
                  <span style="font-weight: 500; min-width: 36px">{{ record.count || 0 }}</span>
                </div>
              </template>
              <template v-else-if="column.key === 'ratio'">
                {{ (Number(record.ratio || 0) * 100).toFixed(1) }}%
              </template>
            </template>
            <template #emptyText>
              <a-empty v-if="!statsLoading" description="暂无统计数据" />
            </template>
          </a-table>
        </a-tab-pane>
      </a-tabs>
    </a-card>

    <a-modal
      v-model:open="dialogOpen"
      :title="isEditing ? '编辑标签' : '新增标签'"
      :width="480"
      :mask="{ closable: false }"
    >
      <a-form ref="formRef" :model="form" :rules="formRules" layout="vertical">
        <a-form-item label="名称" name="name">
          <a-input v-model:value="form.name" placeholder="请输入标签名称" :maxlength="100" />
        </a-form-item>
        <a-form-item label="描述" name="description">
          <a-textarea v-model:value="form.description" placeholder="标签描述（可选）" :rows="2" :maxlength="300" />
        </a-form-item>
        <a-form-item label="颜色" name="color">
          <div class="flex flex-wrap gap-8">
            <div
              v-for="c in presetColors"
              :key="c.value"
              class="color-option"
              :style="{
                ...getColorStyle(c.value),
                outline: form.color === c.value ? '2px solid #409EFF' : 'none',
              }"
              :title="c.name"
              @click="form.color = c.value"
            ></div>
          </div>
          <a-input v-model:value="form.color" placeholder="#E3F2FD" :maxlength="7" style="width: 120px; margin-top: 8px" />
        </a-form-item>
      </a-form>
      <template #footer>
        <a-space>
          <a-button @click="dialogOpen = false">取消</a-button>
          <a-button type="primary" :loading="formSaving" @click="handleSubmit">确定</a-button>
        </a-space>
      </template>
    </a-modal>
  </hmContainer>
</template>

<style scoped>
.color-swatch {
  width: 24px;
  height: 24px;
  border-radius: 4px;
  display: inline-block;
  flex-shrink: 0;
}
.color-option {
  width: 36px;
  height: 36px;
  border-radius: 6px;
  cursor: pointer;
  outline-offset: 2px;
}
.bar-wrapper {
  flex: 1;
  max-width: 120px;
  height: 20px;
  background: #f0f0f0;
  border-radius: 4px;
  overflow: hidden;
}
.bar-inner {
  height: 100%;
  transition: width 0.3s;
}
</style>
