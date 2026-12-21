<script setup>
import { ref, watch } from 'vue'
import { App } from 'antdv-next'
import { CloseOutlined, CheckOutlined } from '@antdv-next/icons'
import {
  getAlgorithmServices,
  getAvailableServices,
  bindAlgorithmServices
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

const rowKey = (record) => Number(record.serviceId ?? record.id)

const columns = [
  { key: 'serviceId', title: '服务ID', dataIndex: 'serviceId', width: 120 },
  { key: 'serviceName', title: '服务名称', dataIndex: 'serviceName', width: 160 },
  { key: 'descr', title: '描述', dataIndex: 'descr', width: 240, ellipsis: true }
]

async function loadData() {
  if (!props.aiiotType) return
  loading.value = true
  try {
    const [boundRes, availableRes] = await Promise.all([
      getAlgorithmServices({ AIIoTType: props.aiiotType }),
      getAvailableServices()
    ])

    if (availableRes.code === 0) {
      tableData.value = availableRes.data?.list || availableRes.data || []
    }

    if (boundRes.code === 0) {
      const boundList = boundRes.data?.list || boundRes.data || []
      selectedIds.value = boundList.map(s => Number(s.serviceId || s.id))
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
    const res = await bindAlgorithmServices({
      AIIoTType: Number(props.aiiotType),
      serviceIDs: selectedIds.value
    })
    if (res.code === 0) {
      message.success('关联服务保存成功')
      visible.value = false
      emit('success')
    }
  } finally {
    submitLoading.value = false
  }
}

watch(visible, (val) => {
  if (val) {
    selectedIds.value = []
    loadData()
  }
})
</script>

<template>
  <a-drawer
    v-model:open="visible"
    :title="`关联服务 — 算法 ${aiiotType || ''}`"
    :size="560"
    :mask="{ closable: false }"
    destroy-on-hidden
  >
    <a-table
      :data-source="tableData"
      :columns="columns"
      :loading="loading"
      :row-key="rowKey"
      bordered
      :pagination="false"
      :row-selection="{ type: 'checkbox', selectedRowKeys: selectedIds, onChange: handleSelectionChange }"
    />

    <a-empty v-if="!loading && tableData.length === 0" description="暂无可用服务" />

    <template #footer>
      <div class="drawer-footer">
        <a-button @click="visible = false"><template #icon><CloseOutlined /></template>取消</a-button>
        <a-button type="primary" :loading="submitLoading" @click="handleConfirm">
          <template #icon><CheckOutlined /></template>
          确认
        </a-button>
      </div>
    </template>
  </a-drawer>
</template>

<style scoped>
.descr-text {
  font-size: 13px;
  color: #909399;
}
.drawer-footer {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  padding-top: 12px;
}
</style>
