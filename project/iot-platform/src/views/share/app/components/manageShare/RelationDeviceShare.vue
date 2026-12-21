<template>
  <div>
    <!-- 添加行 -->
    <div class="flex items-center gap-8 mb-12">
      <a-select v-if="showDistributionType" v-model:value="distributionType" placeholder="分销类型"
        style="width: 140px" :disabled="disabled" :options="distributionTypeOptions"
        @change="handleDistributionTypeChange" />
      <a-select v-model:value="form.distributionId" show-search :option-filter-prop="['label', 'value']" allow-clear
        placeholder="选择分销批次" style="width: 300px" :disabled="disabled" :loading="batchLoading" :options="availableBatchList.map(b => ({
          value: b.distributionId,
          label: `${b.distributionNo}（${b.companyName || ''}，${b.deviceCount ?? 0}台）`,
        }))" @focus="loadBatchList" />
      <a-input-number v-model:value="form.shareRate" :precision="2" :min="0" :max="100" :controls="false"
        placeholder="比例" style="width: 120px" :disabled="disabled">
        <template #suffix>
          <span class="color-#999">%</span>
        </template>
      </a-input-number>
      <a-button :loading="adding" :disabled="disabled" @click="handleAdd">
        <template #icon><PlusOutlined /></template>添加
      </a-button>
    </div>

    <!-- 已有列表 -->
    <a-table :data-source="list" :columns="columns" :pagination="{ pageSize: 5, showSizeChanger: false, showTotal: (t) => `共 ${t} 条` }" bordered size="small" class="mb-12"
      row-key="id">
      <template #bodyCell="{ column, record, index }">
        <template v-if="column.key === 'company'">
          <div class="font-600">{{ record.companyName || '—' }}</div>
          <div v-if="record.companyId" class="text-12 color-#999">{{ record.companyId }}</div>
        </template>
        <template v-else-if="column.key === 'deviceCount'">
          {{ record.deviceCount != null ? `${record.deviceCount} 台` : '—' }}
        </template>
        <template v-else-if="column.key === 'shareRate'">
          <template v-if="editingRateIdx === index">
            <div class="flex items-center justify-center gap-4">
              <a-input-number v-model:value="editingRateVal" :precision="2" :min="0" :max="100" :controls="false" size="small" style="width: 80px" />
              <span class="color-#999">%</span>
              <a-button type="link" size="small" @click="saveRate(index)"><template #icon><SaveOutlined /></template>保存</a-button>
            </div>
          </template>
          <template v-else>
            <span class="color-#409eff">{{ record.shareRate != null ? `${record.shareRate}%` : '—' }}</span>
            <EditOutlined v-if="!disabled" class="cursor-pointer color-#409eff ml-4" @click="startEditRate(index)" />
          </template>
        </template>
        <template v-else-if="column.key === 'action'">
          <a-popconfirm title="确认删除?" @confirm="handleDelete(record, index)">
            <DeleteOutlined class="cursor-pointer color-#f56c6c" />
          </a-popconfirm>
        </template>
      </template>
    </a-table>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { App } from 'antdv-next'
import { PlusOutlined, EditOutlined, DeleteOutlined, SaveOutlined } from '@antdv-next/icons'
import { getDeviceDistributionBatchList, addDeviceShare, updateShareRate, deleteShareApp, getShareChildList } from '@/api/share/app.js'

const { message } = App.useApp()

const props = defineProps({
  batchId: { type: [String, Number], default: '' },
  batchIds: { type: Array, default: () => [] },
  disabled: { type: Boolean, default: false },
  showDistributionType: { type: Boolean, default: false },
})

const emit = defineEmits(['change'])

// ── 分销类型 ──
const distributionType = ref(1)

const distributionTypeOptions = [
  { value: 1, label: '我的设备分销' },
  { value: 2, label: '代理设备再分销' },
]

function handleDistributionTypeChange() {
  // 切换类型时清空批次列表和已选批次，重新加载
  batchList.value = []
  form.value.distributionId = null
}

// ── 分销批次下拉 ──
const batchList = ref([])
const batchLoading = ref(false)

async function loadBatchList() {
  if (!props.batchId || batchList.value.length) return
  batchLoading.value = true
  try {
    const params = { batchId: props.batchId }
    if (props.showDistributionType) params.distributionType = distributionType.value
    const res = await getDeviceDistributionBatchList(params)
    if (res.code === 0) batchList.value = (res.data || []).filter(e=>e.deviceCount && e.deviceCount>0);
  } finally { batchLoading.value = false }
}

// 过滤掉已添加的和已配置分成的批次
const availableBatchList = computed(() => {
  const addedIds = new Set(list.value.map(i => i.distributionId))
  return batchList.value.filter(b => !addedIds.has(b.distributionId) && !b.isConfigProfitShare)
})

// ── 列表 ──
const list = ref([])

const columns = [
  { key: 'company', title: '分润企业', width: 220 },
  { key: 'deviceCount', title: '设备数', width: 80, align: 'center' },
  { key: 'shareRate', title: '分润比例', width: 140, align: 'center' },
  { key: 'action', title: '操作', width: 60, align: 'center' },
]

// ── 添加 ──
const form = ref({ distributionId: null, shareRate: null })
const adding = ref(false)

async function handleAdd() {
  if (!form.value.distributionId) { message.warning('请选择分销批次'); return }
  if (form.value.shareRate == null) { message.warning('请输入比例'); return }

  const batch = batchList.value.find(b => b.distributionId === form.value.distributionId)
  if (!batch) return

  adding.value = true
  try {
    const data = {
      deviceShareConfig: {
        companyId: batch.companyId,
        companyType: batch.companyType ?? 1,
        shareDeviceType: 3,
        shareRate: form.value.shareRate,
        distributionId: form.value.distributionId,
        distributionNo: batch.distributionNo,
      },
    }
    if (props.batchIds.length > 0) {
      data.batchIds = props.batchIds
    } else {
      data.batchId = props.batchId
    }
    const res = await addDeviceShare(data)
    if (res.code === 0) {
      message.success('添加成功')
      const d = res.data || {}
      list.value.push({
        ...d,
        companyId: d.toCompanyId,
        companyName: d.toCompanyName,
        distributionId: batch.distributionId,
      })
      form.value = { distributionId: null, shareRate: null }
      // 刷新批次列表以更新 isConfigProfitShare 状态
      batchList.value = []
      emit('change')
    }
  } finally { adding.value = false }
}

// ── 编辑比例 ──
const editingRateIdx = ref(null)
const editingRateVal = ref(null)

function startEditRate(index) {
  editingRateIdx.value = index
  editingRateVal.value = list.value[index].shareRate
}

async function findSiblingId(parentBatchId, companyId, shareType) {
  const res = await getShareChildList({ batchId: parentBatchId })
  if (res.code === 0) {
    const child = (res.data?.list || []).find(
      c => c.toCompanyId === companyId && c.shareType === shareType
    )
    return child?.id
  }
  return null
}

function saveRate(index) {
  if (editingRateVal.value == null) { message.warning('请输入比例'); return }
  const row = list.value[index]
  const companyId = row.companyId
  updateShareRate({ batchId: row.id, shareRate: editingRateVal.value }).then(async res => {
    if (res.code === 0) {
      row.shareRate = editingRateVal.value
      if (props.batchIds.length > 1) {
        for (const parentId of props.batchIds) {
          if (String(parentId) === String(props.batchId)) continue
          const siblingId = await findSiblingId(parentId, companyId, 2)
          if (siblingId) await updateShareRate({ batchId: siblingId, shareRate: editingRateVal.value })
        }
      }
      emit('change')
    }
  }).finally(() => { editingRateIdx.value = null })
}

// ── 删除 ──
async function handleDelete(row, index) {
  const companyId = row.companyId
  await deleteShareApp(row.id)
  if (props.batchIds.length > 1) {
    for (const parentId of props.batchIds) {
      if (String(parentId) === String(props.batchId)) continue
      const siblingId = await findSiblingId(parentId, companyId, 2)
      if (siblingId) await deleteShareApp(siblingId)
    }
  }
  message.success('已删除')
  list.value.splice(index, 1)
  batchList.value = []
  emit('change')
}

function removeById(id) {
  const idx = list.value.findIndex(i => i.id === id)
  if (idx !== -1) list.value.splice(idx, 1)
}

function updateRateById(id, shareRate) {
  const row = list.value.find(i => i.id === id)
  if (row) row.shareRate = shareRate
}

defineExpose({ removeById, updateRateById })
</script>
