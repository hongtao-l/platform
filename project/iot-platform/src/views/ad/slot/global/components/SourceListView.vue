<template>
  <div class="source-list-view">
    <div class="source-header">
      <a-button @click="$emit('back')">&lt; 返回广告位列表</a-button>
      <div class="source-info">
        <span>广告位：<strong>{{ slot.slotName }}</strong></span>
        <span class="sep">｜</span>
        <span>ID：<strong>{{ slot.slotId }}</strong></span>
        <span class="sep">｜</span>
        <span>类型：<strong>{{ slotTypeMap[slot.slotType] || slot.slotType }}</strong></span>
      </div>
    </div>

    <div class="actions-bar">
      <a-button type="primary" @click="handleAdd">+ 添加广告源</a-button>
    </div>

    <a-table
      :data-source="tableData"
      :loading="loading"
      :columns="columns"
      row-key="id"
      bordered
      :scroll="{ x: 1000 }"
      :pagination="false"
    >
      <template #bodyCell="{ column, record }">
        <template v-if="column.key === 'appLabels'">
          <div class="app-labels">
            <a-tag v-for="(label, i) in visibleLabels(record)" :key="i" class="mr-4">{{ label }}</a-tag>
            <a-tooltip v-if="record.appLabels && record.appLabels.length > 3" title="">
              <template #title>
                <div v-for="(label, i) in record.appLabels" :key="i">{{ label }}</div>
              </template>
              <a-tag color="default">…</a-tag>
            </a-tooltip>
          </div>
        </template>
        <template v-else-if="column.key === 'action'">
          <a-space :size="4">
            <a-button type="link" class="p-0" @click="handleEdit(record)">编辑</a-button>
            <a-button type="link" danger class="p-0" @click="handleDelete(record)">删除</a-button>
          </a-space>
        </template>
      </template>
    </a-table>

    <a-empty v-if="!loading && tableData.length === 0" description="暂无广告源" />

    <SourceFormDrawer ref="formRef" @success="onFormSaved" />
  </div>
</template>

<script setup>
import { ref, onMounted } from "vue"
import { App } from "antdv-next"
import { listAdSource, deleteAdSource } from "@/api/ad/source.js"
import SourceFormDrawer from "./SourceFormDrawer.vue"

const props = defineProps({
  slot: { type: Object, default: () => ({}) },
})
const emit = defineEmits(["back", "success"])

const { message, modal } = App.useApp()

const slotTypeMap = { 1: "开屏", 2: "冷启插屏", 3: "Banner", 4: "原生", 5: "激励视频", 6: "热启插屏" }

const loading = ref(false)
const tableData = ref([])
const formRef = ref(null)

const columns = [
  { title: '广告标题', dataIndex: 'adTitle', key: 'adTitle', width: 180 },
  { title: '广告ID', dataIndex: 'adId', key: 'adId', width: 120 },
  { title: '广告平台', dataIndex: 'adPlatform', key: 'adPlatform', width: 120 },
  { title: '广告源ID', dataIndex: 'sourceId', key: 'sourceId', width: 150 },
  { title: '关联App', key: 'appLabels', width: 260 },
  { title: '操作', key: 'action', fixed: 'right', width: 140 },
]

function visibleLabels(row) {
  return (row.appLabels || []).slice(0, 3)
}

async function getList() {
  if (!props.slot?.id) return
  loading.value = true
  try {
    const res = await listAdSource({ slotId: props.slot.id, page: 1, pageSize: 100 })
    tableData.value = res.data?.list || []
  } finally { loading.value = false }
}

function handleAdd() { formRef.value?.open(props.slot) }
function handleEdit(row) { formRef.value?.open(props.slot, row) }

function onFormSaved() {
  getList()
  emit("success")
}

function handleDelete(row) {
  modal.confirm({
    title: "提示",
    content: "确认删除该广告源？",
    okType: "danger",
    onOk: async () => {
      const res = await deleteAdSource({ id: row.id })
      if (res.code !== 0 && res.code !== 200) return
      message.success("已删除")
      getList()
    },
  })
}

onMounted(getList)
</script>

<style scoped>
.source-header { display: flex; align-items: center; gap: 16px; margin-bottom: 16px; }
.source-info { font-size: 14px; color: #606266; }
.source-info .sep { margin: 0 8px; color: #c0c4cc; }
.actions-bar { margin-bottom: 16px; }
.app-labels { display: flex; align-items: center; flex-wrap: wrap; }
.mr-4 { margin-right: 4px; }
.mr-8 { margin-right: 8px; }
.p-0 { padding: 0; }
</style>
