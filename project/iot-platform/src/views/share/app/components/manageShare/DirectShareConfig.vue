<template>
  <div>
    <h4 class="mb-12 font-600">直接分润</h4>
    <a-alert type="warning" :closable="false" class="mb-12"
      title="你可对该批次下全部设备对下级/合作企业分润，不允许被分润企业再分配" />

    <!-- 只读表格 -->
    <a-table v-if="list.length" :data-source="list" :columns="columns" :pagination="{ pageSize: 5, showSizeChanger: false, showTotal: (t) => `共 ${t} 条` }" bordered size="small"
      :loading="loading" class="mb-12" row-key="id">
      <template #bodyCell="{ column, record }">
        <template v-if="column.key === 'companyType'">
          <a-tag v-if="record.companyType" :color="record.companyType === 1 ? 'warning' : 'blue'">
            {{ record.companyType === 1 ? '合作企业' : '下级企业' }}
          </a-tag>
          <span v-else class="color-#999">—</span>
        </template>
        <template v-else-if="column.key === 'company'">
          <div class="font-600">{{ record.companyName }}</div>
          <div v-if="record.companyId" class="text-12 color-#999">{{ record.companyId }}</div>
        </template>
        <template v-else-if="column.key === 'shareRate'">
          <div class="font-600 color-#409eff">默认 {{ record.shareRate }}%</div>
          <template v-if="record.serviceRates?.length">
            <template v-if="record.serviceRates.length <= 2">
              <div v-for="sr in record.serviceRates" :key="sr.catId" class="text-12 color-#999">
                {{ sr.catName }} {{ sr.rate != null ? `${sr.rate}%` : `${record.shareRate}%` }}
              </div>
            </template>
            <template v-else>
              <div class="text-12 color-#999 flex items-center">
                {{ record.serviceRates.length }} 个分类已单独配置
                <a-tooltip placement="top">
                  <template #title>
                    <div v-for="sr in record.serviceRates" :key="sr.catId" style="line-height: 1.6">
                      {{ sr.catName }}: {{ sr.rate != null ? `${sr.rate}%` : `${record.shareRate}%` }}
                    </div>
                  </template>
                  <QuestionCircleOutlined class="cursor-pointer ml-2" />
                </a-tooltip>
              </div>
            </template>
          </template>
        </template>
        <template v-else-if="column.key === 'action'">
          <a-button type="link" size="small" @click="handleEdit(record)"><template #icon><EditOutlined /></template>编辑</a-button>
          <a-popconfirm title="确认删除?" @confirm="handleDelete(record)">
            <a-button type="link" size="small" class="ml-8" danger><template #icon><DeleteOutlined /></template>删除</a-button>
          </a-popconfirm>
        </template>
      </template>
    </a-table>

    <!-- 【改造】「+ 添加直接分润企业」按钮 -->
    <a-button type="primary" @click="handleAdd">
      <template #icon><PlusOutlined /></template>添加直接分润企业
    </a-button>

    <!-- 新增/编辑 Modal -->
    <AddDirectShareModal
      v-model:open="modalVisible"
      :edit-data="editingRow"
      :company-id="companyId"
      :loading="submitting"
      @submit="handleModalSubmit"
    />
  </div>
</template>

<script setup>
import { ref, watch } from 'vue'
import { App } from 'antdv-next'
import { PlusOutlined, QuestionCircleOutlined, DeleteOutlined, EditOutlined } from '@antdv-next/icons'
import AddDirectShareModal from '@/views/share/app/components/AddDirectShareModal.vue'
import { getShareChildList, addDirectShare, updateShareRate, deleteShareApp } from '@/api/share/app.js'

const { message } = App.useApp()

const props = defineProps({
  batchId: { type: [String, Number], default: '' },
  batchIds: { type: Array, default: () => [] },
  // 平台代企业操作：指定查询哪家企业的关联企业
  companyId: { type: String, default: '' },
})

const emit = defineEmits(['changed'])

// ── 列表数据 ──
const list = ref([])
const loading = ref(false)

const columns = [
  { key: 'companyType', title: '企业类型', width: 100, align: 'center' },
  { key: 'company', title: '企业信息', width: 220 },
  { key: 'shareRate', title: '分润比例', width: 150 },
  { key: 'action', title: '操作', width: 100, align: 'center' },
]

async function loadList() {
  if (!props.batchId) return
  loading.value = true
  try {
    const res = await getShareChildList({ batchId: props.batchId })
    if (res.code === 0) {
      list.value = (res.data?.list || [])
        .filter(i => i.shareType === 1)
        .map(i => ({ ...i, companyId: i.toCompanyId, companyName: i.toCompanyName }))
    }
  } finally { loading.value = false }
}

watch(() => props.batchId, (val) => {
  if (val) loadList()
}, { immediate: true })

// ── Modal 控制 ──
const modalVisible = ref(false)
const editingRow = ref(null)
// 请求进行中标志：传入 Modal 禁用保存按钮，防止快速连点造成重复提交
// （后端另有企业级 Redis 互斥锁兜底，见 App分润防重复提交-技术方案.md）
const submitting = ref(false)

function handleAdd() {
  editingRow.value = null
  modalVisible.value = true
}

function handleEdit(row) {
  editingRow.value = {
    id: row.id,
    companyId: row.companyId,
    companyType: row.companyType,
    companyName: row.companyName,
    shareRate: row.shareRate,
    serviceRates: (row.serviceRates || []).map(r => ({ ...r })),
  }
  modalVisible.value = true
}

// ── 多批次辅助：查找兄弟子批次ID ──
async function findSiblingId(parentBatchId, companyId, shareType) {
  const res = await getShareChildList({ batchId: parentBatchId })
  if (res.code === 0) {
    const child = (res.data?.list || []).find(
      c => c.toCompanyId === companyId && c.shareType === shareType
    )
    return child?.id
  }
  return null
}

// ── Modal 提交 ──
async function handleModalSubmit(data) {
  // 防连点重入守卫
  if (submitting.value) return
  submitting.value = true
  try {
    if (editingRow.value) {
      // 编辑模式：更新分润比例
      await updateShareRate({
        batchId: editingRow.value.id,
        shareRate: data.shareRate,
        serviceRates: data.serviceRates,
      })
      // 多批次同步
      if (props.batchIds.length > 1) {
        for (const parentId of props.batchIds) {
          if (String(parentId) === String(props.batchId)) continue
          const siblingId = await findSiblingId(parentId, data.companyId, 1)
          if (siblingId) {
            await updateShareRate({
              batchId: siblingId,
              shareRate: data.shareRate,
              serviceRates: data.serviceRates,
            })
          }
        }
      }
      message.success('修改成功')
    } else {
      // 新建模式：添加直接分润
      const apiData = {
        directShareConfig: {
          companyId: data.companyId,
          companyType: data.companyType,
          shareRate: data.shareRate,
          serviceRates: data.serviceRates,
        },
      }
      if (props.batchIds.length > 0) {
        apiData.batchIds = props.batchIds
      } else {
        apiData.batchId = props.batchId
      }
      const res = await addDirectShare(apiData)
      if (res.code === 0) message.success('添加成功')
    }

    modalVisible.value = false
    editingRow.value = null
    loadList()
    emit('changed')
  } catch {
    // error handled by axios interceptor
  } finally {
    submitting.value = false
  }
}

// ── 删除 ──
async function handleDelete(row) {
  const companyId = row.companyId
  await deleteShareApp(row.id)
  if (props.batchIds.length > 1) {
    for (const parentId of props.batchIds) {
      if (String(parentId) === String(props.batchId)) continue
      const siblingId = await findSiblingId(parentId, companyId, 1)
      if (siblingId) await deleteShareApp(siblingId)
    }
  }
  message.success('已删除')
  loadList()
  emit('changed')
}

defineExpose({ reload: loadList })
</script>
