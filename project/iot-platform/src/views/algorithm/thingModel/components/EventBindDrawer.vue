<script setup>
import { ref, computed, watch } from 'vue'
import { App } from 'antdv-next'
import { CloseOutlined, CheckOutlined } from '@antdv-next/icons'
import { listAllEvent, getAlgorithmEvents, bindAlgorithmEvents } from '@/api/algorithm.js'

const modelValue = defineModel('modelValue', { default: false })
const props = defineProps({
  aiiotType: { type: Number, default: 0 },
})

const emit = defineEmits(['success'])

const { message } = App.useApp()

const loading = ref(false)
const submitting = ref(false)
const allEvents = ref([])
const selectedIds = ref([])

const rowKey = (record) => Number(record.eventId)

const rowSelection = computed(() => ({
  type: 'checkbox',
  selectedRowKeys: selectedIds.value,
  onChange: handleSelectionChange,
}))

const columns = [
  { key: 'eventName', title: '事件名称', width: 160, dataIndex: 'eventName' },
  { key: 'identifier', title: '事件标识', width: 180 },
  { key: 'eventType', title: '事件类型', width: 100, align: 'center' },
  { key: 'descr', title: '描述', width: 200, ellipsis: true, dataIndex: 'descr' },
]

watch(modelValue, (val) => {
  if (val) {
    selectedIds.value = []
    loadData()
  }
})

async function loadData() {
  if (!props.aiiotType) return
  loading.value = true
  try {
    const [boundRes, allRes] = await Promise.all([
      getAlgorithmEvents({ AIIoTType: props.aiiotType }),
      listAllEvent()
    ])

    if (allRes.code === 0) {
      allEvents.value = (allRes.data?.list || allRes.data || []).map(item => ({
        ...item,
        eventId: item.eventId ?? item.eventID,
      }))
    }

    if (boundRes.code === 0) {
      const data = boundRes.data?.list || boundRes.data || []
      selectedIds.value = data.map(e => Number(e.eventId))
    }
  } catch {
    /* ignore */
  } finally {
    loading.value = false
  }
}

function handleSelectionChange(keys) {
  selectedIds.value = keys.map(Number)
}

async function handleConfirm() {
  if (!props.aiiotType) return
  submitting.value = true
  try {
    const res = await bindAlgorithmEvents({
      AIIoTType: props.aiiotType,
      eventIDs: selectedIds.value,
    })
    if (res.code === 0) {
      message.success('事件绑定成功')
      modelValue.value = false
      emit('success')
    }
  } catch {
    /* ignore */
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <a-drawer
    v-model:open="modelValue"
    :title="`关联事件 — 算法 ${aiiotType}`"
    :size="600"
    :mask="{ closable: false }"
    destroy-on-hidden
  >
    <a-table
      :data-source="allEvents"
      :columns="columns"
      :loading="loading"
      :row-key="rowKey"
      bordered
      :pagination="false"
      :scroll="{ x: 640 }"
      :row-selection="rowSelection"
    >
      <template #bodyCell="{ column, record }">
        <template v-if="column.key === 'identifier'">
          <code>{{ record.identifier || record.eventIdentifier }}</code>
        </template>
        <template v-else-if="column.key === 'eventType'">
          <a-tag>{{ record.eventType || '-' }}</a-tag>
        </template>
      </template>
      <template #emptyText>
        <a-empty description="暂无事件数据" />
      </template>
    </a-table>

    <template #footer>
      <a-button @click="modelValue = false"><template #icon><CloseOutlined /></template>取消</a-button>
      <a-button type="primary" :loading="submitting" @click="handleConfirm"><template #icon><CheckOutlined /></template>确认绑定</a-button>
    </template>
  </a-drawer>
</template>

<style scoped>
code {
  font-family: monospace;
  color: #909399;
  font-size: 12px;
}
</style>
