<script setup>
import { ref, watch, computed } from 'vue'
import { App } from 'antdv-next'
import { useClipboard } from '@vueuse/core'
import { getShareDeviceList, exportShareDeviceList } from '@/api/share/again.js'
import { DownloadOutlined, CopyOutlined } from '@antdv-next/icons'

const { message } = App.useApp()

const props = defineProps({
  /** 子批次行数据 */
  row: { type: Object, default: null },
})

const visible = defineModel({ type: Boolean, default: false })

const drawerTitle = computed(() => {
  if (!props.row) return '分销分润设备'
  return `分销分润设备 - ${props.row.batchNo || '—'}`
})

// ── 批次摘要 items（:items 数组写法） ──
const summaryItems = computed(() => [
  { key: 'batchNo', label: '分润批次', content: props.row?.batchNo || '—' },
  {
    key: 'company',
    label: '分润下级',
    content: props.row?.lowerCompanyName || '—',
  },
  {
    key: 'shareRate',
    label: '分出比例',
    content: props.row?.shareRate != null ? `${props.row.shareRate}%` : '—',
  },
  {
    key: 'deviceCount',
    label: '分润设备数',
    content: props.row?.deviceCount != null ? `${props.row.deviceCount} 台` : '—',
  },
  { key: 'relatedBatchNo', label: '关联分销批次', content: props.row?.parentBatchNo || props.row?.relatedBatchNo || '—' },
])

// ── 设备列表 ──
const tableData = ref([])
const loading = ref(false)
const page = ref(1)
const pageSize = ref(10)
const total = ref(0)

// a-table 内置分页（后端分页：dataSource 为当前页数据，total 来自接口）
const tablePagination = computed(() => ({
  current: page.value,
  pageSize: pageSize.value,
  total: total.value,
  showSizeChanger: true,
  pageSizeOptions: ['10', '20', '50', '100'],
  showTotal: (t) => `共 ${t} 条`,
}))

// ── 表格分页 ──
function handlePageChange(pager) {
  if (pager.current === page.value && pager.pageSize === pageSize.value) return
  page.value = pager.current || 1
  pageSize.value = pager.pageSize || 10
  getList()
}

const columns = [
  { key: 'license', title: 'License', width: 280 },
  { key: 'activeStatus', title: '激活状态', width: 120, align: 'center' },
]

async function getList() {
  if (!props.row) return
  loading.value = true
  try {
    const params = {
      batchNo: props.row.batchNo,
      page: page.value,
      pageSize: pageSize.value,
    }
    const res = await getShareDeviceList(params)
    if (res.code === 0) {
      tableData.value = res.data?.list || []
      total.value = res.data?.page?.totalCount || 0
    }
  } finally {
    loading.value = false
  }
}

// ── 导出 ──
const exporting = ref(false)

async function handleExport() {
  if (!props.row) return
  exporting.value = true
  try {
    const res = await exportShareDeviceList({ batchNo: props.row.batchNo })
    if (res instanceof Blob) {
      const url = URL.createObjectURL(res)
      const a = document.createElement('a')
      a.href = url
      a.download = `分销分润设备_${props.row.batchNo || ''}.xlsx`
      a.click()
      URL.revokeObjectURL(url)
    }
  } catch {
    // handled by request interceptor
  } finally {
    exporting.value = false
  }
}

// ── 复制 ──
const { copy: clipboardCopy } = useClipboard({ legacy: true })
function copyText(text) {
  clipboardCopy(text).then(() => {
    message.success('已复制')
  })
}

// 打开时加载数据
watch(visible, (val) => {
  if (val && props.row) {
    page.value = 1
    getList()
  }
})
</script>

<template>
  <a-drawer v-model:open="visible" :title="drawerTitle" :size="'50%'" destroy-on-hidden>
    <template v-if="row">
      <!-- 批次摘要信息 -->
      <a-descriptions :items="summaryItems" :column="2" bordered class="mb-20">
        <template #contentRender="{ item }">
          <template v-if="item.key === 'company'">
            {{ row.lowerCompanyName || '—' }}
            <span v-if="row.lowerCompanyId" class="color-#999">（{{ row.lowerCompanyId }}）</span>
          </template>
          <template v-else-if="item.key === 'shareRate'">
            <span class="color-#409eff">{{ row.shareRate != null ? `${row.shareRate}%` : '—' }}</span>
          </template>
          <template v-else-if="item.key === 'deviceCount'">
            <span class="font-600">{{ row.deviceCount != null ? `${row.deviceCount} 台` : '—' }}</span>
          </template>
        </template>
      </a-descriptions>

      <!-- 设备列表 -->
      <div class="flex items-center justify-between mb-16">
        <h4 class="font-600">设备列表</h4>
        <a-button @click="handleExport" :loading="exporting">
          <template #icon><DownloadOutlined /></template>导出
        </a-button>
      </div>

      <a-table :data-source="tableData" :columns="columns" :loading="loading" bordered row-key="id"
        :pagination="tablePagination" @change="handlePageChange">
        <template #bodyCell="{ column, record: device }">
          <!-- License -->
          <template v-if="column.key === 'license'">
            <div class="flex items-center gap-4">
              <span>{{ device.license || '—' }}</span>
              <CopyOutlined v-if="device.license" class="cursor-pointer color-#409eff"
                @click="copyText(device.license)" />
            </div>
          </template>
          <!-- 激活状态 -->
          <template v-else-if="column.key === 'activeStatus'">
            <a-tag v-if="device.activated || device.status === 'activated'" color="success">已激活</a-tag>
            <a-tag v-else color="default">未激活</a-tag>
          </template>
        </template>
      </a-table>
    </template>
  </a-drawer>
</template>

<style scoped>
</style>
