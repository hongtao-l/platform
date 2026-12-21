<template>
  <HmContainer>
    <div class="text-12 text-gray-500 mb-12">{{ scopeTip }}（接收方信息已脱敏展示）</div>

    <!-- 统计卡片区 -->
    <div class="stat-grid">
      <a-card size="small">
        <div class="stat-label">发送总量</div>
        <div class="stat-value">{{ stats.total ?? '—' }}</div>
      </a-card>
      <a-card size="small">
        <div class="stat-label">成功率</div>
        <div class="stat-value">{{ stats.total ? `${stats.successRate}%` : '—' }}</div>
      </a-card>
      <a-card size="small">
        <div class="stat-label">发送失败数</div>
        <div class="stat-value" :class="{ 'is-danger': stats.failCount > 0 }">{{ stats.failCount ?? '—' }}</div>
      </a-card>
    </div>

    <a-card>
      <!-- 筛选区 -->
      <div class="filter-bar">
        <a-range-picker
          v-model:value="filters.dateRange"
          value-format="YYYY-MM-DD"
          :placeholder="['开始日期', '结束日期']"
          :allow-clear="false"
          style="width: 260px"
        />
        <a-select
          v-model:value="filters.appCode"
          :options="appOptions"
          placeholder="应用"
          allow-clear
          show-search
          option-filter-prop="label"
          style="width: 180px"
        />
        <a-select
          v-model:value="filters.scene"
          :options="sceneOptions"
          placeholder="场景"
          allow-clear
          style="width: 130px"
        />
        <a-select
          v-model:value="filters.channelType"
          :options="typeOptions"
          placeholder="通道类型"
          allow-clear
          style="width: 130px"
        />
        <a-input
          v-model:value="filters.channelName"
          placeholder="通道名称"
          allow-clear
          style="width: 160px"
          @press-enter="handleSearch"
        />
        <a-select
          v-model:value="filters.status"
          :options="statusOptions"
          placeholder="发送状态"
          allow-clear
          style="width: 120px"
        />
        <a-input
          v-model:value="filters.target"
          placeholder="接收方（邮箱前缀 / 手机号后四位）"
          allow-clear
          style="width: 240px"
          @press-enter="handleSearch"
        />
        <a-button type="primary" @click="handleSearch">
          <template #icon><SearchOutlined /></template>
          查询
        </a-button>
        <a-button @click="handleReset">
          <template #icon><ReloadOutlined /></template>
          重置
        </a-button>
      </div>

      <!-- 错误态 -->
      <a-result
        v-if="loadError"
        status="error"
        title="发送记录加载失败"
        sub-title="请检查网络后重试"
      >
        <template #extra>
          <a-button type="primary" @click="queryAll">重试</a-button>
        </template>
      </a-result>

      <!-- 空态 -->
      <div v-else-if="!loading && !list.length" class="empty-wrap">
        <a-empty description="暂无发送记录">
          <div class="text-12 text-gray-400">可调整筛选条件后重试</div>
        </a-empty>
      </div>

      <!-- 记录表格 -->
      <a-table
        v-else
        :data-source="list"
        :columns="columns"
        :loading="loading"
        bordered
        row-key="id"
        :pagination="pagination"
        :scroll="{ x: 1340 }"
        @change="handleTableChange"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'time'">{{ formatTime(record.time) }}</template>
          <template v-else-if="column.key === 'appName'">{{ record.appName || '—' }}</template>
          <template v-else-if="column.key === 'scene'">
            <a-tag :color="sceneColor(record.scene)">{{ record.sceneLabel || SCENE_MAP[record.scene]?.label || record.scene }}</a-tag>
          </template>
          <template v-else-if="column.key === 'channelType'">
            <a-tag :color="CHANNEL_TYPE_MAP[record.channelType]?.color || 'default'">
              <span class="inline-flex items-center">
                <component :is="typeIcon(record.channelType)" class="mr-4" />
                {{ CHANNEL_TYPE_MAP[record.channelType]?.label || record.channelType }}
              </span>
            </a-tag>
          </template>
          <template v-else-if="column.key === 'channel'">
            <div class="flex items-center gap-4 flex-wrap">
              <span>{{ record.channelName || '—' }}</span>
              <a-tag v-if="record.region" :color="REGION_MAP[record.region]?.color || 'default'" class="tag-compact">
                {{ REGION_MAP[record.region]?.label || record.region }}
              </a-tag>
              <a-tag :color="record.owner === 'platform' ? 'gold' : 'cyan'" class="tag-compact">
                {{ record.owner === 'platform' ? '平台' : (record.ownerName || '企业') }}
              </a-tag>
              <a-tag v-if="record.isTest" color="magenta" class="tag-compact">测试</a-tag>
            </div>
          </template>
          <template v-else-if="column.key === 'target'">{{ record.target || '—' }}</template>
          <template v-else-if="column.key === 'language'">{{ LANGUAGE_MAP[record.language]?.label || record.language || '—' }}</template>
          <template v-else-if="column.key === 'status'">
            <a-tag :color="LOG_STATUS_MAP[record.status]?.color || 'default'">
              {{ LOG_STATUS_MAP[record.status]?.label || record.status }}
            </a-tag>
          </template>
          <template v-else-if="column.key === 'failReason'">
            <template v-if="record.failReason">
              <a-tooltip :title="record.failReason">
                <span class="text-error ellipsis inline-block">{{ record.failReason }}</span>
              </a-tooltip>
            </template>
            <span v-else class="text-gray-400">—</span>
          </template>
          <template v-else-if="column.key === 'latency'">
            {{ record.latency != null ? `${record.latency} ms` : '—' }}
          </template>
          <template v-else-if="column.key === 'action'">
            <a-button type="link" size="small" class="p-0" @click="openDetail(record)">详情</a-button>
          </template>
        </template>
      </a-table>
    </a-card>

    <!-- 详情抽屉 -->
    <LogDetailDrawer v-model="detailVisible" :record-id="activeId" />
  </HmContainer>
</template>

<script setup>
import { ref, reactive, computed, h, onMounted } from 'vue'
import { App } from 'antdv-next'
import {
  SearchOutlined, ReloadOutlined, MailOutlined, MessageOutlined, WhatsAppOutlined,
} from '@antdv-next/icons'
import dayjs from 'dayjs'
import HmContainer from '@/layouts/hmContainer.vue'
import { useAppStore } from '@/stores/app.js'
import { getAppListByPermission } from '@/api/app/index.js'
import { getVerificationLogList, getVerificationLogStats } from '@/api/verification.js'
import LogDetailDrawer from './components/LogDetailDrawer.vue'
import {
  CHANNEL_TYPES, CHANNEL_TYPE_MAP, REGION_MAP, SCENES, SCENE_MAP,
  LANGUAGES, LANGUAGE_MAP, LOG_STATUS_MAP, formatTime,
} from '../constants.js'

const appStore = useAppStore()
const { message } = App.useApp()

const scopeTip = computed(() => appStore.isPlatform
    ? '展示全平台应用的验证码发送记录'
    : '展示本企业应用的验证码发送记录'
)

const defaultRange = () => [
    dayjs().subtract(6, 'day').format('YYYY-MM-DD'),
    dayjs().format('YYYY-MM-DD'),
]

const filters = reactive({
    dateRange: defaultRange(),
    appCode: undefined,
    scene: undefined,
    channelType: undefined,
    channelName: '',
    status: undefined,
    target: '',
})

// ---------- 应用选项 ----------
const appOptions = ref([])
const loadApps = async () => {
    try {
        const res = await getAppListByPermission()
        if (res.code === 0) {
            let apps = res.data || []
            if (!appStore.isPlatform) {
                apps = apps.filter(a => String(a.companyId) === String(appStore.companyId))
            }
            appOptions.value = apps.map(a => ({ label: a.appName, value: a.appCode }))
        }
    } catch { /* ignore */ }
}

const sceneOptions = [
    ...SCENES.map(s => ({ label: s.label, value: s.value })),
    { label: '测试发送', value: 'test' },
]
const typeOptions = CHANNEL_TYPES.map(t => ({ label: t.label, value: t.value }))
const statusOptions = [
    { label: '成功', value: 'success' },
    { label: '失败', value: 'fail' },
]

// ---------- 查询 ----------
const page = ref(1)
const pageSize = ref(10)
const total = ref(0)
const list = ref([])
const loading = ref(false)
const loadError = ref(false)

const stats = reactive({ total: null, successCount: null, failCount: null, successRate: null })

const pagination = computed(() => ({
    current: page.value,
    pageSize: pageSize.value,
    total: total.value,
    showSizeChanger: true,
    pageSizeOptions: ['10', '20', '50', '100'],
    showTotal: (t) => `共 ${t} 条`,
}))

const buildFilterParams = () => {
    const p = {}
    if (Array.isArray(filters.dateRange) && filters.dateRange.length === 2) {
        p.dateRange = [filters.dateRange[0], filters.dateRange[1]]
    }
    if (filters.appCode) p.appCode = filters.appCode
    if (filters.scene) p.scene = filters.scene
    if (filters.channelType) p.channelType = filters.channelType
    if (filters.channelName?.trim()) p.channelName = filters.channelName.trim()
    if (filters.status) p.status = filters.status
    if (filters.target?.trim()) p.target = filters.target.trim()
    return p
}

const validateDateRange = () => {
    if (Array.isArray(filters.dateRange) && filters.dateRange.length === 2) {
        const [start, end] = filters.dateRange
        const diff = dayjs(end).diff(dayjs(start), 'day')
        if (diff > 90) {
            message.warning('单次查询时间跨度不能超过 90 天')
            return false
        }
    }
    return true
}

const loadList = async () => {
    loading.value = true
    loadError.value = false
    try {
        const res = await getVerificationLogList({
            ...buildFilterParams(),
            page: page.value,
            pageSize: pageSize.value,
        })
        if (res.code === 0) {
            list.value = res.data?.list || []
            total.value = res.data?.page?.totalCount || 0
        } else {
            loadError.value = true
        }
    } catch (e) {
        loadError.value = true
    } finally {
        loading.value = false
    }
}

const loadStats = async () => {
    try {
        const res = await getVerificationLogStats(buildFilterParams())
        if (res.code === 0 && res.data) Object.assign(stats, res.data)
    } catch { /* 统计失败不阻塞列表 */ }
}

const queryAll = () => {
    loadList()
    loadStats()
}

const handleSearch = () => {
    if (!validateDateRange()) return
    page.value = 1
    queryAll()
}

const handleReset = () => {
    Object.assign(filters, {
        dateRange: defaultRange(),
        appCode: undefined,
        scene: undefined,
        channelType: undefined,
        channelName: '',
        status: undefined,
        target: '',
    })
    page.value = 1
    queryAll()
}

const handleTableChange = (pager) => {
    page.value = pager.current
    pageSize.value = pager.pageSize
    loadList()
}

// ---------- 表格列 ----------
const typeIconMap = { email: MailOutlined, sms: MessageOutlined, whatsapp: WhatsAppOutlined }
const typeIcon = (type) => h(typeIconMap[type] || MailOutlined)
const sceneColor = (scene) => ({ register: 'blue', forgot_password: 'orange', login: 'default', test: 'magenta' }[scene] || 'default')

const columns = [
    { title: '发送时间', key: 'time', width: 160 },
    { title: '应用名称', key: 'appName', width: 110 },
    { title: '场景', key: 'scene', width: 95, align: 'center' },
    { title: '通道类型', key: 'channelType', width: 100 },
    { title: '通道', key: 'channel', width: 215 },
    { title: '接收方（脱敏）', key: 'target', width: 150 },
    { title: '语言', key: 'language', width: 84, align: 'center' },
    { title: '状态', key: 'status', width: 75, align: 'center' },
    { title: '失败原因', key: 'failReason', width: 170 },
    { title: '耗时', key: 'latency', width: 80, align: 'center' },
    { title: '操作', key: 'action', width: 70, align: 'center', fixed: 'right' },
]

// ---------- 详情 ----------
const detailVisible = ref(false)
const activeId = ref(null)
const openDetail = (record) => {
    activeId.value = record.id
    detailVisible.value = true
}

onMounted(() => {
    loadApps()
    queryAll()
})
</script>

<style scoped lang="scss">
.stat-grid {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 12px;
    margin-bottom: 12px;
}

.stat-label {
    font-size: 12px;
    color: #999;
    margin-bottom: 6px;
}

.stat-value {
    font-size: 22px;
    font-weight: 600;
    color: #262626;

    &.is-danger {
        color: #cf1322;
    }
}

.filter-bar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
    margin-bottom: 12px;
}

.empty-wrap {
    padding: 48px 0;
}

.ellipsis {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    max-width: 100%;
}

.text-error {
    color: #cf1322;
}

.tag-compact {
    margin-inline-end: 0;
    font-size: 11px;
    line-height: 18px;
}
</style>
