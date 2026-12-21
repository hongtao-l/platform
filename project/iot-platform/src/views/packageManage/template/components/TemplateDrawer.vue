<script setup>
import { ref, reactive, computed, watch, nextTick } from 'vue'
import { App } from 'antdv-next'
import { DownOutlined, SettingOutlined, UserOutlined, CloseOutlined, CheckOutlined } from '@antdv-next/icons'
import { addTemplate, updateTemplate, getPackageTemplateDetail } from '@/api/packages/packageTemplate.js'
import { getPackageServices } from '@/api/packages/packageService.js'

const { message } = App.useApp()

// 从算法配置目录导入动态组件（套餐本地 > 产品开发）
const packageAiIotTypeModules = import.meta.glob(
    './aiIotType/*.vue',
    { import: 'default', eager: true }
)
const productAiIotTypeModules = import.meta.glob(
    '@/views/productManage/product/develop/step/algorithmConfig/aiIotType/*.vue',
    { import: 'default', eager: true }
)
const aiIotTypeMap = {}
// 先注册产品开发的，再注册套餐本地的（套餐本地优先级更高）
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
    serviceId: '',             // 单选，存单个服务类型 id（提交时转 string）
    algorithmConfigs: {},      // 算法配置对象，key是AlgorithmType
    name: '',
    serviceDuration: '',
    serviceDurationUnit: 2,   // 1=日 2=月 3=年
    applicationDirection: 2,  // 1=设备 2=用户
    basePriceCny: '',    // 界面输入元，提交时 *100 转分
    basePriceUsd: '',
    monthBasePriceCny: '',
    monthBasePriceUsd: '',
    sdkVersionLimit: 1,       // 1=不限 2=指定版本
    sdkVersionStart: '',
    sdkVersionEnd: '',
    desc: '',
})

const rules = computed(() => {
    const base = {
        serviceId: [{ required: true, message: '请选择服务类型', trigger: 'change' }],
        name: [{ required: true, message: '请输入模板名称', trigger: 'blur' }],
        serviceDuration: [{ required: true, message: '请输入生效时长', trigger: 'blur' }],
        basePriceCny: [{ required: true, message: '请输入服务底价(国内)', trigger: 'blur' }],
        basePriceUsd: [{ required: true, message: '请输入服务底价(海外)', trigger: 'blur' }],
        monthBasePriceCny: [{ required: true, message: '请输入单月底价(国内)', trigger: 'blur' }],
        monthBasePriceUsd: [{ required: true, message: '请输入单月底价(海外)', trigger: 'blur' }],
        desc: [{ required: true, message: '请输入模板描述', trigger: 'blur' }],
    }
    if (form.sdkVersionLimit === 2) {
        base.sdkVersionStart = [
            { required: true, message: '请输入起始版本', trigger: 'blur' },
            { pattern: /^[1-9]\d*$/, message: 'SDK版本必须为正整数', trigger: 'blur' },
        ]
        base.sdkVersionEnd = [
            { required: true, message: '请输入结束版本', trigger: 'blur' },
            { pattern: /^[1-9]\d*$/, message: 'SDK版本必须为正整数', trigger: 'blur' },
        ]
    }
    return base
})

const drawerTitle = computed(() => props.editData?.id ? '编辑模板' : '新增模板')

const collapsedMap = reactive({})
function toggleCollapse(key) {
    collapsedMap[key] = !collapsedMap[key]
}

function getAlgorithmComponent(id) {
    return aiIotTypeMap[id] || aiIotTypeMap[String(id)] || null
}

// 当前服务类型的算法选项
const currentServiceAlgorithmOptions = computed(() => {
    if (!form.serviceId) return []
    const st = serviceTypeList.value.find(s => s.id === form.serviceId)
    if (!st) return []
    let algorithms = []
    try { algorithms = JSON.parse(st.aiiotTypeConfig || '[]') } catch { algorithms = [] }
    return algorithms
})

// 当前服务类型信息
const currentServiceInfo = computed(() => {
    if (!form.serviceId) return null
    return serviceTypeList.value.find(s => s.id === form.serviceId) || null
})

// Agent专属配置的算法（4003）
const agentAlgorithms = computed(() =>
    currentServiceAlgorithmOptions.value.filter(a => a.AlgorithmType === 4003)
)

// 物模型算法（非 4003），含 4003 时自动补齐 1011 + 1013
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

// 展示用的全部算法（含自动补齐项），供 watch 初始化和 submit 遍历
const allDisplayAlgorithms = computed(() =>
    [...agentAlgorithms.value, ...iotAlgorithms.value]
)

async function loadServiceTypes() {
    try {
        const res = await getPackageServices()
        if (res.code === 0) {
            const list = res.data?.list || res.data || []
            serviceTypeList.value = Array.isArray(list) ? list : []
        }
    } catch { /* ignore */ }
}

// 选中服务类型变化时，初始化所有算法的配置和折叠状态
watch(() => form.serviceId, () => {
    form.algorithmConfigs = {}
    // 初始化所有算法的配置
    allDisplayAlgorithms.value.forEach(algo => {
        if (!form.algorithmConfigs[algo.AlgorithmType]) {
            form.algorithmConfigs[algo.AlgorithmType] = algo.Config && Object.keys(algo.Config).length ? { ...algo.Config } : {}
        }
        if (!(algo.AlgorithmType in collapsedMap)) {
            collapsedMap[algo.AlgorithmType] = !getAlgorithmComponent(algo.AlgorithmType)
        }
    })
})

// 元转分（避免浮点精度问题）
function yuanToFen(yuan) {
    return Math.round(Number(yuan) * 100)
}

// 分转元
function fenToYuan(fen) {
    return (Number(fen) / 100).toFixed(2)
}

function resetForm() {
    form.serviceId = ''
    form.algorithmConfigs = {}
    form.name = ''
    form.serviceDuration = ''
    form.serviceDurationUnit = 2
    form.applicationDirection = 2
    form.basePriceCny = ''
    form.basePriceUsd = ''
    form.monthBasePriceCny = ''
    form.monthBasePriceUsd = ''
    form.sdkVersionLimit = 1
    form.sdkVersionStart = ''
    form.sdkVersionEnd = ''
    form.desc = ''
}

async function handleOpen() {
    resetForm()
    await loadServiceTypes()
    if (props.editData?.id) {
        await loadDetail(props.editData.id)
    }
}

async function loadDetail(id) {
    try {
        const res = await getPackageTemplateDetail(id)
        if (res.code === 0 && res.data) {
            const d = res.data
            // 先设 serviceId，触发 watch 用默认值初始化 algorithmConfigs
            form.serviceId = d.serviceId
            // 等 watch 执行完毕后，再用保存的配置覆盖默认值
            await nextTick()
            let savedConfigs = []
            try { savedConfigs = JSON.parse(d.serviceConfig || '[]') } catch { savedConfigs = [] }
            savedConfigs.forEach(c => {
                if (c.Config) {
                    form.algorithmConfigs[c.AlgorithmType] = { ...form.algorithmConfigs[c.AlgorithmType], ...c.Config }
                }
            })
            form.name = d.name || ''
            form.serviceDuration = d.serviceDuration ?? ''
            form.serviceDurationUnit = d.serviceDurationUnit ?? 2
            form.applicationDirection = d.applicationDirection ?? 2
            form.basePriceCny = fenToYuan(d.basePriceCny || 0)
            form.basePriceUsd = fenToYuan(d.basePriceUsd || 0)
            form.monthBasePriceCny = fenToYuan(d.monthBasePriceCny || 0)
            form.monthBasePriceUsd = fenToYuan(d.monthBasePriceUsd || 0)
            form.sdkVersionLimit = d.sdkVersionLimit ?? 1
            form.sdkVersionStart = d.sdkVersionStart || ''
            form.sdkVersionEnd = d.sdkVersionEnd || ''
            form.desc = d.desc || ''
        }
    } catch { /* ignore */ }
}

async function handleSubmit() {
    try { await formRef.value?.validate() } catch { return }
    submitting.value = true
    try {
        // 构建 serviceConfig JSON 数组格式
        const serviceConfig = allDisplayAlgorithms.value.map(algo => {
            return {
                AlgorithmType: algo.AlgorithmType,
                AIIoTName: algo.AIIoTName,
                Config: form.algorithmConfigs[algo.AlgorithmType] || {},
            }
        })
        const payload = {
            name: form.name,
            serviceId: parseInt(form.serviceId),
            serviceConfig: JSON.stringify(serviceConfig),
            serviceDuration: Number(form.serviceDuration),
            serviceDurationUnit: form.serviceDurationUnit,
            applicationDirection: form.applicationDirection,
            basePriceCny: yuanToFen(form.basePriceCny),
            basePriceUsd: yuanToFen(form.basePriceUsd),
            monthBasePriceCny: yuanToFen(form.monthBasePriceCny),
            monthBasePriceUsd: yuanToFen(form.monthBasePriceUsd),
            sdkVersionLimit: form.sdkVersionLimit,
            sdkVersionStart: form.sdkVersionLimit === 2 ? parseInt(form.sdkVersionStart) || 0 : 0,
            sdkVersionEnd: form.sdkVersionLimit === 2 ? parseInt(form.sdkVersionEnd) || 0 : 0,
            desc: form.desc,
        }
        const res = props.editData?.id
            ? await updateTemplate({ id: props.editData.id, ...payload })
            : await addTemplate(payload)
        if (res.code === 0) {
            message.success(props.editData?.id ? '修改成功' : '创建成功')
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
            <!-- 选择服务类型 -->
            <div class="section-title mb-12">
                <span class="section-bar"></span>
                <span class="font-600 text-16">选择服务类型</span>
            </div>

            <a-form-item label="服务类型" name="serviceId">
                <a-select v-model:value="form.serviceId" placeholder="请选择服务类型" class="w-full"
                    :options="serviceTypeList.map(st => ({ label: st.serviceName, value: st.id }))" />
            </a-form-item>

            <!-- Agent 专属配置 -->
            <template v-if="agentAlgorithms.length">
                <div v-for="algo in agentAlgorithms" :key="algo.AlgorithmType">
                    <component v-if="getAlgorithmComponent(algo.AlgorithmType)"
                        :is="getAlgorithmComponent(algo.AlgorithmType)"
                        :serviceId="form.serviceId"
                        v-model:config="form.algorithmConfigs[algo.AlgorithmType]" />
                    <a-empty v-else description="暂无配置项" :styles="{ image: { height: '40px' } }" />
                </div>
            </template>

            <!-- 关联算法参数配置 -->
            <template v-if="iotAlgorithms.length">
                <div class="section-title mt-24 mb-12">
                    <span class="section-bar"></span>
                    <span class="font-600 text-16">关联算法参数配置</span>
                </div>

                <a-alert type="info" :closable="false" show-icon class="mb-16"
                    message="以下算法由所选服务类型自动关联，仅支持修改参数值。" />

                <!-- 算法参数详情配置 -->
                <template v-if="iotAlgorithms.length > 0">
                    <div class="service-group">
                        <div class="service-group-header">
                            <span class="dot"></span>
                            <span class="font-600">{{ currentServiceInfo?.serviceName || '算法配置' }}</span>
                        </div>
                        <div class="service-group-body">
                            <div v-for="algo in iotAlgorithms" :key="algo.AlgorithmType"
                                class="model-config-card">
                                <div class="model-config-header" @click="toggleCollapse(algo.AlgorithmType)">
                                    <DownOutlined class="collapse-arrow"
                                        :class="{ 'is-collapsed': collapsedMap[algo.AlgorithmType] }" />
                                    <a-tag color="blue" class="ml-8">{{
                                        algo.AlgorithmType }}</a-tag>
                                    <span class="ml-8">{{ algo.AIIoTName }}</span>
                                    <a-tag v-if="!getAlgorithmComponent(algo.AlgorithmType)" color="default"
                                        class="ml-auto">无配置项</a-tag>
                                </div>
                                <div v-show="!collapsedMap[algo.AlgorithmType]" class="model-config-body">
                                    <component v-if="getAlgorithmComponent(algo.AlgorithmType)"
                                        :is="getAlgorithmComponent(algo.AlgorithmType)" :serviceId="form.serviceId"
                                        v-model:config="form.algorithmConfigs[algo.AlgorithmType]" />
                                    <a-empty v-else description="暂无配置项" :styles="{ image: { height: '40px' } }" />
                                </div>
                            </div>
                        </div>
                    </div>
                </template>
            </template>
            <a-alert v-if="!agentAlgorithms.length && !iotAlgorithms.length" type="warning"
                message="暂无配置项" />
            <!-- 基础属性 -->
            <div class="section-title mt-24 mb-12">
                <span class="section-bar"></span>
                <span class="font-600 text-16">基础属性</span>
            </div>

            <a-form-item label="模板名称" name="name">
                <a-input v-model:value="form.name" placeholder="输入模板名称，如：高级报警套餐A" :maxlength="20" show-count />
            </a-form-item>

            <a-form-item label="生效时长" name="serviceDuration">
                <a-space-compact style="width: 100%">
                    <a-input v-model:value="form.serviceDuration" placeholder="时长" />
                    <a-select v-model:value="form.serviceDurationUnit" style="width: 80px"
                        :options="[{ label: '天', value: 1 }, { label: '月', value: 2 }, { label: '年', value: 3 }]" />
                </a-space-compact>
            </a-form-item>

            <a-form-item label="应用方向">
                <a-radio-group v-model:value="form.applicationDirection" option-type="button"
                    :options="[{ label: '设备', value: 1 }, { label: '用户', value: 2 }]">
                    <template #labelRender="{ item }">
                        <SettingOutlined v-if="item.value === 1" class="mr-4" />
                        <UserOutlined v-else class="mr-4" />{{ item.label }}
                    </template>
                </a-radio-group>
            </a-form-item>

            <!-- 商务底价设置 -->
            <div class="section-title mt-24 mb-12">
                <span class="section-bar"></span>
                <span class="font-600 text-16">商务底价设置</span>
            </div>

            <a-alert type="warning" :closable="false" show-icon class="mb-16"
                message="App企业在使用此组合服务模板创建、售卖套餐，需向平台支付《服务底价》费用。" />

            <a-row :gutter="16">
                <a-col :span="12">
                    <a-form-item label="服务底价 (国内)" name="basePriceCny">
                        <a-input v-model:value="form.basePriceCny" placeholder="0.00">
                            <template #prefix>¥</template>
                            <template #suffix>元</template>
                        </a-input>
                    </a-form-item>
                </a-col>
                <a-col :span="12">
                    <a-form-item label="服务底价 (海外)" name="basePriceUsd">
                        <a-input v-model:value="form.basePriceUsd" placeholder="0.00">
                            <template #prefix>$</template>
                            <template #suffix>USD</template>
                        </a-input>
                    </a-form-item>
                </a-col>
            </a-row>

            <a-row :gutter="16">
                <a-col :span="12">
                    <a-form-item label="单月底价 (国内)" name="monthBasePriceCny">
                        <a-input v-model:value="form.monthBasePriceCny" placeholder="0.00">
                            <template #prefix>¥</template>
                            <template #suffix>元</template>
                        </a-input>
                    </a-form-item>
                </a-col>
                <a-col :span="12">
                    <a-form-item label="单月底价 (海外)" name="monthBasePriceUsd">
                        <a-input v-model:value="form.monthBasePriceUsd" placeholder="0.00">
                            <template #prefix>$</template>
                            <template #suffix>USD</template>
                        </a-input>
                    </a-form-item>
                </a-col>
            </a-row>

            <div class="text-gray-400 text-12 mb-16">
                <div>1、当此模版套餐发生退款操作，平台需退还（部分）企业已支付的《服务底价》</div>
                <div>2、退底价公式：服务底价 - 单月底价 * 已生效月份（不足一个月，按照一个月计算）</div>
            </div>

            <!-- 限购策略 -->
            <div class="section-title mt-24 mb-12">
                <span class="section-bar"></span>
                <span class="font-600 text-16">限购策略</span>
            </div>

            <a-form-item label="SDK 版本要求">
                <a-radio-group v-model:value="form.sdkVersionLimit"
                    :options="[{ label: '不限版本', value: 1 }, { label: '限制版本', value: 2 }]" />
            </a-form-item>

            <div v-if="form.sdkVersionLimit === 2" class="version-range-box mb-16">
                <a-row :gutter="16">
                    <a-col :span="11">
                        <a-form-item name="sdkVersionStart">
                            <a-input v-model:value="form.sdkVersionStart" placeholder="请输入起始版本号(正整数)" />
                        </a-form-item>
                    </a-col>
                    <a-col :span="2" class="text-center text-gray-400 pt-8">至</a-col>
                    <a-col :span="11">
                        <a-form-item name="sdkVersionEnd">
                            <a-input v-model:value="form.sdkVersionEnd" placeholder="请输入结束版本号(正整数)" />
                        </a-form-item>
                    </a-col>
                </a-row>
                <div class="text-orange-500 text-12">满足此版本范围的设备才可订购该服务</div>
            </div>

            <!-- 详情描述 -->
            <div class="section-title mt-24 mb-12">
                <span class="section-bar"></span>
                <span class="font-600 text-16">详情描述</span>
            </div>

            <a-form-item label="模板描述" name="desc">
                <a-textarea v-model:value="form.desc" :rows="4" placeholder="请输入对该模板的详细描述..." :maxlength="200"
                    show-count />
                <div class="text-orange-500 text-12 mt-8">注：此描述将展示给企业端查看，请务必准确填写服务内容。</div>
            </a-form-item>
        </a-form>

        <template #footer>
            <a-space>
                <a-button @click="show = false"><template #icon><CloseOutlined /></template>取消</a-button>
                <a-button type="primary" :loading="submitting" @click="handleSubmit"><template #icon><CheckOutlined /></template>保存</a-button>
            </a-space>
        </template>
    </a-drawer>
</template>

<style scoped>
.section-title {
    display: flex;
    align-items: center;
    gap: 8px;
}

.section-bar {
    width: 4px;
    height: 18px;
    background: #1677ff;
    border-radius: 2px;
}

.service-group {
    border: 1px solid #f0f0f0;
    border-radius: 8px;
    margin-bottom: 16px;
    overflow: hidden;
}

.service-group-header {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 12px 16px;
    background: #fafafa;
    border-bottom: 1px solid #f0f0f0;
}

.service-group-header .dot {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: #faad14;
}

.service-group-body {
    padding: 16px;
}

.model-config-card {
    border: 1px solid #f0f0f0;
    border-radius: 8px;
    margin-bottom: 12px;
    overflow: hidden;
}

.model-config-card:last-child {
    margin-bottom: 0;
}

.model-config-header {
    display: flex;
    align-items: center;
    padding: 10px 16px;
    background: #fafafa;
    border-bottom: 1px solid #f0f0f0;
    cursor: pointer;
    user-select: none;
}

.model-config-header:hover {
    background: #f5f5f5;
}

.collapse-arrow {
    transition: transform 0.2s;
}

.collapse-arrow.is-collapsed {
    transform: rotate(-90deg);
}

.model-config-body {
    padding: 16px;
}

.version-range-box {
    background: #fffbe6;
    border: 1px solid #ffe58f;
    border-radius: 8px;
    padding: 16px;
}
</style>
