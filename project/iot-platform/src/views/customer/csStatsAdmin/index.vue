<script setup>
import { computed, onMounted, ref } from 'vue'
import dayjs from 'dayjs'
import { getCsEnterpriseOptions } from '@/api/customer/admin/csAdmin.js'
import { getCloseRate, getKnowledgeStats, getSeatPerformance } from '@/api/customer/admin/csStats.js'
import CsTodoTag from '@/components/CsTodoTag.vue'

const loading = ref(false)

const companyOptions = ref([])
const companyLoading = ref(false)

async function fetchCompanyOptions() {
  if (companyOptions.value.length) return
  companyLoading.value = true
  try {
    const res = await getCsEnterpriseOptions({})
    if (res.code !== 0) return
    companyOptions.value = (res.data?.list || []).map((item) => ({
      value: item.companyId,
      label: item.name || item.companyId,
    }))
  } finally {
    companyLoading.value = false
  }
}

const dimensionOptions = [
  { value: 'day', label: '日' },
  { value: 'week', label: '周' },
  { value: 'month', label: '月' },
]

const statDimension = ref('day')
const statCompanyId = ref('')
const statProductLineId = ref(undefined)
const statSeatId = ref(undefined)
const statRange = ref(null)

const statParams = computed(() => ({
  companyId: statCompanyId.value || undefined,
  seatId: statSeatId.value || undefined,
  dimension: statDimension.value,
  productLineId: statProductLineId.value || undefined,
  ...(statRange.value && statRange.value.length === 2
    ? {
        startTime: dayjs(statRange.value[0]).startOf('day').unix(),
        endTime: dayjs(statRange.value[1]).endOf('day').unix(),
      }
    : {}),
}))

function percent(v) {
  return `${(Number(v || 0) * 100).toFixed(1)}%`
}

const seatPerf = ref([])
const statCloseRate = ref(null)
const knowledgeStats = ref([])

const statSeatColumns = [
  { title: '席位 ID', dataIndex: 'seatId', key: 'seatId', width: 100 },
  { title: '坐席昵称', dataIndex: 'nickname', key: 'nickname', width: 140 },
  { title: '接待人数', dataIndex: 'receptionCount', key: 'receptionCount', width: 120, align: 'center' },
  { title: '平均首次响应(秒)', key: 'avgFirstResponseSeconds', width: 160, align: 'center' },
  { title: '平均处理时长(秒)', key: 'avgHandleSeconds', width: 160, align: 'center' },
]

const statKnowledgeColumns = [
  { title: '席位 ID', dataIndex: 'seatId', key: 'seatId', width: 100 },
  { title: '有效知识点数', dataIndex: 'approvedCandidates', key: 'approvedCandidates', width: 140, align: 'center' },
  { title: 'AI 评价覆盖率', key: 'ratingCoverage', width: 140, align: 'center' },
  { title: '已评分会话', dataIndex: 'ratedSessions', key: 'ratedSessions', width: 120, align: 'center' },
  { title: '已关闭会话', dataIndex: 'closedSessions', key: 'closedSessions', width: 120, align: 'center' },
]

async function fetchOverview() {
  loading.value = true
  try {
    const [p, c, k] = await Promise.all([
      getSeatPerformance(statParams.value),
      getCloseRate(statParams.value),
      getKnowledgeStats(statParams.value),
    ])
    if (p.code === 0) seatPerf.value = p.data?.list || []
    if (c.code === 0) statCloseRate.value = c.data || null
    if (k.code === 0) knowledgeStats.value = k.data?.list || []
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  fetchCompanyOptions()
  fetchOverview()
})
</script>

<template>
  <hmContainer>
    <a-card variant="borderless">
      <a-spin :spinning="loading">
        <div class="flex items-center gap-12 mb-16 flex-wrap">
          <a-radio-group
            v-model:value="statDimension"
            :options="dimensionOptions"
            option-type="button"
            button-style="solid"
            @change="fetchOverview"
          />
          <a-select
            v-model:value="statCompanyId"
            :options="companyOptions"
            :loading="companyLoading"
            placeholder="企业筛选"
            allow-clear
            show-search
            option-filter-prop="label"
            style="width: 200px"
            @change="fetchOverview"
          />
          <a-input-number
            v-model:value="statProductLineId"
            :min="1"
            placeholder="产品线 ID"
            style="width: 150px"
            @change="fetchOverview"
          />
          <a-input-number
            v-model:value="statSeatId"
            :min="1"
            placeholder="席位 ID"
            style="width: 130px"
            @change="fetchOverview"
          />
          <a-range-picker v-model:value="statRange" @change="fetchOverview" />
        </div>

        <a-divider title-placement="start">接待维度</a-divider>
        <a-table
          :data-source="seatPerf"
          :columns="statSeatColumns"
          row-key="seatId"
          size="small"
          :pagination="false"
        >
          <template #bodyCell="{ column, record }">
            <template v-if="column.key === 'nickname'">
              {{ record.nickname || (record.seatId ? `坐席#${record.seatId}` : '-') }}
            </template>
            <template v-else-if="column.key === 'avgFirstResponseSeconds'">
              {{ Number(record.avgFirstResponseSeconds || 0).toFixed(1) }}
            </template>
            <template v-else-if="column.key === 'avgHandleSeconds'">
              {{ Number(record.avgHandleSeconds || 0).toFixed(1) }}
            </template>
          </template>
        </a-table>

        <a-divider title-placement="start">结单维度</a-divider>
        <a-row :gutter="24" class="mb-16">
          <a-col :span="6">
            <a-card size="small" title="Session 关闭率">
              <div style="font-size: 28px; font-weight: 700">{{ percent(statCloseRate?.closeRate) }}</div>
              <div style="color: #999; font-size: 13px">
                {{ statCloseRate?.closedCount || 0 }} / {{ statCloseRate?.totalAssigned || 0 }}
              </div>
            </a-card>
          </a-col>
          <a-col :span="6">
            <a-card size="small" title="转人工触发率">
              <div style="font-size: 28px; font-weight: 700">{{ percent(statCloseRate?.escalationRate) }}</div>
              <div style="color: #999; font-size: 13px">
                {{ statCloseRate?.escalatedCount || 0 }} / {{ statCloseRate?.totalSessions || 0 }}
              </div>
            </a-card>
          </a-col>
        </a-row>

        <a-divider title-placement="start">
          知识维度
          <CsTodoTag note="功能开发中" />
        </a-divider>
        <a-table
          :data-source="knowledgeStats"
          :columns="statKnowledgeColumns"
          row-key="seatId"
          size="small"
          :pagination="false"
        >
          <template #bodyCell="{ column, record }">
            <template v-if="column.key === 'ratingCoverage'">{{ percent(record.ratingCoverage) }}</template>
          </template>
        </a-table>
      </a-spin>
    </a-card>
  </hmContainer>
</template>
