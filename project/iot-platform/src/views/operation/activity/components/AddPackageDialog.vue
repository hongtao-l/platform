<script setup>
import { ref, computed, watch, reactive } from 'vue'
import { App } from 'antdv-next'
import { SearchOutlined, PlusOutlined, CloseOutlined } from '@antdv-next/icons'
import { getAvailablePackages, updateStrategyPackages, getActivityAppList } from '@/api/operation/activity.js'

const { message } = App.useApp()

const props = defineProps({
  strategyId: { type: Number, required: true },
  existingIds: { type: Array, default: () => [] }
})

const emit = defineEmits(['success'])
const visible = defineModel({ type: Boolean, default: false })

const loading = ref(false)
const tableData = ref([])
const pageNum = ref(1)
const pageSize = ref(10)
const total = ref(0)

// 跨页选择：存储已选 packageId（与 row-key 一致）
const selectedIds = ref([])

const filterForm = reactive({
  keyword: '',
  region: '',
  appId: ''
})

const appOptions = ref([])
const regionOptions = [
  { label: '全部区域', value: '' },
  { label: '国内', value: '1' },
  { label: '海外', value: '2' }
]

const columns = [
  { key: 'package', title: '套餐信息', width: 220 },
  { key: 'packageDirection', title: '应用方向', width: 80, dataIndex: 'packageDirection' },
  { key: 'packageType', title: '订阅类型', width: 100, dataIndex: 'packageType' },
  { key: 'packagePrice', title: '售价', width: 120, dataIndex: 'packagePrice' }
]

// 分页配置
const tablePagination = computed(() => ({
  current: pageNum.value,
  pageSize: pageSize.value,
  total: total.value,
  showSizeChanger: true,
  pageSizeOptions: ['10', '20', '50', '100'],
  showTotal: (t) => `共 ${t} 条`,
}))

// 分页变化回调（a-table @change 首参为 pager 对象）
function handleTableChange(pager) {
  if (pager.current !== pageNum.value) pageNum.value = pager.current
  if (pager.pageSize !== pageSize.value) pageSize.value = pager.pageSize
  fetchList()
}

// 行选择：受控数组与 row-key 一致，跨页保留选择
const rowSelection = computed(() => ({
  selectedRowKeys: selectedIds.value,
  preserveSelectedRowKeys: true,
  onChange: (keys) => {
    selectedIds.value = keys
  }
}))

async function fetchAppOptions() {
  const res = await getActivityAppList()
  if (res.code === 0) {
    appOptions.value = (res.data || []).map(a => ({ label: a.appName, value: a.appCode }))
  }
}

async function fetchList() {
  loading.value = true
  try {
    const res = await getAvailablePackages({
      strategyId: props.strategyId,
      keyword: filterForm.keyword || undefined,
      region: filterForm.region || undefined,
      appId: filterForm.appId || undefined,
      pageNum: pageNum.value,
      pageSize: pageSize.value
    })
    if (res.code === 0) {
      tableData.value = res.data?.list || []
      total.value = res.data?.total || 0
    }
  } catch {
    message.error('获取可选套餐失败')
  } finally { loading.value = false }
}

function handleSearch() {
  pageNum.value = 1
  fetchList()
}

async function handleConfirm() {
  if (selectedIds.value.length === 0) {
    message.warning('请至少选择一个套餐')
    return
  }
  // 合并已有 + 新选，去重，保持已有在前
  const allIds = [...new Set([...props.existingIds, ...selectedIds.value])]
  try {
    await updateStrategyPackages({ strategyId: props.strategyId, packageIds: allIds })
    message.success('添加成功')
    emit('success')
  } catch {
    message.error('添加失败')
  }
}

watch(visible, val => {
  if (val) {
    filterForm.keyword = ''
    filterForm.region = ''
    filterForm.appCode = ''
    pageNum.value = 1
    selectedIds.value = []
    fetchAppOptions()
    fetchList()
  }
})
</script>

<template>
  <a-modal v-model:open="visible" title="添加套餐" :width="1000" :mask="{ closable: false }" destroy-on-hidden>
    <a-form :model="filterForm" layout="inline">
      <a-form-item>
        <a-select v-model:value="filterForm.region" placeholder="全部区域" allow-clear :options="regionOptions" @change="handleSearch" style="width:120px" />
      </a-form-item>
      <a-form-item>
        <a-select v-model:value="filterForm.appId" placeholder="全部APP" allow-clear :options="appOptions" @change="handleSearch" style="width:180px" />
      </a-form-item>
      <a-form-item>
        <a-input v-model:value="filterForm.keyword" placeholder="搜索套餐名称或ID" allow-clear @keyup.enter="handleSearch" style="width:220px" />
      </a-form-item>
      <a-form-item>
        <a-button type="primary" @click="handleSearch"><template #icon><SearchOutlined /></template>查询</a-button>
      </a-form-item>
    </a-form>

    <a-table
      ref="tableRef"
      :data-source="tableData"
      :columns="columns"
      :loading="loading"
      :row-selection="rowSelection"
      bordered
      row-key="packageId"
      :scroll="{ y: 400 }"
      :pagination="tablePagination"
      @change="handleTableChange"
    >
      <template #bodyCell="{ column, record }">
        <template v-if="column.key === 'package'">
          <div>
            <div>{{ record.packageName }}</div>
            <div class="pkg-id">{{ record.packageId }}</div>
          </div>
        </template>
      </template>
    </a-table>

    <div class="sel-count">已选 {{ selectedIds.length }} 个套餐</div>

    <template #footer>
      <a-button @click="visible = false"><template #icon><CloseOutlined /></template>取消</a-button>
      <a-button type="primary" :loading="loading" @click="handleConfirm"><template #icon><PlusOutlined /></template>确定添加</a-button>
    </template>
  </a-modal>
</template>

<style scoped>
.pkg-id { font-size: 12px; color: #909399; }
.sel-count { margin-top: 12px; color: #303133; }
</style>
