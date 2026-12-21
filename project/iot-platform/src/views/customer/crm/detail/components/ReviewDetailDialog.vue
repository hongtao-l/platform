<script setup>
import { CloseOutlined } from '@antdv-next/icons'
import { ref, watch } from 'vue'
import dayjs from 'dayjs'

const props = defineProps({ visible: Boolean, data: Object })
const emit = defineEmits(['update:visible'])

const vis = ref(false)
watch(() => props.visible, v => vis.value = v)
watch(vis, v => emit('update:visible', v))

function fmtUnix(ts) { return ts ? dayjs.unix(ts).format('YYYY-MM-DD HH:mm:ss') : '-' }
function fileName(url) { return url.split('/').pop() }

const items = [
  { key: 'reviewTime', label: '复盘时间' },
  { key: 'reviewer', label: '复盘人员' },
  { key: 'problemDescription', label: '问题描述' },
  { key: 'causeAnalysis', label: '产生原因' },
  { key: 'solution', label: '解决方案' },
  { key: 'lessonsLearned', label: '经验与收获' },
]
</script>

<template>
  <a-modal v-model:open="vis" title="复盘详情" :width="720">
    <a-descriptions :column="1" bordered v-if="data" :items="items">
      <template #contentRender="{ item }">
        <template v-if="item.key === 'reviewTime'">{{ fmtUnix(data.reviewTime) }}</template>
        <template v-else-if="item.key === 'reviewer'">{{ data.reviewer || '-' }}</template>
        <template v-else-if="item.key === 'problemDescription'">{{ data.problemDescription }}</template>
        <template v-else-if="item.key === 'causeAnalysis'">{{ data.causeAnalysis || '-' }}</template>
        <template v-else-if="item.key === 'solution'">{{ data.solution || '-' }}</template>
        <template v-else-if="item.key === 'lessonsLearned'">{{ data.lessonsLearned || '-' }}</template>
      </template>
    </a-descriptions>
    <div v-if="data" class="mt-16">
      <div style="font-weight:600;margin-bottom:8px">附件</div>
      <template v-if="data.reviewFile">
        <a v-for="(url, i) in data.reviewFile.split(',')" :key="i" :href="url" target="_blank" style="margin-right:12px;display:block">{{ fileName(url) }}</a>
      </template>
      <span v-else>-</span>
    </div>
    <template #footer><a-button @click="vis = false"><template #icon><CloseOutlined /></template>关闭</a-button></template>
  </a-modal>
</template>
