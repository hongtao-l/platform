<template>
  <hmContainer>
    <div class="ad-slot-global-page">
      <template v-if="!sourceVisible">
        <div class="toolbar">
          <a-input v-model:value="keyword" placeholder="按广告位名称/ID搜索" allow-clear style="width: 260px" @press-enter="getList" @change="onKeywordChange" />
          <a-button type="primary" @click="getList">查询</a-button>
          <a-button v-hasPermi="'ad:slot:add'" type="primary" @click="handleAdd">+ 添加广告位</a-button>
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
            <template v-if="column.key === 'slotId'">
              <a-tooltip :title="record.slotId">
                <a-button type="link" class="p-0 slot-id-cell" @click="copySlotId(record.slotId)">{{ record.slotId }}</a-button>
              </a-tooltip>
            </template>
            <template v-else-if="column.key === 'slotType'">
              <a-tag color="default">{{ slotTypeMap[record.slotType] || '-' }}</a-tag>
            </template>
            <template v-else-if="column.key === 'createdAt'">{{ fmtTime(record.createdAt) }}</template>
            <template v-else-if="column.key === 'action'">
              <a-button type="link" class="p-0 mr-8" @click="handleSource(record)">广告源配置</a-button>
              <a-button v-hasPermi="'ad:slot:edit'" type="link" class="p-0 mr-8" @click="handleEdit(record)">编辑</a-button>
              <a-button v-hasPermi="'ad:slot:delete'" type="link" danger class="p-0" @click="handleDelete(record)">删除</a-button>
            </template>
          </template>
        </a-table>

        <a-empty v-if="!loading && tableData.length === 0" description="暂无广告位，点击上方按钮添加" />
      </template>

      <template v-else>
        <SourceListView :slot="currentSlot" @back="backToList" @success="onFormSaved" />
      </template>
    </div>

    <SlotFormDrawer ref="slotFormRef" @success="onFormSaved" />
  </hmContainer>
</template>

<script setup>
import { ref, computed, onMounted } from "vue"
import dayjs from "dayjs"
import { App } from "antdv-next"
import hmContainer from "@/layouts/hmContainer.vue"
import { listAdSlot, deleteAdSlot } from "@/api/ad/slot.js"
import SlotFormDrawer from "./components/SlotFormDrawer.vue"
import SourceListView from "./components/SourceListView.vue"

const { message, modal } = App.useApp()

const slotTypeMap = { 1: "开屏", 2: "冷启插屏", 3: "Banner", 4: "原生", 5: "激励视频", 6: "热启插屏" }

function fmtTime(ts) {
  if (!ts) return '-'
  return dayjs.unix(ts).format('YYYY-MM-DD HH:mm:ss')
}

const keyword = ref("")
const page = ref(1)
const pageSize = ref(10)
const total = ref(0)
const loading = ref(false)
const tableData = ref([])
const slotFormRef = ref(null)

const sourceVisible = ref(false)
const currentSlot = ref(null)

const columns = [
  { title: '广告位名称', dataIndex: 'slotName', key: 'slotName', width: 160 },
  { title: '广告位ID', key: 'slotId', width: 160 },
  { title: '广告类型', key: 'slotType', width: 110 },
  { title: '广告源数量', dataIndex: 'sourceCount', key: 'sourceCount', width: 110 },
  { title: '创建时间', key: 'createdAt', width: 170 },
  { title: '操作', key: 'action', fixed: 'right', width: 230 },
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
    const res = await listAdSlot({ keyword: keyword.value, page: page.value, pageSize: pageSize.value })
    tableData.value = res.data?.list || []
    total.value = res.data?.page?.totalCount || 0
  } finally { loading.value = false }
}

function copySlotId(slotId) {
  if (!slotId) return
  navigator.clipboard?.writeText(slotId).then(() => message.success("已复制")).catch(() => message.warning("复制失败"))
}

function handleAdd() { slotFormRef.value?.open() }
function handleEdit(row) { slotFormRef.value?.open(row) }

function handleDelete(row) {
  modal.confirm({
    title: "提示",
    content: "确认删除该广告位？",
    okType: "danger",
    onOk: async () => {
      const res = await deleteAdSlot({ id: row.id })
      if (res.code !== 0 && res.code !== 200) return
      message.success("已删除")
      getList()
    },
  })
}

function handleSource(row) {
  currentSlot.value = row
  sourceVisible.value = true
}

function backToList() {
  sourceVisible.value = false
  currentSlot.value = null
  getList()
}

function onFormSaved() {
  getList()
}

onMounted(getList)
</script>

<style scoped>
.mb-16 { margin-bottom: 16px; }
.toolbar { display: flex; gap: 12px; margin-bottom: 16px; align-items: center; }
.mr-8 { margin-right: 8px; }
.p-0 { padding: 0; }
.slot-id-cell { display: inline-block; max-width: 130px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; text-align: left; vertical-align: middle; }
</style>
