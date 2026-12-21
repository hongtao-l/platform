<script setup>
import { ref, watch, computed } from 'vue'
import { App } from 'antdv-next'
import { useClipboard } from '@vueuse/core'
import dayjs from 'dayjs'
import {
  getDistributionDetail,
  getDistributionDeviceList,
  exportDistributionDevices,
} from '@/api/distribution/my.js'
import { CopyOutlined, DownloadOutlined } from '@antdv-next/icons'

const { message } = App.useApp()

const props = defineProps({
  /** 当前分销行数据，仅用于获取 id */
  row: { type: Object, default: null },
})

const visible = defineModel({ type: Boolean, default: false })

// ── 详情数据（从接口获取） ──
const detail = ref(null)
const detailLoading = ref(false)

// ── 分销方式：1-导入, 2-按生产订单 ──
const distributionTypeMap = { 1: '导入分销', 2: '按生产分销' }

// ── 摘要 items（:items 数组写法） ──
const summaryItems = computed(() => {
  const d = detail.value
  return [
    { key: 'batchNo', label: '分销批次', content: d?.distributionBatchNo || '—' },
    {
      key: 'distributionType',
      label: '分销方式',
      content: d?.distributionType != null ? distributionTypeMap[d.distributionType] || '—' : '—',
    },
    { key: 'produceOrder', label: '生产批次', content: d?.produceOrderName || '—' },
    { key: 'product', label: '产品信息', content: d?.productName || '—' },
    { key: 'subCompany', label: '分销下级', content: d?.subCompanyName || '—' },
    {
      key: 'deviceCount',
      label: '设备数量',
      content: d?.totalLicenseLimit != null ? `${d.totalLicenseLimit} 台` : '—',
    },
    { key: 'createdAt', label: '分销时间', content: formatTime(d?.createdAt) },
  ]
})

// ── 格式化时间戳（秒） ──
function formatTime(ts) {
  if (!ts) return '—'
  return dayjs.unix(ts).format('YYYY-MM-DD HH:mm:ss')
}

async function loadDetail() {
  if (!props.row?.id) return
  detailLoading.value = true
  try {
    const res = await getDistributionDetail(props.row.id)
    if (res.code === 0) {
      detail.value = res.data || null
    }
  } finally {
    detailLoading.value = false
  }
}

// ── 设备列表 ──
const tableData = ref([])
const loading = ref(false)
const page = ref(1)
const pageSize = ref(10)
const total = ref(0)

// a-table 内置分页（skill：pagination 只做配置，翻页走 a-table @change）
const tablePagination = computed(() => ({
  current: page.value,
  pageSize: pageSize.value,
  total: total.value,
  showSizeChanger: true,
  showQuickJumper: true,
  showTotal: (t) => `共 ${t} 条`,
}))

async function getDeviceList() {
  if (!props.row?.id) return
  loading.value = true
  try {
    const params = {
      distributionRelationId: props.row.id,
      page: page.value,
      pageSize: pageSize.value,
    }
    const res = await getDistributionDeviceList(params)
    if (res.code === 0) {
      tableData.value = res.data?.list || []
      total.value = res.data?.page?.totalCount || 0
    }
  } finally {
    loading.value = false
  }
}

// 分页变化回调（script 中定义，避免模板内联赋值解包后的值不生效）
function handlePageChange(pager) {
  page.value = pager.current
  pageSize.value = pager.pageSize
  getDeviceList()
}

// ── 导出 ──
const exporting = ref(false)

async function handleExport() {
  if (!props.row?.id) return
  exporting.value = true
  try {
    const res = await exportDistributionDevices(props.row.id)
    window.open(res.data)
  } catch {
    // handled by request interceptor
  } finally {
    exporting.value = false
  }
}

// ── 复制 ──
const { copy: clipboardCopy } = useClipboard()
function copyText(text) {
  clipboardCopy(text).then(() => {
    message.success('已复制')
  })
}

// 设备表格列
const columns = [
  {
    title: 'License', key: 'license', width: 240,
  },
  {
    title: '设备状态', key: 'activeStatus', width: 120, align: 'center',
  },
]

// 打开时加载详情 + 设备列表
watch(visible, (val) => {
  if (val && props.row) {
    detail.value = null
    page.value = 1
    loadDetail()
    getDeviceList()
  }
})
</script>

<template>
  <a-drawer v-model:open="visible" title="分销明细" :size="880" destroy-on-hidden>
    <div v-if="detailLoading" class="text-center py-40">
      <a-spin />
    </div>
    <template v-else>
      <template v-if="detail">
        <!-- 分销摘要信息 -->
        <a-descriptions :items="summaryItems" :column="1" bordered class="mb-20" size="small">
          <template #contentRender="{ item }">
            <template v-if="item.key === 'distributionType'">
              <a-tag :color="detail.distributionType === 1 ? 'warning' : 'blue'">
                {{ distributionTypeMap[detail.distributionType] || '—' }}
              </a-tag>
            </template>
            <template v-else-if="item.key === 'produceOrder'">
              {{ detail.produceOrderName || '—' }}
              <span v-if="detail.produceOrderId" class="color-#999">（{{ detail.produceOrderId }}）</span>
            </template>
            <template v-else-if="item.key === 'product'">
              {{ detail.productName || '—' }}
              <span v-if="detail.productId" class="color-#999">（{{ detail.productId }}）</span>
            </template>
            <template v-else-if="item.key === 'subCompany'">
              {{ detail.subCompanyName || '—' }}
              <span v-if="detail.subCompanyId" class="color-#999">（{{ detail.subCompanyId }}）</span>
            </template>
            <template v-else-if="item.key === 'deviceCount'">
              <span class="font-600">
                {{ detail.totalLicenseLimit != null ? `${detail.totalLicenseLimit} 台` : '—' }}
              </span>
            </template>
          </template>
        </a-descriptions>
      </template>

      <!-- 设备列表标题 + 导出 -->
      <div class="flex items-center justify-between mb-12">
        <h4 class="font-600">设备列表</h4>
        <a-button @click="handleExport" :loading="exporting">
          <template #icon><DownloadOutlined /></template>导出
        </a-button>
      </div>

      <!-- 设备表格 -->
      <a-table :data-source="tableData" :columns="columns" :loading="loading" bordered size="small"
        row-key="license" @change="handlePageChange"
        :pagination="tablePagination">
        <template #bodyCell="{ column, record }">
          <!-- License -->
          <template v-if="column.key === 'license'">
            <div class="flex items-center gap-4">
              <span>{{ record.license || '—' }}</span>
              <CopyOutlined v-if="record.license" class="cursor-pointer color-#409eff" @click="copyText(record.license)" />
            </div>
          </template>

          <!-- 设备状态 -->
          <template v-else-if="column.key === 'activeStatus'">
            <a-tag v-if="record.activeStatus === 1" color="success">已激活</a-tag>
            <a-tag v-else color="default">未激活</a-tag>
          </template>
        </template>
      </a-table>
    </template>
  </a-drawer>
</template>
