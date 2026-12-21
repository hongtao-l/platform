<script setup>
import { ref, watch } from 'vue'
import { getActivityStrategyDetail } from '@/api/operation/activity.js'

const props = defineProps({
  detailData: { type: Object, default: null }
})

const visible = defineModel({ type: Boolean, default: false })

const detail = ref(null)
const loading = ref(false)

watch(visible, async (val) => {
  if (val && props.detailData?.id) {
    loading.value = true
    try {
      const res = await getActivityStrategyDetail(props.detailData.id)
      if (res.code === 0 && res.data) detail.value = res.data
    } finally {
      loading.value = false
    }
  } else {
    detail.value = null
  }
})

const statusMap = {
  1: { label: '草稿',   color: 'default' },
  2: { label: '进行中', color: 'success' },
  3: { label: '已暂停', color: 'warning' },
  4: { label: '已结束', color: 'red' },
  5: { label: '已过期', color: 'red' },
}

function fmtTime(ms) {
  if (!ms) return '-'
  const d = new Date(ms)
  const pad = n => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}

function regionText(regions) {
  if (!regions?.length) return '-'
  return regions.map(r => r === 'domestic' ? '国内' : r === 'overseas' ? '海外' : r).join('、')
}
</script>

<template>
  <a-drawer v-model:open="visible" title="活动详情" :size="480" destroy-on-hidden>
    <a-spin :spinning="loading" class="detail-wrap">
      <template v-if="detail">
        <div class="detail-item">
          <div class="detail-label">活动名称</div>
          <div class="detail-value">{{ detail.name || '-' }}</div>
        </div>
        <div class="detail-item">
          <div class="detail-label">活动ID</div>
          <div class="detail-value">{{ detail.strategyId || '-' }}</div>
        </div>
        <div class="detail-item">
          <div class="detail-label">活动状态</div>
          <div class="detail-value">
            <a-tag v-if="detail.status" :color="statusMap[detail.status]?.color">
              {{ statusMap[detail.status]?.label || detail.status }}
            </a-tag>
            <span v-else>-</span>
          </div>
        </div>
        <div class="detail-item">
          <div class="detail-label">活动周期</div>
          <div class="detail-value">{{ fmtTime(detail.startTime) }} ~ {{ fmtTime(detail.endTime) }}</div>
        </div>
        <div class="detail-item">
          <div class="detail-label">弹窗频率</div>
          <div class="detail-value">每 {{ detail.popupInterval }} 小时 1 次</div>
        </div>
        <div class="detail-item">
          <div class="detail-label">活动地址</div>
          <div class="detail-value">
            <template v-if="detail.addressDetail?.domesticName || detail.addressDetail?.overseasName">
              <div v-if="detail.addressDetail?.domesticName" class="addr-block">
                <div class="addr-region">国内：{{ detail.addressDetail.domesticName }}</div>
                <div class="addr-url">{{ detail.addressDetail.domesticUrl }}</div>
              </div>
              <div v-if="detail.addressDetail?.overseasName" class="addr-block">
                <div class="addr-region">海外：{{ detail.addressDetail.overseasName }}</div>
                <div class="addr-url">{{ detail.addressDetail.overseasUrl }}</div>
              </div>
            </template>
            <span v-else>-</span>
          </div>
        </div>
        <div class="detail-item">
          <div class="detail-label">投放区域</div>
          <div class="detail-value">{{ regionText(detail.regions) }}</div>
        </div>
        <div class="detail-item">
          <div class="detail-label">投放APP</div>
          <div class="detail-value">{{ (detail.appNames || []).join('、') || '-' }}</div>
        </div>
        <div class="detail-item">
          <div class="detail-label">投放用户分群</div>
          <div class="detail-value">{{ (detail.userSegmentNames || []).join('、') || '-' }}</div>
        </div>
        <div class="detail-item">
          <div class="detail-label">备注</div>
          <div class="detail-value">{{ detail.remark || '-' }}</div>
        </div>
      </template>
    </a-spin>
  </a-drawer>
</template>

<style scoped>
.detail-wrap { padding: 8px 16px 24px; min-height: 200px; }
.detail-item { margin-bottom: 20px; }
.detail-label { font-size: 13px; color: #909399; margin-bottom: 4px; }
.detail-value { font-size: 15px; color: #303133; font-weight: 500; line-height: 1.6; }
.addr-block { margin-bottom: 8px; }
.addr-region { font-size: 14px; color: #303133; }
.addr-url { font-size: 13px; color: #909399; margin-top: 2px; word-break: break-all; }
</style>
