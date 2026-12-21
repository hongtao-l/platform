<template>
  <div class="service-tab">
    <div class="toolbar">
      <a-button type="primary" @click="associateVisible = true">+ 关联服务</a-button>
      <span class="tip">父级加入后，子类目自动继承，可在子类目单独移除</span>
      <span class="stats">已加入 {{ totalCount }} 个 · 支持 {{ enabledCount }} 个</span>
    </div>

    <a-table
      :data-source="list"
      :columns="columns"
      :loading="loading"
      row-key="serviceId"
      :pagination="false"
      :scroll="{ x: 960 }"
    >
      <template #bodyCell="{ column, record }">
        <template v-if="column.key === 'serviceName'">
          <span class="service-name">
            {{ record.serviceName || '—' }}
            <a-tooltip v-if="record.inherited" :title="`继承自「${record.sourceCategoryName || '父级类目'}」`">
              <a-tag>继承</a-tag>
            </a-tooltip>
          </span>
        </template>
        <template v-else-if="column.key === 'enabled'">
          <a-switch :checked="record.enabled" @change="checked => handleToggle(record, checked)" />
        </template>
        <template v-else-if="column.key === 'action'">
          <a-button type="link" danger @click="handleRemove(record)">移除</a-button>
        </template>
      </template>
      <template #emptyText>
        <a-empty description="暂未关联服务" />
      </template>
    </a-table>

    <ServiceAssociateDialog
      v-model:open="associateVisible"
      :category-id="categoryId"
      @confirm="handleAssociate"
    />
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { App } from 'antdv-next'
import {
  v4CategoryServices,
  v4ImportCategoryServices,
  v4ToggleCategoryService,
  v4RemoveCategoryService
} from '@/api/thingModelV4'
import ServiceAssociateDialog from './ServiceAssociateDialog.vue'

const props = defineProps({
  categoryId: { type: Number, default: 0 }
})
const emit = defineEmits(['changed'])
const { message, modal } = App.useApp()

const list = ref([])
const loading = ref(false)
const associateVisible = ref(false)

const totalCount = computed(() => list.value.length)
const enabledCount = computed(() => list.value.filter(item => item.enabled).length)

const columns = [
  { key: 'serviceId', title: '服务ID', dataIndex: 'serviceId', width: 120 },
  { key: 'serviceName', title: '服务名称', width: 220 },
  { key: 'algorithmCount', title: '关联算法', dataIndex: 'algorithmCount', width: 110, align: 'center' },
  { key: 'eventCount', title: '关联事件', dataIndex: 'eventCount', width: 110, align: 'center' },
  { key: 'enabled', title: '是否支持', width: 110, align: 'center' },
  { key: 'action', title: '操作', width: 100, align: 'center' }
]

onMounted(loadList)

async function loadList() {
  loading.value = true
  try {
    const res = await v4CategoryServices({ categoryId: props.categoryId })
    list.value = res.data?.list || []
  } finally {
    loading.value = false
  }
}

async function handleToggle(record, checked) {
  const res = await v4ToggleCategoryService({
    categoryId: props.categoryId,
    serviceId: record.serviceId,
    enabled: checked
  })
  if (res?.code !== 0) return
  record.enabled = checked
  message.success(checked ? '已设为支持' : '已设为不支持')
  emit('changed')
}

function handleRemove(record) {
  modal.confirm({
    title: '移除服务',
    content: `移除后该类目不再支持「${record.serviceName || record.serviceId}」，是否继续？`,
    okText: '移除',
    okButtonProps: { danger: true },
    onOk: async () => {
      const res = await v4RemoveCategoryService({
        categoryId: props.categoryId,
        serviceId: record.serviceId
      })
      if (res?.code !== 0) return
      message.success('移除成功')
      await loadList()
      emit('changed')
    }
  })
}

async function handleAssociate(serviceIds) {
  const res = await v4ImportCategoryServices({
    categoryId: props.categoryId,
    serviceIds
  })
  if (res?.code !== 0) return
  const imported = res.data?.importedCount || 0
  const skipped = res.data?.skippedCount || 0
  const failed = res.data?.failedIds?.length || 0
  const tips = [`已关联 ${imported} 个服务`]
  if (skipped) tips.push(`${skipped} 个已存在`)
  if (failed) tips.push(`${failed} 个服务不存在`)
  message.success(tips.join('，'))
  await loadList()
  emit('changed')
}
</script>

<style scoped>
.toolbar {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 12px;
}
.tip {
  font-size: 12px;
  color: #94a3b8;
}
.stats {
  margin-left: auto;
  font-size: 12px;
  color: #64748b;
}
.service-name {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}
</style>
