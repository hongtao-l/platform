<template>
  <a-modal
    v-model:open="visible"
    title="关联服务"
    :width="900"
    :mask="{ closable: false }"
    destroy-on-hidden
    @ok="handleConfirm"
  >
    <div class="dialog-toolbar">
      <a-input-search
        v-model:value="keyword"
        placeholder="搜索服务名称/ID"
        allow-clear
        style="width: 260px"
        @search="loadList"
      />
      <span class="tip">支持多选，关联后默认开启「是否支持」</span>
    </div>
    <a-table
      :data-source="list"
      :columns="columns"
      :loading="loading"
      row-key="serviceId"
      :row-selection="rowSelection"
      :pagination="false"
      :scroll="{ y: 420 }"
      size="middle"
    >
      <template #emptyText>
        <a-empty description="暂无可关联服务" />
      </template>
    </a-table>
    <template #footer>
      <div class="dialog-footer">
        <span class="selected-count">已选择 {{ selectedRowKeys.length }} 项</span>
        <a-space>
          <a-button @click="visible = false">取消</a-button>
          <a-button type="primary" :disabled="!selectedRowKeys.length" @click="handleConfirm">
            关联
          </a-button>
        </a-space>
      </div>
    </template>
  </a-modal>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { v4AvailableCategoryServices } from '@/api/thingModelV4'

const props = defineProps({
  categoryId: { type: Number, default: 0 }
})
const emit = defineEmits(['confirm'])
const visible = defineModel('open', { type: Boolean, default: false })

const list = ref([])
const loading = ref(false)
const keyword = ref('')
const selectedRowKeys = ref([])

const columns = [
  { key: 'serviceId', title: '服务ID', dataIndex: 'serviceId', width: 110 },
  { key: 'serviceName', title: '服务名称', dataIndex: 'serviceName', width: 180 },
  { key: 'description', title: '服务描述', dataIndex: 'description', ellipsis: true },
  { key: 'algorithmCount', title: '关联算法', dataIndex: 'algorithmCount', width: 90, align: 'center' },
  { key: 'eventCount', title: '关联事件', dataIndex: 'eventCount', width: 90, align: 'center' }
]

const rowSelection = computed(() => ({
  selectedRowKeys: selectedRowKeys.value,
  onChange: keys => { selectedRowKeys.value = keys }
}))

watch(visible, val => {
  if (!val) return
  keyword.value = ''
  selectedRowKeys.value = []
  loadList()
})

async function loadList() {
  loading.value = true
  try {
    const res = await v4AvailableCategoryServices({
      categoryId: props.categoryId,
      keyword: keyword.value || undefined
    })
    list.value = res.data?.list || []
  } finally {
    loading.value = false
  }
}

function handleConfirm() {
  if (!selectedRowKeys.value.length) return
  emit('confirm', [...selectedRowKeys.value])
  visible.value = false
}
</script>

<style scoped>
.dialog-toolbar {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 12px;
}
.tip {
  font-size: 12px;
  color: #94a3b8;
}
.dialog-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.selected-count {
  font-size: 12px;
  color: #64748b;
}
</style>
