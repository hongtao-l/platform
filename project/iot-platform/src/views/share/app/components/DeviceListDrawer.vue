<script setup>
import { ref, watch, computed } from 'vue'
import { App } from 'antdv-next'
import { useClipboard } from '@vueuse/core'
import { getChildBatchDeviceList, exportChildBatchDevice } from '@/api/share/app.js'
import { saveAs } from '@/utils/download'
import { CopyOutlined, DownloadOutlined } from '@antdv-next/icons'

const { message } = App.useApp()

const props = defineProps({
  row: { type: Object, default: null },
})

const visible = defineModel({ type: Boolean, default: false })

const drawerTitle = computed(() => {
  const name = props.row?.companyName || ''
  return name ? `分润设备 - ${name}` : '分润设备'
})

const tableData = ref([])
const loading = ref(false)
const page = ref(1)
const pageSize = ref(10)
const total = ref(0)

async function loadList() {
  if (!props.row?.id) return
  loading.value = true
  try {
    const res = await getChildBatchDeviceList(props.row.id, {
      page: page.value,
      pageSize: pageSize.value,
    })
    if (res.code === 0) {
      tableData.value = res.data?.list || []
      total.value = res.data?.page?.totalCount || 0
    }
  } finally { loading.value = false }
}

// ── 表格自带分页 ──
const tablePagination = computed(() => ({
  current: page.value,
  pageSize: pageSize.value,
  total: total.value,
  showSizeChanger: true,
  showQuickJumper: true,
  showTotal: (t) => `共 ${t} 条`,
}))

function handleTableChange(pagination) {
  page.value = pagination.current || 1
  pageSize.value = pagination.pageSize || 10
  loadList()
}

const exporting = ref(false)

async function handleExport() {
  if (!props.row?.id) return
  exporting.value = true
  try {
    const res = await exportChildBatchDevice(props.row.id)
    saveAs(res, `分润设备_${props.row.companyName || ''}.xlsx`)
  } catch (res){
    console.log(res)
    message.error('导出失败')
  } finally { exporting.value = false }
}

const { copy } = useClipboard({ legacy: true })
function copyText(text) {
  copy(text).then(() => message.success('已复制'))
}

const columns = [
  { key: 'license', title: 'License', width: 280 },
  { key: 'activeStatus', title: '激活状态', width: 100, align: 'center' },
]

watch(visible, (val) => {
  if (val && props.row?.id) {
    page.value = 1
    loadList()
  }
})
</script>

<template>
  <a-drawer v-model:open="visible" :title="drawerTitle" :size="'50%'" destroy-on-hidden>
    <div class="flex items-center justify-between mb-12">
      <h4 class="font-600">设备列表（{{ total }} 台）</h4>
      <a-button size="small" :loading="exporting" @click="handleExport">
        <template #icon><DownloadOutlined /></template>导出
      </a-button>
    </div>

    <a-table :data-source="tableData" :columns="columns" bordered :loading="loading" row-key="license"
      :pagination="tablePagination"
      @change="handleTableChange">
      <template #bodyCell="{ column, record }">
        <!-- License -->
        <template v-if="column.key === 'license'">
          <div class="flex items-center gap-4">
            <span>{{ record.license || '—' }}</span>
            <CopyOutlined v-if="record.license" class="cursor-pointer color-#409eff" @click="copyText(record.license)" />
          </div>
        </template>
        <!-- 激活状态 -->
        <template v-else-if="column.key === 'activeStatus'">
          <a-tag :color="record.activeStatus === 1 ? 'success' : 'default'">
            {{ record.activeStatus === 1 ? '已激活' : '未激活' }}
          </a-tag>
        </template>
      </template>
    </a-table>
  </a-drawer>
</template>
