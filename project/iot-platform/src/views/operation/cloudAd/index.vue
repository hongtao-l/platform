<template>
    <hmContainer>
        <a-alert type="info" show-icon :closable="false" class="mb-16">
            <template #title>
                <div>本页仅负责云存广告配置存储与全量下发；是否展示由 SaaS 按设备消息场景实时决策。</div>
                <div>配置按企业隔离：一个企业一份总开关及其下的规则列表。总开关关闭时该企业所有规则均不生效。</div>
            </template>
        </a-alert>

        <!-- 企业选择：仅平台端可见；企业端固定为当前登录企业 -->
        <a-card v-if="isPlatform" variant="borderless" class="mb-12">
            <div class="config-row">
                <div>
                    <div class="config-title">企业</div>
                    <div class="hint-text">切换企业后分别维护该企业的总开关与规则，互不影响。</div>
                </div>
                <CompanyAllSelect
                    v-model="companyId"
                    placeholder="请选择企业"
                    style="width: 320px"
                    @change="handleCompanyChange"
                />
            </div>
        </a-card>

        <!-- 总开关 -->
        <a-card variant="borderless" class="mb-12">
            <div class="config-row">
                <div>
                    <div class="config-title">云存广告总开关</div>
                    <div class="hint-text">关闭后该企业设备消息详情页不再展示广告，规则配置会保留，可随时重新开启。</div>
                </div>
                <a-space :size="16">
                    <a-radio-group v-model:value="configForm.enabled" :disabled="configLoading">
                        <a-radio :value="1">有广告</a-radio>
                        <a-radio :value="0">无广告</a-radio>
                    </a-radio-group>
                    <a-button v-hasPermi="'operation:cloudAd:edit'" type="primary" :loading="configSaving" @click="saveConfig">保存</a-button>
                </a-space>
            </div>
            <div class="config-meta hint-text">
                最后操作人：{{ config.updatedBy || '-' }}　最后保存时间：{{ fmtUnix(config.savedAt) }}
            </div>
        </a-card>

        <!-- 规则列表 -->
        <a-card variant="borderless">
            <a-form layout="inline" class="mb-12" @submit.prevent>
                <a-form-item>
                    <a-input
                        v-model:value="keyword"
                        placeholder="请输入规则名称"
                        allow-clear
                        style="width: 240px"
                        @press-enter="getList"
                    />
                </a-form-item>
                <a-form-item>
                    <a-space :size="8">
                        <a-button type="primary" @click="getList">
                            <template #icon><SearchOutlined /></template>查询
                        </a-button>
                        <a-button @click="handleReset">
                            <template #icon><ReloadOutlined /></template>重置
                        </a-button>
                    </a-space>
                </a-form-item>
            </a-form>

            <div class="flex justify-between items-center mb-12">
                <span class="count-text">共 {{ list.length }} 条，按优先级从高到低排列（上限 200 条）</span>
                <a-button v-hasPermi="'operation:cloudAd:add'" type="primary" @click="openCreate">
                    <template #icon><PlusOutlined /></template>新增规则
                </a-button>
            </div>

            <a-table
                :data-source="list"
                :columns="columns"
                :loading="loading"
                bordered
                row-key="id"
                :scroll="{ x: 2060 }"
                :pagination="false"
            >
                <template #bodyCell="{ column, record }">
                    <template v-if="column.key === 'name'">
                        <div class="cell-title" :title="record.name">{{ record.name }}</div>
                    </template>
                    <template v-else-if="column.key === 'locationKey'">
                        <span>{{ record.locationKey }}</span>
                    </template>
                    <template v-else-if="column.key === 'action'">
                        <a-tag :color="record.action === 1 ? 'green' : 'default'">
                            {{ record.action === 1 ? '展示' : '隐藏' }}
                        </a-tag>
                    </template>
                    <template v-else-if="column.key === 'registerDate'">
                        {{ registerDateText(record) }}
                    </template>
                    <template v-else-if="column.key === 'countries'">
                        <span v-if="!record.countries?.length" class="hint-text">全部</span>
                        <a-tooltip v-else :title="record.countries.map((c) => c.name).join('、')">
                            <span>{{ summaryText(record.countries.map((c) => c.name)) }}</span>
                        </a-tooltip>
                    </template>
                    <template v-else-if="column.key === 'products'">
                        <span v-if="!record.productIds?.length" class="hint-text">全部</span>
                        <a-tooltip v-else :title="productText(record.productIds, true)">
                            <span>{{ productText(record.productIds) }}</span>
                        </a-tooltip>
                    </template>
                    <template v-else-if="column.key === 'dids'">
                        <span v-if="!record.dids?.length" class="hint-text">全部</span>
                        <a-tooltip v-else :title="record.dids.join('、')">
                            <span>{{ summaryText(record.dids) }}</span>
                        </a-tooltip>
                    </template>
                    <template v-else-if="column.key === 'apps'">
                        <span v-if="!record.appIds?.length" class="hint-text">全部</span>
                        <a-tooltip v-else :title="appText(record.appIds, true)">
                            <span>{{ appText(record.appIds) }}</span>
                        </a-tooltip>
                    </template>
                    <template v-else-if="column.key === 'status'">
                        <a-switch
                            :checked="record.status === 1"
                            checked-children="启用"
                            un-checked-children="停用"
                            :loading="statusLoadingId === record.id"
                            @change="(checked) => toggleStatus(record, checked)"
                        />
                    </template>
                    <template v-else-if="column.key === 'lastSavedAt'">
                        {{ fmtUnix(record.lastSavedAt) }}
                    </template>
                    <template v-else-if="column.key === 'updatedBy'">
                        {{ record.updatedBy || '-' }}
                    </template>
                    <template v-else-if="column.key === 'actionCol'">
                        <a-button v-hasPermi="'operation:cloudAd:edit'" type="link" size="small" class="p-0" @click="openEdit(record)">
                            <template #icon><EditOutlined /></template>编辑
                        </a-button>
                    </template>
                </template>
            </a-table>
        </a-card>

        <RuleDrawer
            v-model:open="drawerOpen"
            :rule="editRule"
            :company-id="companyId"
            @saved="getList"
        />
    </hmContainer>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { message, Modal } from 'antdv-next'
import {
    EditOutlined,
    PlusOutlined,
    ReloadOutlined,
    SearchOutlined,
} from '@antdv-next/icons'
import { fmtUnix } from '@/utils/index.js'
import { getAllCompanies } from '@/api/company.js'
import {
    getCloudAdConfig,
    listCloudAdRule,
    updateCloudAdConfig,
    updateCloudAdRuleStatus,
} from '@/api/operation/cloudAd.js'
import CompanyAllSelect from '@/components/select/companyAllSelect.vue'
import { useAppStore } from '@/stores/app.js'
import RuleDrawer from './components/RuleDrawer.vue'

const appStore = useAppStore()
/** 平台端可切换任意企业；企业端只能用当前登录企业 */
const isPlatform = computed(() => appStore.isPlatform)

const columns = [
    { title: '规则名称', dataIndex: 'name', key: 'name', width: 180, fixed: 'left' },
    { title: '广告位标识', dataIndex: 'locationKey', key: 'locationKey', width: 160 },
    { title: '广告动作', key: 'action', width: 100 },
    { title: '注册日期', key: 'registerDate', width: 200 },
    { title: '国家', key: 'countries', width: 180 },
    { title: '产品', key: 'products', width: 220 },
    { title: '设备ID', key: 'dids', width: 200 },
    { title: 'APP', key: 'apps', width: 200 },
    { title: '优先级', dataIndex: 'priority', key: 'priority', width: 90 },
    { title: '状态', key: 'status', width: 100 },
    { title: '最后保存时间', dataIndex: 'lastSavedAt', key: 'lastSavedAt', width: 170 },
    { title: '最后修改人', dataIndex: 'updatedBy', key: 'updatedBy', width: 120 },
    { title: '操作', key: 'actionCol', width: 90, fixed: 'right' },
]

// ==================== 企业 ====================
const companyId = ref('')

async function initCompany() {
    // 企业端：固定当前登录企业，不展示企业选择
    if (!isPlatform.value) {
        companyId.value = appStore.companyId || ''
        if (companyId.value) await loadAll()
        return
    }
    const res = await getAllCompanies()
    if (res.code === 0) {
        const first = (res.data?.list || [])[0]
        if (first) {
            companyId.value = first.companyId
            await loadAll()
        }
    }
}

function handleCompanyChange() {
    keyword.value = ''
    list.value = []
    config.value = { enabled: 1, saveSeq: 0, updatedBy: '', savedAt: 0 }
    configForm.value.enabled = 1
    loadAll()
}

function loadAll() {
    if (!companyId.value) return
    getConfig()
    getList()
}

// ==================== 总开关 ====================
const config = ref({ enabled: 1, saveSeq: 0, updatedBy: '', savedAt: 0 })
const configForm = ref({ enabled: 1 })
const configLoading = ref(false)
const configSaving = ref(false)

async function getConfig() {
    if (!companyId.value) return
    configLoading.value = true
    try {
        const res = await getCloudAdConfig({ companyId: companyId.value })
        if (res.code === 0) {
            config.value = res.data || config.value
            configForm.value.enabled = res.data?.enabled ?? 1
        }
    } finally {
        configLoading.value = false
    }
}

function saveConfig() {
    if (configForm.value.enabled === 0 && config.value.enabled === 1) {
        Modal.confirm({
            title: '确认关闭云存广告？',
            content: '关闭后设备消息详情页不再展示广告；规则配置会保留，可随时重新开启。',
            okText: '确认关闭',
            okType: 'danger',
            cancelText: '取消',
            onOk: doSaveConfig,
        })
        return
    }
    doSaveConfig()
}

async function doSaveConfig() {
    configSaving.value = true
    try {
        const res = await updateCloudAdConfig({
            companyId: companyId.value,
            enabled: configForm.value.enabled,
        })
        if (res.code === 0) {
            message.success('保存成功，配置将用于后续设备消息广告决策')
            await getConfig()
        }
    } finally {
        configSaving.value = false
    }
}

// ==================== 规则列表 ====================
const keyword = ref('')
const list = ref([])
const loading = ref(false)
const statusLoadingId = ref(null)

async function getList() {
    if (!companyId.value) return
    loading.value = true
    try {
        const res = await listCloudAdRule({
            companyId: companyId.value,
            keyword: keyword.value.trim(),
        })
        if (res.code === 0) {
            list.value = res.data?.list || []
        }
    } finally {
        loading.value = false
    }
}

function handleReset() {
    keyword.value = ''
    getList()
}

// ==================== 展示格式化 ====================
function registerDateText(record) {
    const start = record.registerDateStart
    const end = record.registerDateEnd
    if (!start && !end) return '全部'
    if (start && end) return `${start} ~ ${end}`
    return start ? `${start} 起` : `至 ${end}`
}

function summaryText(items, max = 3) {
    const arr = items || []
    if (arr.length <= max) return arr.join('、')
    return `${arr.slice(0, max).join('、')} 等 ${arr.length} 个`
}

function productText(items, full = false) {
    const arr = (items || []).map((p) => `${p.name || p.id}(${p.id})`)
    return full ? arr.join('、') : summaryText(arr)
}

function appText(items, full = false) {
    const arr = (items || []).map((a) => a.appName || a.appId)
    return full ? arr.join('、') : summaryText(arr)
}

// ==================== 启停 ====================
function toggleStatus(record, checked) {
    const target = checked ? 1 : 0
    Modal.confirm({
        title: target === 1 ? '确认启用该规则？' : '确认停用该规则？',
        content:
            target === 1
                ? '启用后该规则将参与云存广告决策。'
                : '停用后该规则不参与决策，配置会保留。',
        okText: '确认',
        cancelText: '取消',
        onOk: async () => {
            statusLoadingId.value = record.id
            try {
                const res = await updateCloudAdRuleStatus({
                    id: record.id,
                    companyId: companyId.value,
                    status: target,
                    version: record.version,
                })
                if (res.code === 0) {
                    message.success(target === 1 ? '已启用' : '已停用')
                }
            } finally {
                statusLoadingId.value = null
            }
            // 无论成功、版本冲突还是失败，都回读列表，保证开关与后端一致
            getList()
        },
    })
}

// ==================== 抽屉 ====================
const drawerOpen = ref(false)
const editRule = ref(null)

function openCreate() {
    if (!companyId.value) {
        message.warning('请先选择企业')
        return
    }
    editRule.value = null
    drawerOpen.value = true
}

function openEdit(record) {
    editRule.value = record
    drawerOpen.value = true
}

onMounted(() => {
    initCompany()
})
</script>

<style scoped>
.config-row {
    display: flex;
    justify-content: space-between;
    align-items: center;
}
.config-title {
    font-size: 15px;
    font-weight: 500;
    color: #303133;
}
.config-meta {
    margin-top: 12px;
    padding-top: 12px;
    border-top: 1px solid #ebeef5;
}
.cell-title {
    font-weight: 500;
    color: #303133;
}
.count-text {
    color: #606266;
}
.hint-text {
    color: #909399;
}
</style>
