<template>
  <HmContainer>
    <a-card>
      <div class="text-12 text-gray-500 mb-8">{{ scopeTip }}</div>

      <a-tabs v-model:active-key="activeTab" :items="tabItems" @change="handleTabChange" />

      <!-- 筛选区 -->
      <div class="filter-bar">
        <a-select
          v-model:value="filters.type"
          :options="typeFilterOptions"
          placeholder="通道类型"
          allow-clear
          style="width: 140px"
          @change="handleSearch"
        />
        <a-select
          v-model:value="filters.region"
          :options="regionFilterOptions"
          placeholder="区域标签"
          allow-clear
          style="width: 130px"
          @change="handleSearch"
        />
        <a-select
          v-model:value="filters.status"
          :options="statusFilterOptions"
          placeholder="状态"
          allow-clear
          style="width: 120px"
          @change="handleSearch"
        />
        <a-select
          v-if="showCompanyFilter"
          v-model:value="filters.companyName"
          :options="companyOptions"
          placeholder="企业名称"
          allow-clear
          show-search
          option-filter-prop="label"
          style="width: 220px"
          @change="handleSearch"
        />
        <a-input
          v-model:value="filters.keyword"
          placeholder="通道名称"
          allow-clear
          style="width: 200px"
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
        <div class="flex-1" />
        <template v-if="!isReadonly">
          <a-button v-if="isPlatform" @click="ruleDrawerVisible = true">
            <template #icon><SettingOutlined /></template>
            默认规则
          </a-button>
          <a-button type="primary" @click="openCreate">
            <template #icon><PlusOutlined /></template>
            新增通道
          </a-button>
        </template>
      </div>

      <!-- 错误态 -->
      <a-result
        v-if="loadError"
        status="error"
        title="通道列表加载失败"
        sub-title="请检查网络后重试"
      >
        <template #extra>
          <a-button type="primary" @click="loadList">重试</a-button>
        </template>
      </a-result>

      <!-- 空态 -->
      <div v-else-if="!loading && !list.length" class="empty-wrap">
        <a-empty :description="isReadonly ? '暂无平台通道' : '暂无验证码通道'">
          <a-button v-if="!isReadonly" type="primary" @click="openCreate">
            <template #icon><PlusOutlined /></template>
            新增通道
          </a-button>
        </a-empty>
      </div>

      <!-- 通道表格 -->
      <a-table
        v-else
        :data-source="list"
        :columns="columns"
        :loading="loading"
        bordered
        row-key="id"
        :pagination="pagination"
        :scroll="{ x: columnsWidth }"
        @change="handleTableChange"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'name'">
            <div class="font-500">{{ record.name }}</div>
            <div v-if="record.remark" class="text-12 text-gray-400 mt-2 ellipsis" :title="record.remark">{{ record.remark }}</div>
          </template>
          <template v-else-if="column.key === 'type'">
            <a-tag :color="CHANNEL_TYPE_MAP[record.type]?.color || 'default'">
              <span class="inline-flex items-center">
                <component :is="typeIcon(record.type)" class="mr-4" />
                {{ CHANNEL_TYPE_MAP[record.type]?.label || record.type }}
              </span>
            </a-tag>
          </template>
          <template v-else-if="column.key === 'provider'">
            {{ getProviderLabel(record.type, record.provider) }}
          </template>
          <template v-else-if="column.key === 'region'">
            <a-tag :color="REGION_MAP[record.region]?.color || 'default'">
              {{ REGION_MAP[record.region]?.label || record.region || '—' }}
            </a-tag>
          </template>
          <template v-else-if="column.key === 'owner'">
            <a-tag :color="record.scope === 'platform' ? 'gold' : 'cyan'">
              {{ record.scope === 'platform' ? '平台' : (record.companyName || '企业') }}
            </a-tag>
          </template>
          <template v-else-if="column.key === 'status'">
            <template v-if="isReadonly">
              <a-tag :color="STATUS_MAP[record.status]?.color">{{ STATUS_MAP[record.status]?.label || '未知' }}</a-tag>
            </template>
            <template v-else>
              <a-switch
                :checked="Number(record.status) === 1"
                :loading="toggleLoadingId === record.id"
                @change="(checked) => onToggle(record, checked)"
              />
            </template>
          </template>
          <template v-else-if="column.key === 'referencedCount'">
            <a-button
              v-if="record.referencedCount > 0"
              type="link"
              size="small"
              class="p-0"
              @click="openRefApps(record)"
            >
              {{ record.referencedCount }} 个应用
            </a-button>
            <span v-else class="text-gray-400">0</span>
          </template>
          <template v-else-if="column.key === 'quota'">
            <template v-if="record.quota?.supported">
              <span :class="['font-500', { 'text-error': isQuotaLow(record.quota) }]">{{ record.quota.remaining }}</span>
              <span class="text-12 text-gray-400"> / {{ record.quota.total }}</span>
              <a-tag v-if="isQuotaLow(record.quota)" color="error" class="ml-4 tag-compact">余额不足</a-tag>
            </template>
            <span v-else class="text-gray-400">—</span>
          </template>
          <template v-else-if="column.key === 'updatedAt'">
            {{ formatTime(record.updatedAt) }}
          </template>
          <template v-else-if="column.key === 'action'">
            <a-space :size="4" wrap>
              <a-button type="link" size="small" class="p-0" @click="openEdit(record)">
                <template #icon><EditOutlined /></template>
                编辑
              </a-button>
              <a-button type="link" size="small" class="p-0" @click="openTest(record)">
                <template #icon><SendOutlined /></template>
                测试发送
              </a-button>
              <a-popconfirm
                title="确定删除该通道吗？删除后不可恢复。"
                @confirm="onDelete(record)"
              >
                <a-button type="link" size="small" class="p-0" danger>
                  <template #icon><DeleteOutlined /></template>
                  删除
                </a-button>
              </a-popconfirm>
            </a-space>
          </template>
        </template>
      </a-table>
    </a-card>

    <!-- 新增/编辑抽屉 -->
    <ChannelFormDrawer
      v-model="drawerVisible"
      :edit-data="editData"
      :scope="formScope"
      :is-enterprise-scope="formScope === 'enterprise'"
      @success="loadList"
    />

    <!-- 测试发送弹窗 -->
    <TestSendModal v-model="testVisible" :channel="activeChannel" />

    <!-- 默认规则抽屉（平台端） -->
    <DefaultRuleDrawer v-model="ruleDrawerVisible" />

    <!-- 被引用应用弹窗 -->
    <a-modal
      v-model:open="refAppsVisible"
      :title="`被引用应用 · ${refAppsChannelName}`"
      :width="480"
      :footer="null"
    >
      <a-spin :spinning="refAppsLoading" class="block py-8">
        <div v-if="refAppsList.length" class="ref-app-list">
          <div v-for="app in refAppsList" :key="app.appCode" class="ref-app-item">
            <span class="font-500">{{ app.appName }}</span>
            <span class="text-12 text-gray-400 ml-8">{{ app.appCode }}</span>
          </div>
        </div>
        <a-empty v-else description="暂无应用引用" :image="Empty.PRESENTED_IMAGE_SIMPLE" />
      </a-spin>
    </a-modal>
  </HmContainer>
</template>

<script setup>
import { ref, reactive, computed, h } from 'vue'
import { App, Empty } from 'antdv-next'
import {
  PlusOutlined, SearchOutlined, ReloadOutlined, EditOutlined, DeleteOutlined,
  SendOutlined, MailOutlined, MessageOutlined, WhatsAppOutlined, SettingOutlined,
} from '@antdv-next/icons'
import HmContainer from '@/layouts/hmContainer.vue'
import { useAppStore } from '@/stores/app.js'
import {
  getChannelList, toggleChannelStatus, deleteChannel, getChannelReferencedApps,
} from '@/api/verification.js'
import ChannelFormDrawer from './components/ChannelFormDrawer.vue'
import TestSendModal from './components/TestSendModal.vue'
import DefaultRuleDrawer from './components/DefaultRuleDrawer.vue'
import {
  CHANNEL_TYPES, CHANNEL_TYPE_MAP, REGIONS, REGION_MAP, STATUS_MAP,
  getProviderLabel, formatTime,
} from '../constants.js'

const appStore = useAppStore()
const { message, modal } = App.useApp()

const isPlatform = computed(() => appStore.isPlatform)

// ---------- Tabs（平台端：平台通道 / 企业通道；企业端：本企业通道 / 平台通道只读） ----------
const tabItems = computed(() => isPlatform.value
    ? [{ key: 'platform', label: '平台通道' }, { key: 'enterprise', label: '企业通道' }]
    : [{ key: 'enterprise', label: '本企业通道' }, { key: 'platformReadonly', label: '平台通道（只读）' }]
)
const activeTab = ref(isPlatform.value ? 'platform' : 'enterprise')
const isReadonly = computed(() => !isPlatform.value && activeTab.value === 'platformReadonly')
const currentScope = computed(() => (activeTab.value === 'platform' || activeTab.value === 'platformReadonly') ? 'platform' : 'enterprise')

const scopeTip = computed(() => {
    if (isPlatform.value) {
        if (activeTab.value === 'enterprise') return '平台管理员可查看并代维护全部企业通道；企业通道仅限所属企业应用使用'
        return '平台级通道可供所有企业应用选用；企业通道仅限所属企业应用使用'
    }
    if (activeTab.value === 'platformReadonly') return '平台通道为只读参考，不可编辑；如需使用请在应用验证码配置中选用'
    return '企业通道仅限本企业应用使用；平台通道为只读参考'
})

const showCompanyFilter = computed(() =>
    isPlatform.value && activeTab.value === 'enterprise'
)

// ---------- 筛选与列表 ----------
const filters = reactive({
    type: undefined,
    region: undefined,
    status: undefined,
    keyword: '',
    companyName: undefined,
})
const typeFilterOptions = CHANNEL_TYPES.map(t => ({ label: t.label, value: t.value }))
const regionFilterOptions = REGIONS.map(r => ({ label: r.label, value: r.value }))
const statusFilterOptions = [
    { label: '启用', value: 1 },
    { label: '停用', value: 0 },
]
const companyOptions = [
    { label: '示例智能科技有限公司', value: '示例智能科技有限公司' },
    { label: '另一家企业有限公司', value: '另一家企业有限公司' },
]

const page = ref(1)
const pageSize = ref(10)
const total = ref(0)
const list = ref([])
const loading = ref(false)
const loadError = ref(false)

const pagination = computed(() => ({
    current: page.value,
    pageSize: pageSize.value,
    total: total.value,
    showSizeChanger: true,
    pageSizeOptions: ['10', '20', '50', '100'],
    showTotal: (t) => `共 ${t} 条`,
}))

const buildQuery = () => {
    const q = {
        scope: currentScope.value,
        page: page.value,
        pageSize: pageSize.value,
    }
    if (filters.type) q.type = filters.type
    if (filters.region) q.region = filters.region
    if (filters.status === 0 || filters.status === 1) q.status = filters.status
    if (filters.keyword?.trim()) q.keyword = filters.keyword.trim()
    if (showCompanyFilter.value && filters.companyName) q.companyName = filters.companyName
    return q
}

const loadList = async () => {
    loading.value = true
    loadError.value = false
    try {
        const res = await getChannelList(buildQuery())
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

const handleSearch = () => {
    page.value = 1
    loadList()
}

const handleReset = () => {
    Object.assign(filters, { type: undefined, region: undefined, status: undefined, keyword: '', companyName: undefined })
    page.value = 1
    loadList()
}

const handleTabChange = () => {
    // 切换视角后清理企业筛选并重置分页
    filters.companyName = undefined
    page.value = 1
    loadList()
}

const handleTableChange = (pager) => {
    page.value = pager.current
    pageSize.value = pager.pageSize
    loadList()
}

// ---------- 表格列 ----------
const typeIconMap = {
    email: MailOutlined,
    sms: MessageOutlined,
    whatsapp: WhatsAppOutlined,
}
const typeIcon = (type) => {
    const Icon = typeIconMap[type] || MailOutlined
    return h(Icon)
}

const columns = computed(() => {
    const cols = [
        { title: '通道名称', key: 'name', width: 160 },
        { title: '通道类型', key: 'type', width: 110 },
        { title: '供应商', key: 'provider', width: 115 },
        { title: '区域标签', key: 'region', width: 90, align: 'center' },
    ]
    if (isPlatform.value) {
        cols.push({ title: '归属', key: 'owner', width: 120 })
    }
    cols.push(
        { title: '状态', key: 'status', width: 80, align: 'center' },
        { title: '被引用应用', key: 'referencedCount', width: 110, align: 'center' },
        { title: '剩余额度', key: 'quota', width: 130, align: 'center' },
        { title: '更新时间', key: 'updatedAt', width: 155 },
    )
    if (!isReadonly.value) {
        cols.push({ title: '操作', key: 'action', width: 235, fixed: 'right' })
    }
    return cols
})

const isQuotaLow = (quota) => !!quota?.supported && quota.total > 0 && quota.remaining / quota.total < 0.1

const columnsWidth = computed(() => columns.value.reduce((s, c) => s + (c.width || 120), 0) + 40)

// ---------- 启停 ----------
const toggleLoadingId = ref(null)
const onToggle = (record, checked) => {
    const nextStatus = checked ? 1 : 0
    const title = checked ? '启用通道' : '停用通道'
    const content = checked
        ? `启用后该通道可被应用配置选用，确定启用【${record.name}】吗？`
        : `停用后已配置该通道的应用将不再使用该通道，确定停用【${record.name}】吗？`
    modal.confirm({
        title,
        content,
        okText: '确定',
        cancelText: '取消',
        onOk: async () => {
            toggleLoadingId.value = record.id
            try {
                const res = await toggleChannelStatus(record.id, nextStatus)
                if (res.code === 0) {
                    message.success(checked ? '已启用' : '已停用')
                }
            } finally {
                toggleLoadingId.value = null
                loadList()
            }
        },
    })
}

// ---------- 删除 ----------
const onDelete = async (record) => {
    try {
        const res = await deleteChannel(record.id)
        if (res.code === 0) {
            message.success('删除成功')
            if (list.value.length === 1 && page.value > 1) page.value -= 1
            loadList()
        }
    } catch (e) {
        message.error('删除失败，请重试')
    }
}

// ---------- 抽屉 / 弹窗 ----------
const drawerVisible = ref(false)
const editData = ref(null)
const formScope = ref('platform')

const openCreate = () => {
    editData.value = null
    formScope.value = currentScope.value === 'enterprise' ? 'enterprise' : 'platform'
    drawerVisible.value = true
}

const openEdit = (record) => {
    editData.value = record
    formScope.value = record.scope
    drawerVisible.value = true
}

const activeChannel = ref(null)
const testVisible = ref(false)
const ruleDrawerVisible = ref(false)

const openTest = (record) => {
    activeChannel.value = record
    testVisible.value = true
}

// ---------- 被引用应用 ----------
const refAppsVisible = ref(false)
const refAppsLoading = ref(false)
const refAppsList = ref([])
const refAppsChannelName = ref('')

const openRefApps = async (record) => {
    refAppsChannelName.value = record.name
    refAppsVisible.value = true
    refAppsLoading.value = true
    refAppsList.value = []
    try {
        const res = await getChannelReferencedApps(record.id)
        if (res.code === 0) refAppsList.value = res.data || []
    } finally {
        refAppsLoading.value = false
    }
}

loadList()
</script>

<style scoped lang="scss">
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

.ref-app-list {
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding: 4px 0;
}

.ref-app-item {
    padding: 6px 10px;
    background: #fafafa;
    border-radius: 6px;
    font-size: 13px;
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
