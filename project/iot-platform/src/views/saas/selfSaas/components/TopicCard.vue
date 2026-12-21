<script setup>
import { SaveOutlined } from '@antdv-next/icons'

import { ref, onMounted } from 'vue'
import { App } from 'antdv-next'
import { getTopicList, saveTopicSubscription } from '@/api/saas/selfSaas.js'

const props = defineProps({
  data: { type: Object, required: true },
  disabled: { type: Boolean, default: false }
})

const emit = defineEmits(['save'])

const { message } = App.useApp()

const topics = ref([])
const loading = ref(false)
const saving = ref(false)

const columns = [
  { key: 'topic', title: 'Topic Code', width: 240, dataIndex: 'topic' },
  { key: 'topicName', title: '名称', width: 180, dataIndex: 'topicName' },
  { key: 'topicDesc', title: '描述', width: 200, ellipsis: true, dataIndex: 'topicDesc' },
  { key: 'subSwitch', title: '订阅', width: 90, align: 'center' },
]

async function fetchTopics() {
  loading.value = true
  try {
    const res = await getTopicList(true)
    if (res.code === 0) {
      topics.value = (res.data?.list || []).map(item => ({ ...item, subSwitch: item.subscribed }))
    }
  } finally {
    loading.value = false
  }
}

async function handleSave() {
  saving.value = true
  try {
    const selected = topics.value.filter(t => t.subSwitch).map(t => t.topic)
    const res = await saveTopicSubscription({ topics: selected })
    if (res.code === 0) {
      message.success('Topic 订阅保存成功')
      emit('save')
    } else {
      message.error(res.message || '保存失败')
    }
  } catch {
    message.error('网络错误')
  } finally {
    saving.value = false
  }
}

function subscribedCount() {
  return topics.value.filter(t => t.subSwitch).length
}

onMounted(fetchTopics)
</script>

<template>
  <a-card hoverable class="topic-card" :loading="loading">
    <template #title>
      <div class="card-header">
        <span class="card-title">订阅 Topic</span>
        <span class="topic-count">已选 {{ subscribedCount() }} / {{ topics.length }}</span>
      </div>
    </template>

    <a-table
      :data-source="topics"
      :columns="columns"
      :scroll="{ y: 400 }"
      row-key="topic"
      class="topic-table"
      :pagination="false"
    >
      <template #bodyCell="{ column, record }">
        <template v-if="column.key === 'subSwitch'">
          <a-switch
            v-model:checked="record.subSwitch"
            :disabled="disabled"
            size="small"
          />
        </template>
      </template>
    </a-table>

    <div class="topic-footer">
      <a-button type="primary" :disabled="disabled" :loading="saving" @click="handleSave">
        <template #icon><SaveOutlined /></template>保存订阅
      </a-button>
    </div>
  </a-card>
</template>

<style scoped>
.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.card-title {
  font-size: 15px;
  font-weight: 600;
  color: #303133;
}

.topic-count {
  font-size: 12px;
  color: #909399;
}

.topic-table {
  border-radius: 4px;
}

.topic-footer {
  margin-top: 16px;
  text-align: right;
}
</style>
