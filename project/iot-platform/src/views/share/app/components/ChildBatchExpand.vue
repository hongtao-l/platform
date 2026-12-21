<script setup>
import { ref, onMounted } from 'vue'
import { App } from 'antdv-next'
import { useClipboard } from '@vueuse/core'
import { getShareChildList } from '@/api/share/app.js'
import { CopyOutlined, QuestionCircleOutlined, SettingOutlined } from '@antdv-next/icons'
const props = defineProps({
  batchId: { type: [String, Number], required: true },
})

const emit = defineEmits(['open-device'])

const { message } = App.useApp()

const list = ref([])
const loading = ref(false)

async function loadList() {
  loading.value = true
  try {
    const res = await getShareChildList({ batchId: props.batchId })
    if (res.code === 0) {
      list.value = (res.data?.list || []).map(i => ({
        ...i,
        companyId: i.toCompanyId,
        companyName: i.toCompanyName,
      }))
    }
  } finally { loading.value = false }
}

const { copy } = useClipboard({ legacy: true })
function copyText(text) {
  copy(text).then(() => message.success('已复制'))
}

function shareTypeLabel(type) {
  if (type === 1) return '直接分润'
  if (type === 2) return '分销分润'
  return '—'
}

function shareTypeTag(type) {
  if (type === 1) return 'warning'
  if (type === 2) return 'blue'
  return 'default'
}

const columns = [
  { key: 'serialNumber', title: '分润批次', width: 100 },
  { key: 'shareType', title: '分润类型', width: 100, align: 'center' },
  { key: 'company', title: '分润企业', width: 180 },
  { key: 'companyType', title: '企业类型', width: 90, align: 'center' },
  { key: 'rates', title: '分润比例', width: 150 },
  { key: 'deviceCount', title: '设备数', width: 90, align: 'right' },
]

onMounted(loadList)
</script>

<template>
  <div class="py-12 px-16">
    <a-spin :spinning="loading">
      <a-table v-if="list.length" :data-source="list" :columns="columns" bordered size="small" row-key="id"
        :pagination="{ pageSize: 5, showSizeChanger: false, showTotal: (t) => `共 ${t} 条` }">
        <template #bodyCell="{ column, record }">
          <!-- 分润批次 -->
          <template v-if="column.key === 'serialNumber'">
            <div class="flex items-center gap-4">
              <span>{{ record.serialNumber || '—' }}</span>
              <CopyOutlined v-if="record.serialNumber" class="cursor-pointer color-#409eff"
                @click="copyText(record.serialNumber)" />
            </div>
          </template>
          <!-- 分润类型 -->
          <template v-else-if="column.key === 'shareType'">
            <a-tag :color="shareTypeTag(record.shareType)">
              {{ shareTypeLabel(record.shareType) }}
            </a-tag>
          </template>
          <!-- 分润企业 -->
          <template v-else-if="column.key === 'company'">
            <div class="font-600">{{ record.companyName || '—' }}</div>
            <div class="text-12 color-#999">{{ record.companyId || '' }}</div>
          </template>
          <!-- 企业类型 -->
          <template v-else-if="column.key === 'companyType'">
            <a-tag v-if="record.companyType" :color="record.companyType === 1 ? 'warning' : 'blue'">
              {{ record.companyType === 1 ? '合作企业' : '下级企业' }}
            </a-tag>
            <span v-else class="color-#999">—</span>
          </template>
          <!-- 分润比例 -->
          <template v-else-if="column.key === 'rates'">
            <!-- 仅默认比例 -->
            <template v-if="!record.serviceRates?.length">
              <div class="font-600 color-#409eff">默认 {{ record.shareRate != null ? `${record.shareRate}%` : '—' }}</div>
            </template>
            <!-- 默认 + ≤2 分类 -->
            <template v-else-if="record.serviceRates.length <= 2">
              <div class="font-600 color-#409eff">默认 {{ record.shareRate != null ? `${record.shareRate}%` : '—' }}</div>
              <div v-for="sr in record.serviceRates" :key="sr.catId" class="text-12 color-#999">
                {{ sr.catName }} {{ sr.rate != null ? `${sr.rate}%` : `${record.shareRate}%` }}
              </div>
            </template>
            <!-- 默认 + >2 分类 -->
            <template v-else>
              <div class="font-600 color-#409eff">默认 {{ record.shareRate != null ? `${record.shareRate}%` : '—' }}</div>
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
          <!-- 设备数 -->
          <template v-else-if="column.key === 'deviceCount'">
            <a-button v-if="record.shareType !== 1 && record.deviceCount" type="link" size="small"
              @click="$emit('open-device', record)">
              <template #icon><SettingOutlined /></template>{{ record.deviceCount }} 台
            </a-button>
            <span v-else>{{ record.deviceCount != null ? `${record.deviceCount} 台` : '—' }}</span>
          </template>
        </template>
      </a-table>
      <a-empty v-else-if="!loading" description="暂无子批次" :styles="{ image: { height: '40px' } }" />
    </a-spin>
  </div>
</template>
