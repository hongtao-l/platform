<template>
  <hmContainer>
    <div class="ad-delivery-page">
      <a-alert type="info" :closable="false" show-icon class="mb-16"
        title="广告投放总览：查看所有用户分群命中的广告策略。" />
      <a-table :data-source="tableData" :loading="loading"
        bordered :columns="columns" row-key="segmentCode" :scroll="{ x: 620 }" :pagination="tablePagination"
        @change="handleTableChange">
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'action'">
            <a-button type="link" size="small" class="p-0" @click="showStrategies(record)">
              <template #icon><EyeOutlined /></template>查看策略
            </a-button>
          </template>
        </template>
      </a-table>
      <a-modal v-model:open="strategyDialogVisible" title="命中策略详情" :width="700"
        :mask="{ closable: false }" destroy-on-hidden>
        <a-table :data-source="strategyDetails" bordered :columns="strategyColumns"
          row-key="strategyId" :pagination="false" :scroll="{ x: 620 }" />
      </a-modal>
    </div>
  </hmContainer>
</template>
<script setup>
import { ref, onMounted, computed } from "vue"
import hmContainer from "@/layouts/hmContainer.vue"
import { EyeOutlined } from "@antdv-next/icons"
import { listAdDelivery, getAdDeliveryStrategies } from "@/api/ad/delivery.js"

const loading = ref(false)
const tableData = ref([])
const page = ref(1)
const pageSize = ref(10)
const total = ref(0)
const strategyDialogVisible = ref(false)
const strategyDetails = ref([])

async function getList() {
  loading.value = true
  try {
    const res = await listAdDelivery({ page: page.value, pageSize: pageSize.value })
    tableData.value = res.data?.list || []
    total.value = res.data?.page?.total || 0
  } finally {
    loading.value = false
  }
}

async function showStrategies(row) {
  const res = await getAdDeliveryStrategies({ segmentCode: row.segmentCode })
  strategyDetails.value = res.data || []
  strategyDialogVisible.value = true
}

onMounted(getList)

const columns = [
  { title: '分群编码', dataIndex: 'segmentCode', key: 'segmentCode', width: 160 },
  { title: '分群名称', dataIndex: 'segmentName', key: 'segmentName', width: 160 },
  { title: '命中策略', dataIndex: 'strategyCount', key: 'strategyCount', width: 100 },
  { title: '操作', key: 'action', width: 120 },
]

const strategyColumns = [
  { title: '策略名称', dataIndex: 'strategyName', key: 'strategyName', width: 260 },
  { title: '策略ID', dataIndex: 'strategyId', key: 'strategyId', width: 180 },
  { title: '冷却(秒)', dataIndex: 'globalCooldown', key: 'globalCooldown', width: 120 },
]

// a-table 内置分页（skill：pagination 只做配置，翻页走 a-table @change）
const tablePagination = computed(() => ({
  current: page.value,
  pageSize: pageSize.value,
  total: total.value,
  showSizeChanger: true,
  pageSizeOptions: ['10', '20', '50', '100'],
  showTotal: (t) => `共 ${t} 条`,
}))

// 分页/排序变化回调（skill：@change 首参为 pager 对象）
function handleTableChange(pager) {
  if (pager.current !== page.value) page.value = pager.current
  if (pager.pageSize !== pageSize.value) pageSize.value = pager.pageSize
  getList()
}
</script>
