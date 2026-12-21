<template>
  <hmContainer>
    <a-card :styles="{ body: { padding: '20px' } }">
      <div class="flex items-center justify-between mb-16">
        <span class="text-16 font-600">套餐转移</span>
        <a-button v-hasPermi="'package:transfer:add'" type="primary" @click="openTransferDrawer">
          <template #icon><SwapOutlined /></template>发起转移
        </a-button>
      </div>

      <!-- 搜索栏 -->
      <div class="mb-16">
        <a-space wrap>
            <a-select v-model:value="searchType" style="width: 120px"
              :options="[{ label: '原设备', value: 'source' }, { label: '目标设备', value: 'target' }]" />
          <a-space-compact>
            <a-select v-model:value="identifierType"  size="middle"
              :options="[{ label: 'License', value: 1 }, { label: '设备DID', value: 2 }]" />
            <a-input v-model:value="identifier" :placeholder="identifierType === 1 ? '请输入License' : '请输入设备DID'"
              allow-clear style="width: 260px" @keyup.enter="handleSearch" />
          </a-space-compact>
            <a-button type="primary" @click="handleSearch">
              <template #icon><SearchOutlined /></template>查询
            </a-button>
          <a-button @click="handleReset">
            <template #icon><ReloadOutlined /></template>重置
          </a-button>
        </a-space>
      </div>

      <!-- 表格 -->
      <a-table :data-source="tableData" :columns="columns" :loading="loading" bordered
        style="width: 100%" row-key="id" :scroll="{ x: 1400 }" :pagination="tablePagination"
        @change="handlePageChange">
        <template #bodyCell="{ column, record, index }">
          <template v-if="column.key === 'index'">
            {{ index + 1 }}
          </template>
          <template v-else-if="column.key === 'package'">
            <div class="font-500">{{ record.packageName }}</div>
            <div class="text-gray-400 text-12">ID: {{ record.packageId }}</div>
          </template>
          <template v-else-if="column.key === 'duration'">
            <div class="text-12">已使用（{{ record.serviceDurationUsed }}天）</div>
            <div class="text-12" :class="{ 'text-red-500': record.serviceDurationRemain <= 30 }">剩余（{{ record.serviceDurationRemain }}天）</div>
            <div class="text-12">到期（{{ record.serviceDurationExpire }}）</div>
          </template>
          <template v-else-if="column.key === 'source'">
            <div><span :class="{ 'font-600': record.sourceIdentifierType === 2 }">DID: {{ record.sourceDid }}</span><a-tag v-if="record.sourceIdentifierType === 2" color="default" class="ml-4">(查询)</a-tag></div>
            <div><span :class="{ 'font-600': record.sourceIdentifierType === 1 }">License: {{ record.sourceLicense }}</span><a-tag v-if="record.sourceIdentifierType === 1" color="default" class="ml-4">(查询)</a-tag></div>
          </template>
          <template v-else-if="column.key === 'target'">
            <div><span :class="{ 'font-600': record.targetIdentifierType === 2 }">DID: {{ record.targetDid }}</span><a-tag v-if="record.targetIdentifierType === 2" color="warning" class="ml-4">(输入)</a-tag></div>
            <div><span :class="{ 'font-600': record.targetIdentifierType === 1 }">License: {{ record.targetLicense }}</span><a-tag v-if="record.targetIdentifierType === 1" color="warning" class="ml-4">(输入)</a-tag></div>
          </template>
          <template v-else-if="column.key === 'sourceCompany'">
            <div class="font-500">{{ record.sourceCompanyName || '--' }}</div>
            <div v-if="record.sourceCompanyId" class="text-gray-400 text-12">ID: {{ record.sourceCompanyId }}</div>
          </template>
          <template v-else-if="column.key === 'targetCompany'">
            <div class="font-500">{{ record.targetCompanyName || '--' }}</div>
            <div v-if="record.targetCompanyId" class="text-gray-400 text-12">ID: {{ record.targetCompanyId }}</div>
          </template>
          <template v-else-if="column.key === 'updatedAt'">
            {{ record.createdAt ? new Date(record.createdAt * 1000).toLocaleString() : '-' }}
          </template>
        </template>
        <template #emptyText>
          <a-empty description="暂无转移记录" />
        </template>
      </a-table>
    </a-card>

    <TransferDrawer v-model:show="drawerVisible" @success="handleTransferSuccess" />
  </hmContainer>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { SearchOutlined, ReloadOutlined, SwapOutlined } from '@antdv-next/icons'
import { getTransferRecords } from '@/api/packages/packageTransfer.js'
import TransferDrawer from './components/TransferDrawer.vue'
import { useAppStore } from '@/stores/app.js'

const appStore = useAppStore()

const searchType = ref('source')
const identifierType = ref(1)
const identifier = ref('')
const loading = ref(false)
const tableData = ref([])
const currentPage = ref(1)
const pageSize = ref(10)
const total = ref(0)
const drawerVisible = ref(false)

async function getList() {
  loading.value = true
  try {
    const res = await getTransferRecords({ page: currentPage.value, pageSize: pageSize.value, searchType: searchType.value, identifierType: identifierType.value, identifier: identifier.value })
    if (res.code === 0) { tableData.value = res.data?.list || []; total.value = res.data?.page?.totalCount || 0 }
  } catch { /* ignore */ } finally { loading.value = false }
}
function handleSearch() { currentPage.value = 1; getList() }
function handleReset() { searchType.value = 'source'; identifierType.value = 1; identifier.value = ''; handleSearch() }
function openTransferDrawer() { drawerVisible.value = true }
function handleTransferSuccess() { drawerVisible.value = false; getList() }

const tablePagination = computed(() => ({
  current: currentPage.value,
  pageSize: pageSize.value,
  total: total.value,
  showSizeChanger: true,
  pageSizeOptions: ['10', '20', '50', '100'],
  showTotal: (t) => `共 ${t} 条`,
}))

// 分页变化回调（a-table @change 首参为 pager 对象）
function handlePageChange(pager) {
  currentPage.value = pager.current
  pageSize.value = pager.pageSize
  getList()
}

const columns = computed(() => {
  const list = [
    { title: '序号', key: 'index', width: 80, align: 'center' },
    { title: '套餐服务', key: 'package', width: 160 },
    { title: '服务时长', key: 'duration', width: 140 },
    { title: '原设备', key: 'source', width: 180 },
    { title: '关联订单号', key: 'orderId', dataIndex: 'orderId', width: 160 },
    { title: '目标设备', key: 'target', width: 180 },
    { title: '操作人', key: 'operatorName', dataIndex: 'operatorName', width: 130 },
    { title: '操作时间', key: 'updatedAt', width: 170 },
    { title: '原设备企业', key: 'sourceCompany', width: 230, ellipsis: true },
    { title: '目标设备企业', key: 'targetCompany', width: 230, ellipsis: true },
  ]
  // 企业端不显示企业列
  if (appStore.isCompany) {
    return list.filter(c => !['sourceCompany', 'targetCompany'].includes(c.key))
  }
  return list
})

onMounted(() => { getList() })
</script>
