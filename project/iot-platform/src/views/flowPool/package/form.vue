<script setup>
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { App } from 'antdv-next'
import { CheckOutlined, CloseOutlined } from '@antdv-next/icons'
import TipContent from '@/components/TipContent/index.vue'
import { useAppStore } from '@/stores/app.js'
import { getAllCompanies } from '@/api/company.js'
import {
    getAppTree,
    getCategoryTree,
    getMerchantOptions,
    getPackageDetail,
    savePackage,
} from '@/api/flowPool/package.js'
import {
    PAYMENT_CHANNEL,
    PACKAGE_TYPE_OPTIONS,
    QUOTA_VALIDITY_UNIT_OPTIONS,
    REGION,
    SUB_VALIDITY_UNIT_OPTIONS,
    SYSTEM_PLATFORM_TYPE,
} from '../constants.js'

const router = useRouter()
const appStore = useAppStore()
const { message } = App.useApp()

const props = defineProps({
    packageId: { type: Number, default: undefined },
    companyId: { type: String, default: '' },
    defaultCategoryId: { type: Number, default: undefined },
})
const emit = defineEmits(['success', 'cancel'])

const isPlatform = computed(() => appStore.isPlatform)
const isDetail = computed(() => Boolean(props.packageId))
const packageId = computed(() => props.packageId)

const formRef = ref()
const loading = ref(false)
const saving = ref(false)

const companyId = ref('0')
const companyName = ref('')
const companySelectOptions = ref([])

const categoryTreeData = ref([])
const merchantOptions = ref([])
const appTreeData = ref([])
const appNodeMap = ref({})
const paymentConfig = reactive({})

const form = reactive({
    packageName: '',
    categoryId: undefined,
    merchantConfigId: undefined,
    packageType: 1,
    quotaGb: undefined,
    validityValue: undefined,
    validityUnit: 2,
    priceCny: undefined,
    priceUsd: undefined,
    selectedAppIds: [],
})

const rules = {
    packageName: [{ required: true, message: '请输入套餐名称', trigger: 'blur' }],
    merchantConfigId: [{ required: true, message: '请选择卡商', trigger: 'change' }],
    selectedAppIds: [{ required: true, type: 'array', message: '请选择投放 App', trigger: 'change' }],
    validityValue: [{ required: true, message: '请输入有效期', trigger: 'change' }],
    priceCny: [{ required: true, message: '请输入人民币售价', trigger: 'change' }],
    priceUsd: [{ required: true, message: '请输入美元售价', trigger: 'change' }],
}

const validityUnitOptions = computed(() =>
    Number(form.packageType) === 2 ? SUB_VALIDITY_UNIT_OPTIONS : QUOTA_VALIDITY_UNIT_OPTIONS,
)

const categorySelectData = computed(() => {
    const transform = (list) => (list || []).map((item) => ({
        value: item.id,
        title: item.name,
        children: transform(item.children),
    }))
    return transform(categoryTreeData.value)
})

const merchantSelectOptions = computed(() =>
    merchantOptions.value.map((item) => ({
        label: item.poolName ? `${item.merchantName}（${item.poolName}）` : item.merchantName,
        value: item.id,
    })),
)

function extractList(res) {
    const data = res?.data
    if (Array.isArray(data)) return data
    return data?.list || data?.tree || data?.apps || []
}

function normalizeAppTree(apps) {
    const map = {}
    const tree = apps.map((app) => {
        const nodes = (app.nodes || []).map((node) => {
            const systemRegion = `${SYSTEM_PLATFORM_TYPE[node.platformType] || node.platformType || ''}-${REGION[node.region] || node.region || ''}`
            map[node.appId] = {
                appId: node.appId,
                appCode: node.appCode || app.appCode,
                appName: node.appName || app.appName,
                platformType: node.platformType,
                region: node.region,
                systemRegion,
                paymentMethod: node.paymentMethod,
                paymentAccounts: node.paymentAccounts || [],
            }
            return {
                title: systemRegion,
                value: node.appId,
                isLeaf: true,
                selectable: true,
            }
        })
        return {
            title: app.appName || app.appCode,
            value: `app-${app.appCode}`,
            selectable: false,
            children: nodes,
        }
    }).filter((item) => item.children.length)
    return { tree, map }
}

const paymentRows = computed(() => {
    const groups = new Map()
    form.selectedAppIds.forEach((id) => {
        const node = appNodeMap.value[id]
        if (!node) return
        const key = node.appCode || node.appName
        if (!groups.has(key)) groups.set(key, [])
        groups.get(key).push(node)
    })
    const rows = []
    groups.forEach((nodes) => {
        nodes.forEach((node, index) => {
            rows.push({
                key: String(node.appId),
                appId: node.appId,
                appName: node.appName,
                appRowSpan: index === 0 ? nodes.length : 0,
                systemRegion: node.systemRegion,
                paymentMethod: node.paymentMethod,
                accounts: node.paymentAccounts || [],
            })
        })
    })
    return rows
})

const paymentColumns = [
    { title: 'App 名称', dataIndex: 'appName', key: 'appName', width: 180, onCell: (record) => ({ rowSpan: record.appRowSpan }) },
    { title: '系统区域', dataIndex: 'systemRegion', key: 'systemRegion', width: 150 },
    { title: '支付方式', key: 'paymentMethod', width: 130 },
    { title: '支付配置', key: 'paymentConfig', width: 320 },
]

function channelOptions(record) {
    const map = new Map()
    ;(record.accounts || []).forEach((account) => {
        if (!map.has(account.paymentChannel)) {
            map.set(account.paymentChannel, {
                label: PAYMENT_CHANNEL[account.paymentChannel] || String(account.paymentChannel),
                value: account.paymentChannel,
            })
        }
    })
    return [...map.values()]
}

function cascaderOptions(record) {
    const map = new Map()
    ;(record.accounts || []).forEach((account) => {
        if (!map.has(account.paymentChannel)) {
            map.set(account.paymentChannel, {
                label: PAYMENT_CHANNEL[account.paymentChannel] || String(account.paymentChannel),
                value: account.paymentChannel,
                children: [],
            })
        }
        if (account.merchantNo) {
            map.get(account.paymentChannel).children.push({
                label: account.merchantName || account.merchantNo,
                value: account.merchantNo,
            })
        }
    })
    return [...map.values()]
}

function cascaderValue(record) {
    const config = paymentConfig[record.appId] || {}
    if (!config.paymentChannel) return undefined
    return [config.paymentChannel, config.merchantNo]
}

function onCascaderChange(record, value) {
    if (Array.isArray(value) && value.length === 2) {
        paymentConfig[record.appId] = { paymentChannel: value[0], merchantNo: value[1] }
    } else {
        paymentConfig[record.appId] = { paymentChannel: undefined, merchantNo: '' }
    }
}

function onPlatformChannelChange(record, value) {
    paymentConfig[record.appId] = { paymentChannel: value, merchantNo: '' }
}

function getPaymentMethodLabel(value) {
    return value === 1 ? '企业自收款' : value === 2 ? '平台代收款' : '-'
}

function ensurePaymentDefaults() {
    form.selectedAppIds.forEach((id) => {
        const node = appNodeMap.value[id]
        if (!node) return
        if (!paymentConfig[id]) {
            const accounts = node.paymentAccounts || []
            const firstChannel = accounts.length ? accounts[0].paymentChannel : undefined
            paymentConfig[id] = {
                paymentChannel: Number(node.paymentMethod) === 2 ? firstChannel : undefined,
                merchantNo: '',
            }
        }
    })
}

watch(() => form.selectedAppIds, () => {
    ensurePaymentDefaults()
})

watch(() => form.packageType, (val) => {
    if (Number(val) === 2) {
        form.quotaGb = undefined
        if (form.validityUnit === 1) form.validityUnit = 2
    }
})

async function loadCategories() {
    const res = await getCategoryTree({ companyId: companyId.value })
    if (res.code === 0) categoryTreeData.value = extractList(res)
}

async function loadMerchants() {
    const res = await getMerchantOptions({ companyId: companyId.value })
    if (res.code === 0) merchantOptions.value = extractList(res)
}

async function loadAppTree() {
    const res = await getAppTree({ companyId: companyId.value })
    if (res.code === 0) {
        const { tree, map } = normalizeAppTree(extractList(res))
        appNodeMap.value = map
        appTreeData.value = tree
    }
}

async function loadCompanyOptions() {
    const res = await getAllCompanies()
    if (res.code !== 0) return
    const list = (res.data?.list || [])
        .filter((item) => item.companyId !== '0')
        .map((item) => ({
            label: `${item.companyName}（${item.companyId}）`,
            value: item.companyId,
        }))
    companySelectOptions.value = [{ label: '鹤梦平台（0）', value: '0' }, ...list]
}

function resetCompanyRelatedData() {
    form.categoryId = undefined
    form.merchantConfigId = undefined
    form.selectedAppIds = []
    Object.keys(paymentConfig).forEach((key) => {
        delete paymentConfig[key]
    })
    categoryTreeData.value = []
    merchantOptions.value = []
    appTreeData.value = []
    appNodeMap.value = {}
}

async function handleCompanyChange(value) {
    companyId.value = value
    resetCompanyRelatedData()
    loading.value = true
    try {
        await Promise.all([loadCategories(), loadMerchants(), loadAppTree()])
    } finally {
        loading.value = false
    }
}

async function loadDetail() {
    const res = await getPackageDetail(packageId.value)
    if (res.code !== 0) return
    const pkg = res.data?.package || {}
    const apps = res.data?.apps || []
    companyId.value = pkg.companyId || '0'
    companyName.value = pkg.companyName || ''
    form.packageName = pkg.packageName || ''
    form.categoryId = pkg.categoryId || undefined
    form.merchantConfigId = pkg.merchantConfigId || undefined
    form.packageType = Number(pkg.packageType) || 1
    form.quotaGb = pkg.quotaGb || undefined
    form.validityValue = pkg.validityValue || undefined
    form.validityUnit = Number(pkg.validityUnit) || 2
    form.priceCny = pkg.priceCny != null ? Number((Number(pkg.priceCny) / 100).toFixed(2)) : undefined
    form.priceUsd = pkg.priceUsd != null ? Number((Number(pkg.priceUsd) / 100).toFixed(2)) : undefined
    form.selectedAppIds = apps.map((item) => item.appId)
    apps.forEach((item) => {
        paymentConfig[item.appId] = {
            paymentChannel: item.paymentChannel || undefined,
            merchantNo: item.merchantNo || '',
        }
    })
}

function validateExtras() {
    if (Number(form.packageType) === 1) {
        if (!form.quotaGb || Number(form.quotaGb) <= 0) {
            message.warning('请输入大于 0 的流量额度')
            return false
        }
    }
    if (!form.selectedAppIds.length) {
        message.warning('请选择投放 App')
        return false
    }
    for (const id of form.selectedAppIds) {
        const node = appNodeMap.value[id]
        if (!node) continue
        const config = paymentConfig[id] || {}
        if (Number(node.paymentMethod) === 1) {
            if (!config.paymentChannel || !config.merchantNo) {
                message.warning(`请完善「${node.appName} ${node.systemRegion}」的支付通道与商户号`)
                return false
            }
        } else if (Number(node.paymentMethod) === 2) {
            if (!config.paymentChannel) {
                message.warning(`请完善「${node.appName} ${node.systemRegion}」的支付通道`)
                return false
            }
        }
    }
    return true
}

async function handleSave() {
    if (isDetail.value) return
    try {
        await formRef.value?.validate()
    } catch {
        return
    }
    if (!validateExtras()) return
    const apps = form.selectedAppIds
        .filter((id) => appNodeMap.value[id])
        .map((id) => {
            const config = paymentConfig[id] || {}
            return {
                appId: id,
                paymentChannel: config.paymentChannel || 0,
                merchantNo: config.merchantNo || '',
            }
        })
    saving.value = true
    try {
        const res = await savePackage({
            companyId: companyId.value,
            packageName: form.packageName.trim(),
            categoryId: form.categoryId || 0,
            merchantConfigId: form.merchantConfigId,
            packageType: Number(form.packageType),
            quotaGb: Number(form.packageType) === 1 ? Number(form.quotaGb) : 0,
            validityValue: Number(form.validityValue),
            validityUnit: Number(form.validityUnit),
            priceCny: Math.round(Number(form.priceCny) * 100),
            priceUsd: Math.round(Number(form.priceUsd) * 100),
            apps,
        })
        if (res.code === 0) {
            message.success('保存成功')
            emit('success')
        }
    } finally {
        saving.value = false
    }
}

function goMerchantConfig() {
    router.push('/applicationService/merchant/enterprise')
}

async function init() {
    loading.value = true
    try {
        if (isDetail.value) {
            await loadDetail()
        } else {
            companyId.value = props.companyId || (isPlatform.value ? '0' : appStore.companyId)
            if (isPlatform.value && companyId.value === '0') {
                companyName.value = '鹤梦平台'
            } else if (!isPlatform.value) {
                companyName.value = appStore.companyInfo?.name || ''
            }
            if (props.defaultCategoryId && Number(props.defaultCategoryId) > 0) {
                form.categoryId = Number(props.defaultCategoryId)
            }
        }
        await Promise.all([
            loadCategories(),
            loadMerchants(),
            loadAppTree(),
            isPlatform.value && !isDetail.value ? loadCompanyOptions() : Promise.resolve(),
        ])
    } finally {
        loading.value = false
    }
}

onMounted(init)
</script>

<template>
    <TipContent>
        <span>仅支持流量池卡商创建套餐！投放 App 的支付配置来自应用版本审核时的支付设置。</span>
    </TipContent>

    <a-card variant="borderless">
        <a-spin :spinning="loading">
                <a-form ref="formRef" :model="form" :rules="rules" layout="vertical" :disabled="isDetail">
                    <a-row :gutter="0">
                        <a-col :span="24">
                            <a-form-item label="所属企业" :required="isPlatform && !isDetail">
                                <a-select v-if="isPlatform && !isDetail" :value="companyId"
                                    :options="companySelectOptions" show-search option-filter-prop="label"
                                    placeholder="请选择所属企业" :style="{ width: '100%' }"
                                    @change="handleCompanyChange" />
                                <a-input v-else :value="companyName || companyId" disabled />
                            </a-form-item>
                        </a-col>
                        <a-col :span="24">
                            <a-form-item label="卡商" name="merchantConfigId">
                                <a-select v-model:value="form.merchantConfigId" :options="merchantSelectOptions"
                                    show-search option-filter-prop="label" placeholder="请先选择所属企业后再选择卡商"
                                    allow-clear :style="{ width: '100%' }" />
                                <div class="text-gray-400 text-12 mt-4">仅支持已关联流量池的卡商</div>
                            </a-form-item>
                        </a-col>
                        <a-col :span="24">
                            <a-form-item label="套餐名称" name="packageName">
                                <a-input v-model:value="form.packageName" :maxlength="100" placeholder="请输入套餐名称" />
                            </a-form-item>
                        </a-col>
                        <a-col :span="24">
                            <a-form-item label="分类" name="categoryId">
                                <a-tree-select v-model:value="form.categoryId" :tree-data="categorySelectData"
                                    show-search tree-node-filter-prop="title" allow-clear placeholder="请选择分类（非必选）"
                                    :style="{ width: '100%' }" />
                            </a-form-item>
                        </a-col>
                        <a-col :span="24">
                            <a-form-item label="套餐类型" name="packageType">
                                <a-radio-group v-model:value="form.packageType" :options="PACKAGE_TYPE_OPTIONS" />
                            </a-form-item>
                        </a-col>
                        <a-col v-if="Number(form.packageType) === 1" :span="24">
                            <a-form-item label="流量额度（G）" name="quotaGb">
                                <a-input-number v-model:value="form.quotaGb" :min="1" :precision="0"
                                    placeholder="请输入流量额度" :style="{ width: '100%' }" />
                            </a-form-item>
                        </a-col>
                        <a-col :span="24">
                            <a-form-item label="有效期" name="validityValue">
                                <div class="validity-row">
                                    <a-input-number v-model:value="form.validityValue" :min="1" :precision="0"
                                        placeholder="请输入有效期" style="flex: 1" />
                                    <a-select v-model:value="form.validityUnit" :options="validityUnitOptions"
                                        style="width: 100px" />
                                </div>
                                <div class="text-gray-400 text-12 mt-4">一个月按 30 天，一年按 365 天</div>
                            </a-form-item>
                        </a-col>
                        <a-col :span="24">
                            <a-form-item label="人民币售价（元）" name="priceCny">
                                <a-input-number v-model:value="form.priceCny" :min="0" :precision="2"
                                    placeholder="请输入人民币售价" :style="{ width: '100%' }" />
                            </a-form-item>
                        </a-col>
                        <a-col :span="24">
                            <a-form-item label="美元售价（美元）" name="priceUsd">
                                <a-input-number v-model:value="form.priceUsd" :min="0" :precision="2"
                                    placeholder="请输入美元售价" :style="{ width: '100%' }" />
                            </a-form-item>
                        </a-col>
                    </a-row>

                    <a-divider title-placement="start">投放 App（AppID 级别）</a-divider>
                    <a-form-item label="投放 App" name="selectedAppIds">
                        <a-tree-select v-model:value="form.selectedAppIds" :tree-data="appTreeData" multiple
                            tree-checkable tree-default-expand-all show-search tree-node-filter-prop="title" allow-clear
                            placeholder="请选择投放 App" :style="{ width: '100%' }" />
                    </a-form-item>

                    <a-table :data-source="paymentRows" :columns="paymentColumns" bordered row-key="key"
                        :pagination="false" :scroll="{ x: 780 }">
                        <template #bodyCell="{ column, record }">
                            <template v-if="column.key === 'paymentMethod'">
                                {{ getPaymentMethodLabel(record.paymentMethod) }}
                            </template>
                            <template v-else-if="column.key === 'paymentConfig'">
                                <a-select v-if="Number(record.paymentMethod) === 2"
                                    :value="(paymentConfig[record.appId] || {}).paymentChannel"
                                    :options="channelOptions(record)" placeholder="请选择支付通道" style="width: 100%"
                                    @change="(val) => onPlatformChannelChange(record, val)" />
                                <template v-else-if="Number(record.paymentMethod) === 1">
                                    <a-cascader v-if="record.accounts.length"
                                        :value="cascaderValue(record)" :options="cascaderOptions(record)"
                                        placeholder="请选择支付通道 / 商户号" style="width: 100%"
                                        @change="(val) => onCascaderChange(record, val)" />
                                    <a-button v-else-if="!isDetail" type="link" size="small" class="p-0" @click="goMerchantConfig">
                                        企业未配置商户号，前往《企业商户号》配置
                                    </a-button>
                                    <span v-else>-</span>
                                </template>
                                <span v-else>-</span>
                            </template>
                        </template>
                        <template #emptyText>
                            <a-empty description="请先选择投放 App" />
                        </template>
                    </a-table>

                    <div class="footer-actions">
                        <template v-if="isDetail">
                            <a-button @click="emit('cancel')">
                                <template #icon><CloseOutlined /></template>关闭
                            </a-button>
                        </template>
                        <template v-else>
                            <a-button @click="emit('cancel')">
                                <template #icon><CloseOutlined /></template>取消
                            </a-button>
                            <a-button type="primary" :loading="saving" @click="handleSave">
                                <template #icon><CheckOutlined /></template>保存
                            </a-button>
                        </template>
                    </div>
                </a-form>
            </a-spin>
        </a-card>
</template>

<style scoped>
.footer-actions {
    display: flex;
    justify-content: flex-end;
    gap: 8px;
    margin-top: 16px;
}

.validity-row {
    display: flex;
    gap: 8px;
    width: 100%;
}
</style>
