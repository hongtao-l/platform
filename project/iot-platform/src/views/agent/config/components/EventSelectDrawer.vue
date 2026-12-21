<script setup>
import { ref, watch } from 'vue'
import { CloseOutlined, CheckOutlined } from '@antdv-next/icons'
import { getAlgorithmEvents } from '@/api/algorithm.js'
import { RECOGNITION_AIIOT_TYPE } from '../constants.js'

const visible = defineModel({ type: Boolean, default: false })

const props = defineProps({
  selected: { type: Array, default: () => [] }, // 已选事件 ID 数组
})
const emit = defineEmits(['save'])

const events = ref([])
const loading = ref(false)
const tempSelected = ref([])

const rowKey = (record) => Number(record.eventId)

const columns = [
  { key: 'eventName', title: '事件名称', dataIndex: 'eventName' },
  { key: 'eventId', title: '事件ID', dataIndex: 'eventId', width: 120 },
]

watch(visible, async (val) => {
  if (!val) return
  tempSelected.value = [...(props.selected || [])].map(Number)
  await loadEvents()
})

async function loadEvents() {
  loading.value = true
  try {
    const res = await getAlgorithmEvents({ AIIoTType: RECOGNITION_AIIOT_TYPE })
    const data = res?.data?.list ?? res?.data ?? []
    events.value = (Array.isArray(data) ? data : []).map((item) => ({
      eventId: Number(item.eventId ?? item.eventID),
      eventName: item.eventName,
    }))
  } catch {
    events.value = []
  } finally {
    loading.value = false
  }
}

function handleSelectionChange(keys) {
  tempSelected.value = keys.map(Number)
}

function onSave() {
  emit('save', tempSelected.value)
  visible.value = false
}
</script>

<template>
  <a-drawer v-model:open="visible" title="选择事件" :size="640" destroy-on-hidden>
    <a-table
      :data-source="events"
      :columns="columns"
      :loading="loading"
      :row-key="rowKey"
      bordered
      :pagination="false"
      :row-selection="{ type: 'checkbox', selectedRowKeys: tempSelected, onChange: handleSelectionChange }"
    />
    <a-empty v-if="!loading && events.length === 0" description="暂无可用事件" />

    <template #footer>
      <div class="drawer-footer">
        <a-button @click="visible = false"><template #icon><CloseOutlined /></template>取消</a-button>
        <a-button type="primary" @click="onSave"><template #icon><CheckOutlined /></template>保存</a-button>
      </div>
    </template>
  </a-drawer>
</template>

<style scoped>
.drawer-footer {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  padding-top: 12px;
}
</style>
