<script setup>
/**
 * 分销分润企业列表
 * - 只能添加一个企业
 * - v-model 绑定 list，方便外部回显
 * - 改造：行内添加 → 「+ 添加」按钮 + Modal
 */
import { ref, computed } from 'vue'
import AddDeviceShareModal from '@/views/share/app/components/AddDeviceShareModal.vue'
import { PlusOutlined, DeleteOutlined, QuestionCircleOutlined, EditOutlined } from '@antdv-next/icons'
const list = defineModel({ type: Array, default: () => [] })
const props = defineProps({
  // 平台代企业操作：指定查询哪家企业的关联企业
  companyId: { type: String, default: '' },
})

const hasItem = computed(() => list.value.length > 0)

// ── Modal 控制 ──
const modalVisible = ref(false)
const editingIndex = ref(-1)

function handleAdd() {
  if (hasItem.value) {
    return
  }
  editingIndex.value = -1
  modalVisible.value = true
}

function handleEdit(index) {
  editingIndex.value = index
  modalVisible.value = true
}

function handleModalSubmit(data) {
  if (editingIndex.value >= 0) {
    list.value[editingIndex.value] = {
      ...list.value[editingIndex.value],
      companyId: data.companyId,
      companyType: data.companyType,
      companyName: data.companyName,
      companyTag: data.companyType === 1 ? '合作企业' : '下级企业',
      shareRate: data.shareRate,
      serviceRates: data.serviceRates,
      shareDeviceType: data.shareDeviceType,
    }
  } else {
    list.value.push({
      companyId: data.companyId,
      companyType: data.companyType,
      companyName: data.companyName,
      companyTag: data.companyType === 1 ? '合作企业' : '下级企业',
      shareRate: data.shareRate,
      serviceRates: data.serviceRates,
      shareDeviceType: data.shareDeviceType,
    })
  }
  modalVisible.value = false
  editingIndex.value = -1
}

function handleRemove(index) {
  list.value.splice(index, 1)
}

function companyTagColor(tag) {
  return tag === '合作企业' ? 'warning' : 'blue'
}

const columns = [
  { key: 'companyType', title: '企业类型', width: 100, align: 'center' },
  { key: 'company', title: '企业信息', width: 200 },
  { key: 'rates', title: '分润比例', width: 150 },
  { key: 'action', title: '操作', width: 100, align: 'center' },
]
</script>

<template>
  <div>
    <h4 class="mb-12 font-600">分销分润企业</h4>
    <a-alert type="info" :closable="false" class="mb-12"
      title="支持分润企业再对下级分润，自动对该产品全部设备生效。仅可配置一个企业。" />

    <!-- 已添加列表（只读表格 + 多行比例） -->
    <a-table v-if="list.length" :data-source="list" :columns="columns" bordered class="mb-12" size="small" row-key="companyId"
      :pagination="{ pageSize: 5, showSizeChanger: false, showTotal: (t) => `共 ${t} 条` }">
      <template #bodyCell="{ column, record, index }">
        <!-- 企业类型 -->
        <template v-if="column.key === 'companyType'">
          <a-tag :color="companyTagColor(record.companyTag)">{{ record.companyTag }}</a-tag>
        </template>
        <!-- 企业信息 -->
        <template v-else-if="column.key === 'company'">
          <div class="font-500">{{ record.companyName }}</div>
          <div class="text-12 color-#999">{{ record.companyId }}</div>
        </template>
        <!-- 分润比例：多行展示 -->
        <template v-else-if="column.key === 'rates'">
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
        <!-- 操作 -->
        <template v-else-if="column.key === 'action'">
          <a-button type="link" size="small" @click="handleEdit(index)"><template #icon><EditOutlined /></template>编辑</a-button>
          <a-button type="link" size="small" danger class="ml-8" @click="handleRemove(index)">
            <template #icon><DeleteOutlined /></template>
          </a-button>
        </template>
      </template>
    </a-table>

    <!-- 「+ 添加」按钮（已有一个时禁用） -->
    <a-button :disabled="hasItem" @click="handleAdd">
      <template #icon><PlusOutlined /></template>添加分销分润
    </a-button>

    <!-- Modal -->
    <AddDeviceShareModal
      v-model:open="modalVisible"
      :company-id="companyId"
      :hide-device-section="true"
      :edit-data="editingIndex >= 0 ? {
        shareDeviceType: list[editingIndex]?.shareDeviceType,
        companyId: list[editingIndex]?.companyId,
        companyType: list[editingIndex]?.companyType,
        companyName: list[editingIndex]?.companyName,
        shareRate: list[editingIndex]?.shareRate,
        serviceRates: (list[editingIndex]?.serviceRates || []).map(r => ({ ...r })),
      } : null"
      @submit="handleModalSubmit"
    />
  </div>
</template>
