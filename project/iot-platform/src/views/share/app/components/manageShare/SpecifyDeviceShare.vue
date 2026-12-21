<template>
  <div>
    <div class="flex items-center gap-8 mb-16">
      <companyDoubleCascader v-model="form.companyId" v-model:company-type="form.companyType" placeholder="选择企业类型 / 企业" style="width: 220px" @change="handleCompanyChange" :disabled="disabled" />
      <uploadButtonFile v-model="form.deviceFile" placeholder="上传设备文件" accept=".xlsx,.xls" :disabled="disabled" />
      <a-input-number v-model:value="form.shareRate" :precision="2" :min="0" :max="100" :controls="false" placeholder="比例" style="width: 100px" :disabled="disabled" />
      <span class="color-#999">%</span>
      <a-button :loading="adding" :disabled="disabled" @click="handleAdd"><template #icon><PlusOutlined /></template>添加</a-button>
    </div>

    <h5 class="mb-8 font-600">分润配置</h5>
    <a-table :data-source="list" :columns="columns" :pagination="{ pageSize: 5, showSizeChanger: false, showTotal: (t) => `共 ${t} 条` }" bordered size="small" class="mb-12"
      row-key="id">
      <template #bodyCell="{ column, record, index }">
        <template v-if="column.key === 'source'">
          <a-tag>{{ record.source || '导入设备' }}</a-tag>
        </template>
        <template v-else-if="column.key === 'deviceCount'">
          {{ record.deviceCount || 0 }} 台
        </template>
        <template v-else-if="column.key === 'company'">
          <div class="font-600">{{ record.companyName || '—' }}</div>
          <div v-if="record.companyId" class="text-12 color-#999">{{ record.companyId }}</div>
        </template>
        <template v-else-if="column.key === 'companyType'">
          <a-tag v-if="record.companyType" :color="record.companyType === 1 ? 'warning' : 'blue'">
            {{ record.companyType === 1 ? '合作企业' : '下级企业' }}
          </a-tag>
          <span v-else class="color-#999">—</span>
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
            <EditOutlined class="cursor-pointer color-#409eff ml-4" @click="startEditRate(index)" />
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
import { ref } from 'vue'
import { App } from 'antdv-next'
import { PlusOutlined, EditOutlined, DeleteOutlined, SaveOutlined } from '@antdv-next/icons'
import companyDoubleCascader from '@/components/select/companyDoubleCascader.vue'
import uploadButtonFile from '@/components/upload/uploadButtonFile.vue'
import { addDeviceShare, updateShareRate, deleteShareApp, getShareChildList } from '@/api/share/app.js'

const { message } = App.useApp()

const props = defineProps({
  batchId: { type: [String, Number], default: '' },
  batchIds: { type: Array, default: () => [] },
  disabled: { type: Boolean, default: false },
})

const list = ref([])
const emit = defineEmits(['change'])

const form = ref({ companyId: '', companyName: '', companyType: null, deviceFile: '', shareRate: null })
const adding = ref(false)
const editingRateIdx = ref(null)
const editingRateVal = ref(null)

const columns = [
  { key: 'source', title: '来源', width: 100, align: 'center' },
  { key: 'deviceCount', title: '设备数', width: 70, align: 'center' },
  { key: 'company', title: '分润企业', width: 220 },
  { key: 'companyType', title: '企业类型', width: 90, align: 'center' },
  { key: 'shareRate', title: '分润比例', width: 140, align: 'center' },
  { key: 'action', title: '操作', width: 60, align: 'center' },
]

function handleCompanyChange(data) {
  form.value.companyName = data?.name || ''
}

async function handleAdd() {
  if (!form.value.companyId) { message.warning('请选择企业'); return }
  if (!form.value.deviceFile) { message.warning('请上传设备文件'); return }
  if (form.value.shareRate == null) { message.warning('请输入比例'); return }
  if (list.value.some(c => c.companyId === form.value.companyId)) {
    message.warning('该企业已添加，请勿重复添加')
    return
  }

  adding.value = true
  try {
    const data = {
      deviceShareConfig: {
        companyId: form.value.companyId,
        companyType: form.value.companyType,
        deviceFile: form.value.deviceFile,
        shareDeviceType: 2,
        shareRate: form.value.shareRate,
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
      list.value.push({ ...d, companyId: d.toCompanyId, companyName: d.toCompanyName })
      form.value = { companyId: '', companyName: '', companyType: null, deviceFile: '', shareRate: null }
      emit('change')
    }
  } finally { adding.value = false }
}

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
