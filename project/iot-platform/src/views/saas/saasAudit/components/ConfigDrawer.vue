<script setup>
import { ref, watch, computed, h } from 'vue'
import { Button as AButton, Empty } from 'antdv-next'
import { CopyOutlined } from '@antdv-next/icons'
import { getSaasConfig } from '@/api/saas/saasAudit.js'
import { useClipboard } from '@vueuse/core'

const simpleImage = Empty.PRESENTED_IMAGE_SIMPLE

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  row: { type: Object, default: null }
})

const emit = defineEmits(['update:modelValue'])

const { copy } = useClipboard()

const visible = ref(false)
const loading = ref(false)
const config = ref(null)

watch(() => props.modelValue, (val) => {
  visible.value = val
  if (val && props.row?.saasId) {
    fetchConfig()
  }
})

watch(visible, (val) => emit('update:modelValue', val))

async function fetchConfig() {
  if (!props.row?.saasId) return
  loading.value = true
  try {
    const res = await getSaasConfig({ saasId: props.row.saasId })
    if (res.code === 0) {
      config.value = res.data
    }
  } finally {
    loading.value = false
  }
}

function copyText(text) {
  copy(text)
}

const basicItems = computed(() => [
  { key: 'companyId', label: '企业ID', content: config.value?.saasId ? (props.row?.companyId || '—') : '—' },
  {
    key: 'saasId',
    label: 'SaaS ID',
    content: h('span', null, [
      h('span', { class: 'monospace' }, config.value?.saasId || '—'),
      config.value?.saasId
        ? h(AButton, { type: 'link', size: 'small', icon: h(CopyOutlined), onClick: () => copyText(config.value.saasId) })
        : null
    ])
  },
  { key: 'appName', label: '应用名称', content: config.value?.appName || '—' },
  { key: 'appDescription', label: '应用描述', content: config.value?.appDescription || '—' },
  {
    key: 'callback',
    label: '回调状态',
    content: h('span', null, config.value?.enableCallback ? '已开启' : '已关闭')
  },
  ...(config.value?.enableCallback ? [{ key: 'callbackUrl', label: '回调地址', content: config.value?.callbackUrl || '—' }] : [])
])

const akSkItems = computed(() => [
  {
    key: 'ak',
    label: 'AK',
    content: h('span', null, [
      h('span', { class: 'monospace' }, config.value?.ak || '—'),
      config.value?.ak
        ? h(AButton, { type: 'link', size: 'small', icon: h(CopyOutlined), onClick: () => copyText(config.value.ak) })
        : null
    ])
  },
  { key: 'sk', label: 'SK', content: h('span', { class: 'monospace' }, config.value?.skMask || '—') },
])

const topicColumns = [
  { key: 'topic', title: 'Topic', width: 160, dataIndex: 'topic' },
  { key: 'topicName', title: '名称', width: 140, dataIndex: 'topicName' },
  { key: 'subscribed', title: '订阅', width: 80, align: 'center' },
]
</script>

<template>
  <a-drawer v-model:open="visible" title="SaaS 配置详情" :size="600" :mask="{ closable: false }">
    <a-spin :spinning="loading">
      <template v-if="config">
        <a-descriptions title="基本信息" :column="1" bordered :items="basicItems" />

        <a-divider />

        <h4>AK / SK</h4>
        <a-descriptions :column="1" bordered :items="akSkItems" />

        <a-divider />

        <h4>IP 白名单</h4>
        <div v-if="config.ipWhiteList?.length" class="ip-tags">
          <a-tag v-for="ip in config.ipWhiteList" :key="ip" class="ip-tag-item">{{ ip }}</a-tag>
        </div>
        <a-empty v-else description="未配置（全IP可访问）" :image="simpleImage" />

        <a-divider />

        <h4>订阅 Topic</h4>
        <a-table v-if="config.topics?.length" :data-source="config.topics" :columns="topicColumns" :pagination="false" :scroll="{ y: 300 }" bordered row-key="topic">
          <template #bodyCell="{ column, record }">
            <template v-if="column.key === 'subscribed'">
              <a-tag :color="record.subscribed ? 'success' : 'default'">
                {{ record.subscribed ? '是' : '否' }}
              </a-tag>
            </template>
          </template>
        </a-table>
        <a-empty v-else description="未订阅任何Topic" :image="simpleImage" />
      </template>
    </a-spin>
  </a-drawer>
</template>

<style scoped>
.monospace {
  font-family: 'Courier New', monospace;
  font-size: 12px;
  background: #f5f7fa;
  padding: 1px 6px;
  border-radius: 3px;
}

h4 {
  margin: 16px 0 8px;
  font-size: 14px;
  font-weight: 600;
}

.ip-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.ip-tag-item {
  margin: 0;
}
</style>
