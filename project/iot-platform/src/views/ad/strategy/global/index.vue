<template>
  <hmContainer>
    <div class="ad-strategy-global-page">
      <div class="toolbar">
        <a-input v-model:value="keyword" placeholder="按策略名称/ID搜索" allow-clear style="width: 260px" @press-enter="getList" @change="onKeywordChange" />
        <a-button type="primary" @click="getList">查询</a-button>
        <div class="toolbar-spacer"></div>
        <a-button @click="handleDefaultStrategy">默认策略</a-button>
        <a-button v-hasPermi="'ad:strategy:add'" type="primary" @click="handleAdd">+ 添加策略</a-button>
      </div>

      <a-table
        :data-source="tableData"
        :loading="loading"
        :columns="columns"
        row-key="id"
        bordered
        :scroll="{ x: 900 }"
        :pagination="tablePagination"
        @change="handleTableChange"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'strategyName'">{{ record.strategyName }}</template>
          <template v-else-if="column.key === 'appScope'">
            <template v-if="!(record.appLabels || []).length">-</template>
            <div v-else>
              <div v-for="(label, i) in record.appLabels" :key="i" class="app-line">{{ label }}</div>
            </div>
          </template>
          <template v-else-if="column.key === 'segmentConfig'">
            <template v-if="!segmentConfigLines(record).length">-</template>
            <a-tooltip v-else :mouse-enter-delay="0.2">
              <template #title>
                <div v-for="(line, i) in segmentConfigLines(record)" :key="i">{{ line }}</div>
              </template>
              <div>
                <div v-for="(line, i) in segmentConfigLines(record).slice(0, 3)" :key="i" class="slot-line">{{ line }}</div>
                <div v-if="segmentConfigLines(record).length > 3" class="slot-more">共 {{ segmentConfigLines(record).length }} 条分群配置</div>
              </div>
            </a-tooltip>
          </template>
          <template v-else-if="column.key === 'segmentCount'">{{ record.segmentCount }}</template>
          <template v-else-if="column.key === 'action'">
            <a-space :size="4">
              <a-button v-hasPermi="'ad:strategy:edit'" type="link" class="p-0" @click="handleEdit(record)">编辑</a-button>
              <a-button v-hasPermi="'ad:strategy:delete'" type="link" danger class="p-0" @click="handleDelete(record)">删除</a-button>
            </a-space>
          </template>
        </template>
      </a-table>

      <a-empty v-if="!loading && tableData.length === 0" description="暂无广告策略，点击上方按钮创建" />
    </div>

    <StrategyFormDrawer ref="formRef" @success="getList" />
    <DefaultStrategyDrawer ref="defaultStrategyRef" />
  </hmContainer>
</template>

<script setup>
import { ref, computed, onMounted } from "vue"
import { App } from "antdv-next"
import hmContainer from "@/layouts/hmContainer.vue"
import { listAdStrategy, deleteAdStrategy } from "@/api/ad/strategy.js"
import StrategyFormDrawer from "./components/StrategyFormDrawer.vue"
import DefaultStrategyDrawer from "./components/DefaultStrategyDrawer.vue"

const { message, modal } = App.useApp()

const slotTypeMap = { 1: "开屏", 2: "冷启插屏", 3: "Banner", 4: "原生", 5: "激励视频", 6: "热启插屏" }

function slotLabel(sc) {
  const typeName = slotTypeMap[sc.slotType] || `类型${sc.slotType}`
  return `${typeName}(${sc.slotName || sc.slotId || '-'})`
}

// 将 slot_configs（纯分群维度）扁平化为「分群 · 广告位」文本列表
function segmentConfigLines(row) {
  const groups = row.slotConfigs || []
  const lines = []
  for (const g of groups) {
    const seg = g.segmentName || g.segmentCode
    for (const sc of g.slots || []) {
      lines.push(`${seg} · ${slotLabel(sc)}`)
    }
  }
  return lines
}

const keyword = ref("")
const page = ref(1)
const pageSize = ref(10)
const total = ref(0)
const loading = ref(false)
const tableData = ref([])
const formRef = ref(null)
const defaultStrategyRef = ref(null)

const columns = [
  { title: '策略名称', key: 'strategyName', width: 180 },
  { title: '策略ID', dataIndex: 'strategyId', key: 'strategyId', width: 140 },
  { title: '关联App', key: 'appScope', width: 200 },
  { title: '分群配置', key: 'segmentConfig', width: 260 },
  { title: '分群数', key: 'segmentCount', width: 90 },
  { title: '操作', key: 'action', fixed: 'right', width: 130 },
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

function handleTableChange(pager) {
  if (pager.current !== page.value) page.value = pager.current
  if (pager.pageSize !== pageSize.value) pageSize.value = pager.pageSize
  getList()
}

function onKeywordChange() {
  page.value = 1
}

async function getList() {
  loading.value = true
  try {
    const res = await listAdStrategy({ keyword: keyword.value, page: page.value, pageSize: pageSize.value })
    tableData.value = res.data?.list || []
    total.value = res.data?.page?.totalCount || 0
  } finally { loading.value = false }
}

function handleAdd() { formRef.value?.open() }
function handleEdit(row) { formRef.value?.open(row) }
function handleDefaultStrategy() { defaultStrategyRef.value?.open() }

function handleDelete(row) {
  modal.confirm({
    title: "提示",
    content: "删除后，关联的 App 将不再命中该策略，确认删除？",
    okType: "danger",
    onOk: async () => {
      const res = await deleteAdStrategy({ id: row.id })
      if (res.code !== 0 && res.code !== 200) return
      message.success("已删除")
      getList()
    },
  })
}

onMounted(getList)
</script>

<style scoped>
.mb-16 { margin-bottom: 16px; }
.toolbar { display: flex; gap: 12px; margin-bottom: 16px; align-items: center; }
.toolbar-spacer { flex: 1; }
.ml-8 { margin-left: 8px; }
.mr-4 { margin-right: 4px; }
.mr-8 { margin-right: 8px; }
.p-0 { padding: 0; }
.slot-line { font-size: 13px; color: #606266; line-height: 1.6; }
.app-line { font-size: 13px; color: #606266; line-height: 1.6; white-space: nowrap; }
.slot-more { font-size: 12px; color: #909399; margin-top: 2px; }
</style>
