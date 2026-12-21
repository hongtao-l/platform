<script setup>
import { ref, watch } from 'vue'
import { App } from 'antdv-next'
import { CloseOutlined, CheckOutlined } from '@antdv-next/icons'
import {
  getAlgorithmEvents,
  listAllEvent,
  bindAlgorithmEvents
} from '@/api/algorithm'

const visible = defineModel({ type: Boolean, default: false })

const props = defineProps({
  aiiotType: { type: [Number, String], default: null }
})

const emit = defineEmits(['success'])

const { message } = App.useApp()

const tableData = ref([])
const selectedIds = ref([])
const loading = ref(false)
const submitLoading = ref(false)

const rowKey = (record) => Number(record.eventId)

const columns = [
  { key: 'eventId', title: '事件ID', dataIndex: 'eventId', width: 110 },
  { key: 'eventName', title: '事件名称', dataIndex: 'eventName', width: 220 }
]

async function loadData() {
  if (!props.aiiotType) return
  loading.value = true
  try {
    const [boundRes, allRes] = await Promise.all([
      getAlgorithmEvents({ AIIoTType: Number(props.aiiotType) }),
      listAllEvent()
    ])

    if (allRes.code === 0) {
      tableData.value = (allRes.data?.list || allRes.data || []).map(item => ({
        ...item,
        eventId: item.eventId ?? item.eventID, // 统一为 eventId 供表格列使用
      }))
    }

    if (boundRes.code === 0) {
      const boundList = boundRes.data || []
      selectedIds.value = boundList.map(e => Number(e.eventId))
    }
  } finally {
    loading.value = false
  }
}

function handleSelectionChange(keys) {
  selectedIds.value = keys.map(Number)
}

async function handleConfirm() {
  if (!props.aiiotType) return
  submitLoading.value = true
  try {
    const res = await bindAlgorithmEvents({
      AIIoTType: Number(props.aiiotType),
      eventIDs: selectedIds.value
    })
    if (res.code === 0) {
      message.success('关联事件保存成功')
      visible.value = false
      emit('success')
    }
  } finally {
    submitLoading.value = false
  }
}

watch(visible, (val) => { if (val) { selectedIds.value = []; loadData() } })
</script>

<template>
  <a-drawer v-model:open="visible" :title="`关联事件 — 算法 ${aiiotType || ''}`" :size="500" :mask="{ closable: false }" destroy-on-hidden>
    <a-table
      :data-source="tableData"
      :columns="columns"
      :loading="loading"
      :row-key="rowKey"
      bordered
      :pagination="false"
      :row-selection="{ type: 'checkbox', selectedRowKeys: selectedIds, onChange: handleSelectionChange }"
    />

    <a-empty v-if="!loading && tableData.length === 0" description="暂无可选事件" />

    <template #footer>
      <div class="drawer-footer">
        <a-button @click="visible = false"><template #icon><CloseOutlined /></template>取消</a-button>
        <a-button type="primary" :loading="submitLoading" @click="handleConfirm"><template #icon><CheckOutlined /></template>确认</a-button>
      </div>
    </template>
  </a-drawer>
</template>

<style scoped>
.drawer-footer { display: flex; justify-content: flex-end; gap: 12px; padding-top: 12px; }
</style>
