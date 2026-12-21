<script setup>
import { computed } from 'vue'

const props = defineProps({
  /** aiiotTypeConfig JSON 字符串，如 '[{"AlgorithmType":4001,"AIIoTName":"xxx"}]' */
  aiiotTypeConfig: { type: String, default: '' },
})

const list = computed(() => {
  if (!props.aiiotTypeConfig) return []
  try {
    const parsed = JSON.parse(props.aiiotTypeConfig)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
})

const columns = [
  { title: '算法ID (AIIoTType)', key: 'AlgorithmType', width: 150, align: 'center' },
  { title: '算法名称', key: 'AIIoTName', dataIndex: 'AIIoTName', width: 160 },
]
</script>

<template>
  <div class="bound-algorithm-list">
    <template v-if="list.length > 0">
      <a-table :data-source="list" :columns="columns" bordered size="small" :pagination="false">
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'AlgorithmType'">
            <a-tag>{{ record.AlgorithmType }}</a-tag>
          </template>
        </template>
      </a-table>
    </template>
    <a-empty v-else description="暂无绑定，请前往算法库绑定后自动关联" :styles="{ image: { height: '60px' } }" />
  </div>
</template>

<style scoped>
.bound-algorithm-list {
  min-height: 60px;
}
</style>
