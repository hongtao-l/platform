<script setup>
import { ref, computed, watch } from 'vue'
import { App } from 'antdv-next'
import { SearchOutlined, CloseOutlined, CheckOutlined } from '@antdv-next/icons'
import {
  getCustomSaleSelectList,
  getCustomSaleCategoryTree,
  addCustomSalePackage,
} from '@/api/operation/customSale.js'
import { buildCategorySelectOptions, platformCostText } from '../helper.js'
import appPlatformCascader from '@/components/select/appPlatformCascader.vue'
import PriceCell from './PriceCell.vue'

const props = defineProps({
  entryId: { type: [String, Number], required: true },
  // 所属企业ID（供上架App树按企业加载）
  companyId: { type: String, default: '' },
})

const emit = defineEmits(['refresh'])

const { message } = App.useApp()

const visible = defineModel({ type: Boolean, default: false })

const keyword = ref('')
const list = ref([])
const loading = ref(false)
const submitting = ref(false)
const categoryOptions = ref([])

const selectedRowKeys = ref([])

const rowSelection = computed(() => ({
  type: 'checkbox',
  selectedRowKeys: selectedRowKeys.value,
  onChange: (keys) => {
    selectedRowKeys.value = keys
  },
}))

const releaseAreaOptions = [
  { label: '国内', value: 1 },
  { label: '海外', value: 2 },
]

const columns = [
  { title: '套餐信息', key: 'packageInfo', width: 200 },
  { title: '应用方向', key: 'applicationDirection', width: 90, align: 'center' },
  { title: '上架 App', key: 'appIds', width: 260 },
  { title: '售卖区域', key: 'releaseArea', width: 160 },
  { title: '归属分类', key: 'categoryId', width: 190 },
  { title: '国内售价', key: 'priceCny', width: 130 },
  { title: '海外售价', key: 'priceUsd', width: 170 },
  { title: '套餐底价', key: 'platformCost', width: 150 },
]

async function fetchList() {
  loading.value = true
  try {
    const res = await getCustomSaleSelectList({
      entryId: props.entryId,
      keyword: keyword.value || undefined,
    })
    if (res.code === 0) {
      list.value = (res.data?.list || []).map((item) => ({
        ...item,
        _cfg: { appIds: [], releaseArea: [], categoryId: 0 },
      }))
    }
  } finally {
    loading.value = false
  }
}

async function fetchCategoryOptions() {
  const res = await getCustomSaleCategoryTree({ entryId: props.entryId })
  if (res.code === 0) {
    categoryOptions.value = buildCategorySelectOptions(res.data?.list || [])
  }
}

function handleSearch() {
  fetchList()
}

function handleReset() {
  keyword.value = ''
  fetchList()
}

function getApplicationDirectionText(direction) {
  return { 1: '设备', 2: '用户' }[direction] ?? '-'
}

async function handleConfirm() {
  if (selectedRowKeys.value.length === 0) {
    message.warning('请先勾选要添加的套餐')
    return
  }
  const picked = list.value.filter((i) => selectedRowKeys.value.includes(i.packageId))
  const items = []
  for (const row of picked) {
    if (!row._cfg.appIds.length) {
      message.warning(`请为「${row.packageName}」设置上架App`)
      return
    }
    if (!row._cfg.releaseArea.length) {
      message.warning(`请为「${row.packageName}」选择售卖区域`)
      return
    }
    items.push({
      packageId: row.packageId,
      categoryId: row._cfg.categoryId || 0,
      releaseArea: row._cfg.releaseArea,
      appIds: row._cfg.appIds,
    })
  }

  submitting.value = true
  try {
    const res = await addCustomSalePackage({ entryId: props.entryId, items })
    if (res.code === 0) {
      message.success(`已添加 ${items.length} 个套餐`)
      visible.value = false
      emit('refresh')
    }
  } finally {
    submitting.value = false
  }
}

watch(visible, (val) => {
  if (val) {
    keyword.value = ''
    selectedRowKeys.value = []
    fetchList()
    fetchCategoryOptions()
  }
})
</script>

<template>
  <a-modal
    v-model:open="visible"
    title="添加套餐"
    :width="1200"
    :mask="{ closable: false }"
    destroy-on-hidden
  >
    <div class="filter-bar">
      <a-input
        v-model:value="keyword"
        placeholder="搜索套餐名称或套餐ID"
        allow-clear
        style="width: 260px"
        @press-enter="handleSearch"
      >
        <template #prefix><SearchOutlined /></template>
      </a-input>
      <a-space :size="8">
        <a-button type="primary" @click="handleSearch">
          <template #icon><SearchOutlined /></template>查询
        </a-button>
        <a-button @click="handleReset">重置</a-button>
      </a-space>
    </div>

    <a-table
      :data-source="list"
      :columns="columns"
      :loading="loading"
      :row-selection="rowSelection"
      row-key="packageId"
      bordered
      :scroll="{ x: 1400 }"
      :pagination="false"
    >
      <template #bodyCell="{ column, record }">
        <template v-if="column.key === 'packageInfo'">
          <div class="package-info">
            <div class="package-name">{{ record.packageName }}</div>
            <div class="package-id">{{ record.packageId }}</div>
          </div>
        </template>

        <template v-else-if="column.key === 'applicationDirection'">
          {{ getApplicationDirectionText(record.applicationDirection) }}
        </template>

        <template v-else-if="column.key === 'appIds'">
          <appPlatformCascader
            v-if="selectedRowKeys.includes(record.packageId)"
            v-model:identifier="record._cfg.appIds"
            :multiple="true"
            :company-id="companyId"
            :max-tag-count="2"
            placeholder="请选择上架App"
            style="width: 100%"
          />
          <span v-else class="tip-text">勾选后设置</span>
        </template>

        <template v-else-if="column.key === 'releaseArea'">
          <a-checkbox-group v-model:value="record._cfg.releaseArea" :options="releaseAreaOptions" />
        </template>

        <template v-else-if="column.key === 'categoryId'">
          <a-tree-select
            v-model:value="record._cfg.categoryId"
            :tree-data="categoryOptions"
            :field-names="{ label: 'title', value: 'value', children: 'children' }"
            placeholder="请选择归属分类"
            allow-clear
            tree-default-expand-all
            :dropdown-style="{ maxHeight: '280px', overflow: 'auto' }"
            style="width: 100%"
          />
        </template>

        <template v-else-if="column.key === 'priceCny'">
          <PriceCell :record="record" />
        </template>

        <template v-else-if="column.key === 'priceUsd'">
          <PriceCell :record="record" overseas />
        </template>

        <template v-else-if="column.key === 'platformCost'">
          <span>{{ platformCostText(record) }}</span>
        </template>
      </template>
    </a-table>

    <template #footer>
      <a-button @click="visible = false"><template #icon><CloseOutlined /></template>取消</a-button>
      <a-button type="primary" :loading="submitting" @click="handleConfirm">
        <template #icon><CheckOutlined /></template>确定添加
      </a-button>
    </template>
  </a-modal>
</template>

<style scoped>
.filter-bar {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
  margin-bottom: 12px;
  padding: 12px;
  background: #fafafa;
  border: 1px solid #f0f0f0;
  border-radius: 6px;
}

.package-info {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.package-name {
  font-weight: 600;
  color: #303133;
}

.package-id {
  font-size: 12px;
  color: #909399;
  font-family: 'Courier New', monospace;
}

.tip-text {
  display: inline-flex;
  align-items: center;
  height: 32px;
  font-size: 13px;
  color: #bfbfbf;
}
</style>
