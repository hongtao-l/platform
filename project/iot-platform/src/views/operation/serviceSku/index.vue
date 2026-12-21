<script setup>
import { ref, computed } from 'vue'
import { App } from 'antdv-next'
import { PlusOutlined, SearchOutlined, ReloadOutlined, EditOutlined, CopyOutlined } from '@antdv-next/icons'
import { getServiceSkuList, updateServiceSkuOpenStatus } from '@/api/serviceMall.js'
import { getPackageServices } from '@/api/packages/packageService.js'
import { fmtUnix } from '@/utils/index.js'
import ServiceSkuDrawer from './components/ServiceSkuDrawer.vue'

const { message } = App.useApp()

const loading = ref(false)
const tableData = ref([])
const page = ref(1)
const pageSize = ref(10)
const total = ref(0)

const keywordType = ref('name')
const searchForm = ref({
  keyword: '',
  serviceTypeId: '',
  isOpenToEnterprise: 0,
})
const serviceTypeOptions = ref([])

const drawerShow = ref(false)
const drawerEditData = ref(null)

const openStatusOptions = [
  { label: '全部', value: 0 },
  { label: '已开放', value: 1 },
  { label: '未开放', value: 2 },
]

async function loadServiceTypes() {
  try {
    const res = await getPackageServices()
    if (res.code === 0) {
      const list = res.data?.list || res.data || []
      serviceTypeOptions.value = (Array.isArray(list) ? list : []).map(s => ({
        label: s.serviceName,
        value: String(s.serviceId),
      }))
    }
  } catch { /* ignore */ }
}

async function getList() {
  loading.value = true
  try {
    const params = { page: page.value, pageSize: pageSize.value }
    if (searchForm.value.keyword) {
      params.keyword = searchForm.value.keyword
      params.keywordType = keywordType.value
    }
    if (searchForm.value.serviceTypeId) params.serviceTypeId = searchForm.value.serviceTypeId
    if (searchForm.value.isOpenToEnterprise) params.isOpenToEnterprise = searchForm.value.isOpenToEnterprise
    const res = await getServiceSkuList(params)
    if (res.code === 0) {
      tableData.value = res.data?.list || []
      total.value = res.data?.page?.totalCount || 0
    }
  } catch { /* ignore */ } finally {
    loading.value = false
  }
}

function handleSearch() {
  page.value = 1
  getList()
}

function handleReset() {
  keywordType.value = 'name'
  searchForm.value = { keyword: '', serviceTypeId: '', isOpenToEnterprise: 0 }
  handleSearch()
}

function openCreate() {
  drawerEditData.value = null
  drawerShow.value = true
}

function openEdit(row) {
  if (row.locked) return
  drawerEditData.value = { ...row }
  drawerShow.value = true
}

function handleDrawerSuccess() {
  getList()
}

async function handleToggleOpen(row, checked) {
  try {
    const res = await updateServiceSkuOpenStatus({ id: row.id, isOpenToEnterprise: checked ? 1 : 0 })
    if (res.code === 0) {
      message.success(checked ? '已开放' : '已关闭开放')
      getList()
    }
  } catch {
    getList()
  }
}

function copyText(text) {
  navigator.clipboard?.writeText(text).then(() => message.success('已复制')).catch(() => message.warning('复制失败'))
}

function formatMoney(fen) {
  return ((Number(fen) || 0) / 100).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

const tablePagination = computed(() => ({
  current: page.value,
  pageSize: pageSize.value,
  total: total.value,
  showSizeChanger: true,
  pageSizeOptions: ['10', '20', '50', '100'],
  showTotal: (t) => `共 ${t} 条`,
}))

function handleTableChange(pager) {
  page.value = pager.current
  pageSize.value = pager.pageSize
  getList()
}

const columns = [
  { title: '服务 SKU', key: 'sku', width: 220 },
  { title: '服务类型', key: 'serviceType', width: 140 },
  { title: '应用方向', key: 'applicationDirection', width: 110, align: 'center' },
  { title: '每日单价', key: 'dailyPrice', width: 150 },
  { title: '单月底价', key: 'monthBasePrice', width: 150 },
  { title: 'SDK 版本', key: 'sdkVersion', width: 130 },
  { title: '对企业开放', key: 'isOpenToEnterprise', width: 120, align: 'center' },
  { title: '最后更新时间', key: 'updatedAt', width: 170 },
  { title: '操作', key: 'action', width: 100, align: 'center', fixed: 'right' },
]

loadServiceTypes()
getList()
</script>

<template>
  <hmContainer>
    <a-card variant="borderless">
      <div class="flex items-center justify-between mb-16">
        <div class="text-18 font-600">服务 SKU</div>
        <a-button v-hasPermi="'operation:serviceSku:add'" type="primary" @click="openCreate">
          <template #icon><PlusOutlined /></template>新增服务 SKU
        </a-button>
      </div>

      <a-alert type="info" show-icon :closable="false" class="mb-16"
        message="服务 SKU 供《服务商城》调用售卖；平台成本 = 每日单价 × 开通天数（跨月不影响）。商城订单到达后该 SKU 自动锁定，不可再编辑。" />

      <a-form layout="inline" class="mb-16 flex-wrap" @submit.prevent>
        <a-form-item>
          <a-space-compact>
            <a-select v-model:value="keywordType" style="width: 110px"
              :options="[{ label: '名称', value: 'name' }, { label: 'SKU ID', value: 'id' }]" />
            <a-input v-model:value="searchForm.keyword" placeholder="请输入关键字" allow-clear style="width: 240px" />
          </a-space-compact>
        </a-form-item>
        <a-form-item>
          <a-select v-model:value="searchForm.serviceTypeId" placeholder="服务类型" allow-clear show-search
            option-filter-prop="label" style="width: 200px" :options="serviceTypeOptions" />
        </a-form-item>
        <a-form-item>
          <a-select v-model:value="searchForm.isOpenToEnterprise" style="width: 140px" :options="openStatusOptions" />
        </a-form-item>
        <a-form-item>
          <a-space size="small">
            <a-button type="primary" @click="handleSearch">
              <template #icon><SearchOutlined /></template>查询
            </a-button>
            <a-button @click="handleReset">
              <template #icon><ReloadOutlined /></template>重置
            </a-button>
          </a-space>
        </a-form-item>
      </a-form>

      <a-table :data-source="tableData" :loading="loading" bordered :columns="columns" row-key="id"
        :pagination="tablePagination" :scroll="{ x: 1350 }" @change="handleTableChange">
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'sku'">
            <div class="flex items-center gap-4">
              <span class="font-500">{{ record.name }}</span>
              <span v-if="record.locked" class="text-12" style="color: #fa8c16;">已锁定</span>
            </div>
            <div class="text-12 color-#999 flex items-center gap-4">
              <span class="font-mono">{{ record.id }}</span>
              <CopyOutlined class="cursor-pointer" @click="copyText(record.id)" />
            </div>
          </template>
          <template v-else-if="column.key === 'serviceType'">
            <a-tag color="blue">{{ record.serviceTypeName || record.serviceTypeId }}</a-tag>
          </template>
          <template v-else-if="column.key === 'applicationDirection'">
            {{ record.applicationDirection === 1 ? '设备套餐' : '用户套餐' }}
          </template>
          <template v-else-if="column.key === 'dailyPrice'">
            <div>¥{{ formatMoney(record.dailyPriceCny) }}/天</div>
            <div>${{ formatMoney(record.dailyPriceUsd) }}/天</div>
          </template>
          <template v-else-if="column.key === 'monthBasePrice'">
            <div class="color-#999">¥{{ formatMoney(record.monthBasePriceCny) }}</div>
            <div class="color-#999">${{ formatMoney(record.monthBasePriceUsd) }}</div>
          </template>
          <template v-else-if="column.key === 'sdkVersion'">
            <span v-if="record.sdkVersionLimit !== 2">无限制</span>
            <span v-else>
              {{ record.sdkVersionStart || 0 }} ~ {{ record.sdkVersionEnd || '不限' }}
            </span>
          </template>
          <template v-else-if="column.key === 'isOpenToEnterprise'">
            <a-tooltip :title="record.locked ? '已被商城订单或开通记录引用，不可修改' : ''">
              <a-switch :checked="record.isOpenToEnterprise === 1" :disabled="record.locked === 1"
                @change="(checked) => handleToggleOpen(record, checked)" />
            </a-tooltip>
          </template>
          <template v-else-if="column.key === 'updatedAt'">
            {{ fmtUnix(record.updatedAt) }}
          </template>
          <template v-else-if="column.key === 'action'">
            <a-tooltip :title="record.locked ? '已被商城订单或开通记录引用，不可编辑' : ''">
              <a-button v-hasPermi="'operation:serviceSku:edit'" type="link" size="small" class="p-0" :disabled="record.locked === 1"
                @click="openEdit(record)">
                <template #icon><EditOutlined /></template>编辑
              </a-button>
            </a-tooltip>
          </template>
        </template>
      </a-table>
    </a-card>

    <ServiceSkuDrawer v-model:show="drawerShow" :edit-data="drawerEditData" @success="handleDrawerSuccess" />
  </hmContainer>
</template>
