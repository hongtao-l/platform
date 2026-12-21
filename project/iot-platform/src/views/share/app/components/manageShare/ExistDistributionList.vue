<template>
  <div v-if="list.length">
    <h5 class="mb-8 font-600">已配置分润</h5>
    <a-table :data-source="list" :columns="columns" :pagination="{ pageSize: 5, showSizeChanger: false, showTotal: (t) => `共 ${t} 条` }" bordered size="small" :loading="loading"
      class="mb-12" row-key="id">
      <template #bodyCell="{ column, record }">
        <template v-if="column.key === 'source'">
          <template v-if="record.shareDeviceType === 1">全部设备</template>
          <template v-else-if="record.shareDeviceType === 2">导入设备</template>
          <template v-else-if="record.shareDeviceType === 3">{{ record.distributionNo || '—' }}</template>
          <template v-else>—</template>
        </template>
        <template v-else-if="column.key === 'deviceCount'">
          {{ record.deviceCount != null ? `${record.deviceCount} 台` : '—' }}
        </template>
        <template v-else-if="column.key === 'companyType'">
          <a-tag v-if="record.companyType" :color="record.companyType === 1 ? 'warning' : 'blue'">
            {{ record.companyType === 1 ? '合作企业' : '下级企业' }}
          </a-tag>
          <span v-else class="color-#999">—</span>
        </template>
        <template v-else-if="column.key === 'company'">
          <div class="font-600">{{ record.toCompanyName || '—' }}</div>
          <div v-if="record.toCompanyId" class="text-12 color-#999">{{ record.toCompanyId }}</div>
        </template>
        <template v-else-if="column.key === 'shareRate'">
          <div class="font-600 color-#409eff">默认 {{ record.shareRate }}%</div>
          <template v-if="record.serviceRates?.length">
            <template v-if="record.serviceRates.length <= 2">
              <div v-for="sr in record.serviceRates" :key="sr.catId" class="text-12 color-#999">
                {{ sr.catName }} {{ sr.rate != null ? `${sr.rate}%` : `${record.shareRate}%` }}
              </div>
            </template>
            <template v-else>
              <div class="text-12 color-#999 flex items-center">
                {{ record.serviceRates.length }} 个分类已单独配置
                <a-tooltip placement="top">
                  <template #title>
                    <div v-for="sr in record.serviceRates" :key="sr.catId" style="line-height: 1.6">
                      {{ sr.catName }}: {{ sr.rate != null ? `${sr.rate}%` : `${record.shareRate}%` }}
                    </div>
                  </template>
                  <QuestionCircleOutlined class="cursor-pointer ml-2" />
                </a-tooltip>
              </div>
            </template>
          </template>
        </template>
        <template v-else-if="column.key === 'action'">
          <a-button type="link" size="small" @click="handleEdit(record)"><template #icon><EditOutlined /></template>编辑</a-button>
          <a-popconfirm title="确认删除?" @confirm="handleDelete(record)">
            <a-button type="link" size="small" class="ml-8" danger><template #icon><DeleteOutlined /></template>删除</a-button>
          </a-popconfirm>
        </template>
      </template>
    </a-table>

    <!-- 编辑 Modal -->
    <AddDeviceShareModal
      v-model:open="modalVisible"
      :edit-data="editingRow"
      :company-id="companyId"
      @submit="handleModalSubmit"
    />
  </div>
</template>

<script setup>
import { ref, watch } from 'vue'
import { App } from 'antdv-next'
import { QuestionCircleOutlined, DeleteOutlined, EditOutlined } from '@antdv-next/icons'
import AddDeviceShareModal from '@/views/share/app/components/AddDeviceShareModal.vue'
import { getShareChildList, updateShareRate, deleteShareApp } from '@/api/share/app.js'

const { message } = App.useApp()

const props = defineProps({
  batchId: { type: [String, Number], default: '' },
  batchIds: { type: Array, default: () => [] },
  /** 平台代企业操作：指定查询哪家企业的关联企业 */
  companyId: { type: String, default: '' },
})

const emit = defineEmits(['deleted', 'rate-updated'])

const list = ref([])
const loading = ref(false)

const columns = [
  { key: 'source', title: '来源', width: 100, align: 'center' },
  { key: 'deviceCount', title: '设备数', width: 80, align: 'center' },
  { key: 'companyType', title: '企业类型', width: 90, align: 'center' },
  { key: 'company', title: '分润企业', width: 200 },
  { key: 'shareRate', title: '分润比例', width: 150 },
  { key: 'action', title: '操作', width: 100, align: 'center' },
]

async function loadList() {
  if (!props.batchId) { list.value = []; return }
  loading.value = true
  try {
    const res = await getShareChildList({ batchId: props.batchId })
    if (res.code === 0) {
      list.value = (res.data.list ?? []).filter(e => e.shareType == 2)
    }
  } finally {
    loading.value = false
  }
}

watch(() => props.batchId, (val) => {
  if (val) loadList()
  else list.value = []
}, { immediate: true })

// ── Modal 控制 ──
const modalVisible = ref(false)
const editingRow = ref(null)

function handleEdit(row) {
  editingRow.value = {
    id: row.id,
    shareDeviceType: row.shareDeviceType,
    companyId: row.toCompanyId,
    companyType: row.companyType,
    companyName: row.toCompanyName,
    shareRate: row.shareRate,
    serviceRates: (row.serviceRates || []).map(r => ({ ...r })),
  }
  modalVisible.value = true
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

async function handleModalSubmit(data) {
  try {
    await updateShareRate({
      batchId: editingRow.value.id,
      shareRate: data.shareRate,
      serviceRates: data.serviceRates,
    })
    if (props.batchIds.length > 1) {
      const companyId = editingRow.value.companyId
      for (const parentId of props.batchIds) {
        if (String(parentId) === String(props.batchId)) continue
        const siblingId = await findSiblingId(parentId, companyId, 2)
        if (siblingId) {
          await updateShareRate({
            batchId: siblingId,
            shareRate: data.shareRate,
            serviceRates: data.serviceRates,
          })
        }
      }
    }
    message.success('修改成功')
    emit('rate-updated', { id: editingRow.value.id, shareRate: data.shareRate })
    modalVisible.value = false
    editingRow.value = null
    loadList()
  } catch {
    // error handled by axios interceptor
  }
}

async function handleDelete(row) {
  const companyId = row.toCompanyId
  await deleteShareApp(row.id)
  if (props.batchIds.length > 1) {
    for (const parentId of props.batchIds) {
      if (String(parentId) === String(props.batchId)) continue
      const siblingId = await findSiblingId(parentId, companyId, 2)
      if (siblingId) await deleteShareApp(siblingId)
    }
  }
  message.success('已删除')
  emit('deleted', { id: row.id })
  loadList()
}

defineExpose({ loadList })
</script>
