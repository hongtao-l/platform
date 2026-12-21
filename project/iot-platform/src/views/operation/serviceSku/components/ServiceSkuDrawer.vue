<script setup>
import { ref, reactive, computed, watch, nextTick } from 'vue'
import { App } from 'antdv-next'
import { DownOutlined, SettingOutlined, UserOutlined, CloseOutlined, CheckOutlined } from '@antdv-next/icons'
import { addServiceSku, updateServiceSku } from '@/api/serviceMall.js'
import { getPackageServices } from '@/api/packages/packageService.js'

const { message } = App.useApp()

// 算法配置组件：套餐本地优先生效
const packageAiIotTypeModules = import.meta.glob(
    '@/views/packageManage/template/components/aiIotType/*.vue',
    { import: 'default', eager: true }
)
const productAiIotTypeModules = import.meta.glob(
    '@/views/productManage/product/develop/step/algorithmConfig/aiIotType/*.vue',
    { import: 'default', eager: true }
)
const aiIotTypeMap = {}
for (const path in productAiIotTypeModules) {
    const match = path.match(/\/(\d+)\.vue$/)
    if (match) aiIotTypeMap[match[1]] = productAiIotTypeModules[path]
}
for (const path in packageAiIotTypeModules) {
    const match = path.match(/\/(\d+)\.vue$/)
    if (match) aiIotTypeMap[match[1]] = packageAiIotTypeModules[path]
}

const show = defineModel('show', { default: false })
const props = defineProps({
    editData: { type: Object, default: null },
})
const emit = defineEmits(['success'])

const formRef = ref()
const submitting = ref(false)
const serviceTypeList = ref([])

const form = reactive({
    serviceTypeId: '',
    algorithmConfigs: {},
    name: '',
    applicationDirection: 2,
    dailyPriceCny: '',
    dailyPriceUsd: '',
    monthBasePriceCny: '',
    monthBasePriceUsd: '',
    sdkVersionLimit: 1,
    sdkVersionStart: '',
    sdkVersionEnd: '',
    isOpenToEnterprise: 1,
})

const rules = computed(() => ({
    serviceTypeId: [{ required: true, message: '请选择服务类型', trigger: 'change' }],
    name: [{ required: true, message: '请输入服务 SKU 名称', trigger: 'blur' }],
    dailyPriceCny: [{ required: true, message: '请输入国内每日单价', trigger: 'blur' }],
    dailyPriceUsd: [{ required: true, message: '请输入海外每日单价', trigger: 'blur' }],
}))

const drawerTitle = computed(() => (props.editData?.id ? '编辑服务 SKU' : '新增服务 SKU'))

const collapsedMap = reactive({})
function toggleCollapse(key) {
    collapsedMap[key] = !collapsedMap[key]
}

function getAlgorithmComponent(id) {
    return aiIotTypeMap[id] || aiIotTypeMap[String(id)] || null
}

const currentServiceInfo = computed(() => {
    if (!form.serviceTypeId) return null
    return serviceTypeList.value.find(s => String(s.serviceId) === String(form.serviceTypeId)) || null
})

const currentServiceAlgorithmOptions = computed(() => {
    if (!currentServiceInfo.value) return []
    let algorithms = []
    try { algorithms = JSON.parse(currentServiceInfo.value.aiiotTypeConfig || '[]') } catch { algorithms = [] }
    return algorithms
})

const agentAlgorithms = computed(() =>
    currentServiceAlgorithmOptions.value.filter(a => a.AlgorithmType === 4003)
)

const iotAlgorithms = computed(() => {
    const list = currentServiceAlgorithmOptions.value.filter(a => a.AlgorithmType !== 4003)
    if (agentAlgorithms.value.length) {
        if (!list.find(a => a.AlgorithmType === 1011 || a.AlgorithmType === '1011'))
            list.push({ AlgorithmType: 1011, AIIoTName: '云端抓图', Config: {} })
        if (!list.find(a => a.AlgorithmType === 1013 || a.AlgorithmType === '1013'))
            list.push({ AlgorithmType: 1013, AIIoTName: '事件记录', Config: {} })
    }
    return list
})

const allDisplayAlgorithms = computed(() => [...agentAlgorithms.value, ...iotAlgorithms.value])

async function loadServiceTypes() {
    try {
        const res = await getPackageServices()
        if (res.code === 0) {
            const list = res.data?.list || res.data || []
            serviceTypeList.value = Array.isArray(list) ? list : []
        }
    } catch { /* ignore */ }
}

watch(() => form.serviceTypeId, () => {
    form.algorithmConfigs = {}
    allDisplayAlgorithms.value.forEach(algo => {
        if (!form.algorithmConfigs[algo.AlgorithmType]) {
            form.algorithmConfigs[algo.AlgorithmType] = algo.Config && Object.keys(algo.Config).length ? { ...algo.Config } : {}
        }
        if (!(algo.AlgorithmType in collapsedMap)) {
            collapsedMap[algo.AlgorithmType] = !getAlgorithmComponent(algo.AlgorithmType)
        }
    })
})

function yuanToFen(yuan) {
    return Math.round(Number(yuan) * 100)
}
function fenToYuan(fen) {
    return (Number(fen) / 100).toFixed(2)
}

function resetForm() {
    form.serviceTypeId = ''
    form.algorithmConfigs = {}
    form.name = ''
    form.applicationDirection = 2
    form.dailyPriceCny = ''
    form.dailyPriceUsd = ''
    form.monthBasePriceCny = ''
    form.monthBasePriceUsd = ''
    form.sdkVersionLimit = 1
    form.sdkVersionStart = ''
    form.sdkVersionEnd = ''
    form.isOpenToEnterprise = 1
}

async function handleOpen() {
    resetForm()
    await loadServiceTypes()
    if (props.editData?.id) {
        const d = props.editData
        form.serviceTypeId = d.serviceTypeId
        await nextTick()
        let savedConfigs = []
        try { savedConfigs = JSON.parse(d.serviceConfig || '[]') } catch { savedConfigs = [] }
        savedConfigs.forEach(c => {
            if (c.Config) {
                form.algorithmConfigs[c.AlgorithmType] = { ...form.algorithmConfigs[c.AlgorithmType], ...c.Config }
            }
        })
        form.name = d.name || ''
        form.applicationDirection = d.applicationDirection ?? 2
        form.dailyPriceCny = fenToYuan(d.dailyPriceCny || 0)
        form.dailyPriceUsd = fenToYuan(d.dailyPriceUsd || 0)
        form.monthBasePriceCny = fenToYuan(d.monthBasePriceCny || 0)
        form.monthBasePriceUsd = fenToYuan(d.monthBasePriceUsd || 0)
        form.sdkVersionLimit = d.sdkVersionLimit ?? 1
        form.sdkVersionStart = d.sdkVersionStart || ''
        form.sdkVersionEnd = d.sdkVersionEnd || ''
        form.isOpenToEnterprise = d.isOpenToEnterprise ?? 1
    }
}

async function handleSubmit() {
    try { await formRef.value?.validate() } catch { return }
    if (yuanToFen(form.dailyPriceCny) <= 0 || yuanToFen(form.dailyPriceUsd) <= 0) {
        message.warning('国内与海外每日单价必须大于 0')
        return
    }
    submitting.value = true
    try {
        const serviceConfig = allDisplayAlgorithms.value.map(algo => ({
            AlgorithmType: algo.AlgorithmType,
            AIIoTName: algo.AIIoTName,
            Config: form.algorithmConfigs[algo.AlgorithmType] || {},
        }))
        const payload = {
            name: form.name,
            serviceTypeId: String(form.serviceTypeId),
            applicationDirection: form.applicationDirection,
            dailyPriceCny: yuanToFen(form.dailyPriceCny),
            dailyPriceUsd: yuanToFen(form.dailyPriceUsd),
            monthBasePriceCny: yuanToFen(form.monthBasePriceCny || 0),
            monthBasePriceUsd: yuanToFen(form.monthBasePriceUsd || 0),
            sdkVersionLimit: form.sdkVersionLimit,
            sdkVersionStart: form.sdkVersionLimit === 2 ? parseInt(form.sdkVersionStart) || 0 : 0,
            sdkVersionEnd: form.sdkVersionLimit === 2 ? parseInt(form.sdkVersionEnd) || 0 : 0,
            serviceConfig: JSON.stringify(serviceConfig),
            isOpenToEnterprise: form.isOpenToEnterprise,
        }
        const res = props.editData?.id
            ? await updateServiceSku({ id: props.editData.id, ...payload })
            : await addServiceSku(payload)
        if (res.code === 0) {
            message.success(props.editData?.id ? '保存成功' : '新增成功')
            show.value = false
            emit('success')
        }
    } catch { /* ignore */ } finally {
        submitting.value = false
    }
}

watch(show, (val) => {
    if (val) handleOpen()
})
</script>

<template>
    <a-drawer v-model:open="show" :title="drawerTitle" :size="900" placement="right"
        :mask="{ closable: false }" destroy-on-hidden>
        <a-form ref="formRef" :model="form" :rules="rules" layout="vertical" :disabled="submitting">
            <div class="section-title mb-12">
                <span class="section-bar"></span>
                <span class="font-600 text-16">选择服务类型</span>
            </div>

            <a-form-item label="服务类型" name="serviceTypeId">
                <a-select v-model:value="form.serviceTypeId" placeholder="请选择服务类型" class="w-full" show-search
                    option-filter-prop="label"
                    :options="serviceTypeList.map(st => ({ label: st.serviceName, value: String(st.serviceId) }))" />
                <div class="text-gray-400 text-12 mt-4">服务类型与《套餐服务管理》一致为单选；服务商城封装套餐时可组合多个服务 SKU</div>
            </a-form-item>

            <template v-if="agentAlgorithms.length">
                <div v-for="algo in agentAlgorithms" :key="algo.AlgorithmType">
                    <component v-if="getAlgorithmComponent(algo.AlgorithmType)"
                        :is="getAlgorithmComponent(algo.AlgorithmType)" :serviceId="form.serviceTypeId"
                        v-model:config="form.algorithmConfigs[algo.AlgorithmType]" />
                    <a-empty v-else description="暂无配置项" :styles="{ image: { height: '40px' } }" />
                </div>
            </template>

            <template v-if="iotAlgorithms.length">
                <div class="section-title mt-24 mb-12">
                    <span class="section-bar"></span>
                    <span class="font-600 text-16">关联算法参数配置</span>
                </div>
                <a-alert type="info" :closable="false" show-icon class="mb-16"
                    message="以下算法由所选服务类型自动关联，仅支持修改参数值。" />
                <div class="service-group">
                    <div class="service-group-header">
                        <span class="dot"></span>
                        <span class="font-600">{{ currentServiceInfo?.serviceName || '算法配置' }}</span>
                    </div>
                    <div class="service-group-body">
                        <div v-for="algo in iotAlgorithms" :key="algo.AlgorithmType" class="model-config-card">
                            <div class="model-config-header" @click="toggleCollapse(algo.AlgorithmType)">
                                <DownOutlined class="collapse-arrow"
                                    :class="{ 'is-collapsed': collapsedMap[algo.AlgorithmType] }" />
                                <a-tag color="blue" class="ml-8">{{ algo.AlgorithmType }}</a-tag>
                                <span class="ml-8">{{ algo.AIIoTName }}</span>
                                <a-tag v-if="!getAlgorithmComponent(algo.AlgorithmType)" color="default"
                                    class="ml-auto">无配置项</a-tag>
                            </div>
                            <div v-show="!collapsedMap[algo.AlgorithmType]" class="model-config-body">
                                <component v-if="getAlgorithmComponent(algo.AlgorithmType)"
                                    :is="getAlgorithmComponent(algo.AlgorithmType)" :serviceId="form.serviceTypeId"
                                    v-model:config="form.algorithmConfigs[algo.AlgorithmType]" />
                                <a-empty v-else description="暂无配置项" :styles="{ image: { height: '40px' } }" />
                            </div>
                        </div>
                    </div>
                </div>
            </template>
            <a-alert v-if="!agentAlgorithms.length && !iotAlgorithms.length" type="warning" message="请先选择服务类型" />

            <div class="section-title mt-24 mb-12">
                <span class="section-bar"></span>
                <span class="font-600 text-16">基础属性</span>
            </div>

            <a-form-item label="服务 SKU 名称" name="name">
                <a-input v-model:value="form.name" placeholder="输入服务 SKU 名称" :maxlength="40" show-count />
            </a-form-item>

            <a-form-item label="应用方向">
                <a-radio-group v-model:value="form.applicationDirection" option-type="button"
                    :options="[{ label: '设备套餐', value: 1 }, { label: '用户套餐', value: 2 }]">
                    <template #labelRender="{ item }">
                        <SettingOutlined v-if="item.value === 1" class="mr-4" />
                        <UserOutlined v-else class="mr-4" />{{ item.label }}
                    </template>
                </a-radio-group>
            </a-form-item>

            <div class="section-title mt-24 mb-12">
                <span class="section-bar"></span>
                <span class="font-600 text-16">商务底价设置</span>
            </div>
            <a-alert type="warning" :closable="false" show-icon class="mb-16"
                message="服务商城按此 SKU 售卖，平台成本 = 每日单价 × 开通天数（跨月不影响）" />

            <a-row :gutter="16">
                <a-col :span="12">
                    <a-form-item label="每日单价 (国内)" name="dailyPriceCny">
                        <a-input v-model:value="form.dailyPriceCny" placeholder="0.00">
                            <template #prefix>¥</template>
                            <template #suffix>元/天</template>
                        </a-input>
                    </a-form-item>
                </a-col>
                <a-col :span="12">
                    <a-form-item label="每日单价 (海外)" name="dailyPriceUsd">
                        <a-input v-model:value="form.dailyPriceUsd" placeholder="0.00">
                            <template #prefix>$</template>
                            <template #suffix>美元/天</template>
                        </a-input>
                    </a-form-item>
                </a-col>
            </a-row>

            <a-row :gutter="16">
                <a-col :span="12">
                    <a-form-item label="单月底价 (国内)">
                        <a-input v-model:value="form.monthBasePriceCny" placeholder="0.00">
                            <template #prefix>¥</template>
                            <template #suffix>元</template>
                        </a-input>
                    </a-form-item>
                </a-col>
                <a-col :span="12">
                    <a-form-item label="单月底价 (海外)">
                        <a-input v-model:value="form.monthBasePriceUsd" placeholder="0.00">
                            <template #prefix>$</template>
                            <template #suffix>USD</template>
                        </a-input>
                    </a-form-item>
                </a-col>
            </a-row>
            <div class="text-gray-400 text-12 mb-16">单月底价仅作展示与参考，不参与开通成本计算。</div>

            <div class="section-title mt-24 mb-12">
                <span class="section-bar"></span>
                <span class="font-600 text-16">兼容性</span>
            </div>

            <a-form-item label="SDK 版本要求">
                <a-radio-group v-model:value="form.sdkVersionLimit"
                    :options="[{ label: '不限版本', value: 1 }, { label: '限制版本', value: 2 }]" />
            </a-form-item>

            <div v-if="form.sdkVersionLimit === 2" class="version-range-box mb-16">
                <a-row :gutter="16">
                    <a-col :span="11">
                        <a-form-item>
                            <a-input v-model:value="form.sdkVersionStart" placeholder="请输入起始版本号(正整数)" />
                        </a-form-item>
                    </a-col>
                    <a-col :span="2" class="text-center text-gray-400 pt-8">至</a-col>
                    <a-col :span="11">
                        <a-form-item>
                            <a-input v-model:value="form.sdkVersionEnd" placeholder="结束版本(留空表示不限)" />
                        </a-form-item>
                    </a-col>
                </a-row>
            </div>

            <a-form-item label="对企业开放">
                <a-switch :checked="form.isOpenToEnterprise === 1"
                    @change="(checked) => (form.isOpenToEnterprise = checked ? 1 : 0)" />
                <span class="text-gray-400 text-12 ml-8">关闭后服务商城不再取到该 SKU</span>
            </a-form-item>
        </a-form>

        <template #footer>
            <a-space>
                <a-button @click="show = false"><template #icon><CloseOutlined /></template>取消</a-button>
                <a-button type="primary" :loading="submitting" @click="handleSubmit">
                    <template #icon><CheckOutlined /></template>保存
                </a-button>
            </a-space>
        </template>
    </a-drawer>
</template>

<style scoped>
.section-title { display: flex; align-items: center; gap: 8px; }
.section-bar { width: 4px; height: 18px; background: #1677ff; border-radius: 2px; }
.service-group { border: 1px solid #f0f0f0; border-radius: 8px; margin-bottom: 16px; overflow: hidden; }
.service-group-header { display: flex; align-items: center; gap: 8px; padding: 12px 16px; background: #fafafa; border-bottom: 1px solid #f0f0f0; }
.service-group-header .dot { width: 8px; height: 8px; border-radius: 50%; background: #faad14; }
.service-group-body { padding: 16px; }
.model-config-card { border: 1px solid #f0f0f0; border-radius: 8px; margin-bottom: 12px; overflow: hidden; }
.model-config-card:last-child { margin-bottom: 0; }
.model-config-header { display: flex; align-items: center; padding: 10px 16px; background: #fafafa; border-bottom: 1px solid #f0f0f0; cursor: pointer; user-select: none; }
.model-config-header:hover { background: #f5f5f5; }
.collapse-arrow { transition: transform 0.2s; }
.collapse-arrow.is-collapsed { transform: rotate(-90deg); }
.model-config-body { padding: 16px; }
.version-range-box { background: #fffbe6; border: 1px solid #ffe58f; border-radius: 8px; padding: 16px; }
</style>
