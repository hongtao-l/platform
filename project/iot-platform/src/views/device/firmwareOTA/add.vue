<template>
    <a-drawer v-model:open="model" :title="title" size="60%" destroy-on-hidden>
        <a-form ref="formRef" :model="form" layout="vertical" :rules="rules">
            <a-spin :spinning="formLoading">
                <!-- 产品 -->
                <a-form-item label="产品" name="productId">
                    <a-select v-model:value="form.productId" show-search placeholder="请选择产品" @change="handleChange"
                        style="width: 100%;" :loading="productListLoading" :disabled="!!editId"
                        :field-names="{ label: 'productName', value: 'productId' }" :options="productList"
                        :option-filter-prop="['productName', 'productId']" />
                    <div class="form-desc" v-if="form.productId">产品ID：{{ form.productId }}</div>
                </a-form-item>

                <!-- 选择OTA固件 -->
                <a-form-item label="选择OTA固件" name="firmwareVersionId">
                    <a-select style="width: 100%;" v-model:value="form.firmwareVersionId" show-search
                        placeholder="请选择目标升级版本" @change="handleFirmwareSelectChange"
                        :options="firmwareVersionOptions" :option-filter-prop="['firmwareName', 'firmwareVersion']">
                        <template #optionRender="{ option }">
                            <div class="flex items-center justify-between w-full">
                                <span>{{ option.data.firmwareName }} / {{ option.data.firmwareVersion }}</span>
                                <a-tag v-if="option.data.firmwareStatus === 4" color="green" class="ml-8">已定版</a-tag>
                                <a-tag v-else color="default" class="ml-8">未定版</a-tag>
                            </div>
                        </template>
                    </a-select>
                </a-form-item>

                <!-- 版本范围 -->
                <a-divider title-placement="left">版本范围</a-divider>
                <a-form-item label="基于固件版本" name="upgradeFirmwareVersionType">
                    <a-radio-group v-model:value="form.upgradeFirmwareVersionType" :options="upgradeFirmwareVersionTypeOptions" />
                </a-form-item>
                <a-form-item label="选择固件" name="specifyFirmwareVersion" v-if="form.upgradeFirmwareVersionType == 1">
                    <a-select v-model:value="form.specifyFirmwareVersion" style="width: 100%;" mode="multiple" show-search
                        :max-tag-count="3" placeholder="请选择固件版本"
                        :options="specifyFirmwareOptions" :option-filter-prop="['firmwareName', 'firmwareVersion']" />
                </a-form-item>

                <!-- 升级策略 -->
                <a-divider title-placement="left">升级策略</a-divider>
                <a-form-item label="升级方式" name="upgradeType">
                    <a-radio-group v-model:value="form.upgradeType" :options="upgradeTypeOptions" />
                </a-form-item>
                <a-alert type="info" show-icon :closable="false" class="mb-12" v-if="form.upgradeType == 2"
                    title="系统会在半点进行推送，如：设置升级时间为01:15-03:00，则系统推送时间为01:30、02:30进行推送。以下设置的时间触发推送都将以设备时间为准！注意：开始时间不能等于结束时间，且不支持跨天。" />
                <a-form-item label="升级时间" name="upgradeTime" v-if="form.upgradeType == 2">
                    <a-time-range-picker value-format="HH:mm:ss" v-model:value="form.upgradeTime"
                        :format="'HH:mm:ss'" style="width: 100%;" />
                    <div v-if="halfHourPoints.length" class="mt-8">
                        <span class="text-12 color-#909399">推送时间点：</span>
                        <a-tag v-for="(point, idx) in halfHourPoints" :key="idx" color="red" class="ml-4">{{ point }}</a-tag>
                    </div>
                    <div v-else-if="form.upgradeTime && Array.isArray(form.upgradeTime) && form.upgradeTime.length === 2" class="mt-8">
                        <span class="text-12 color-#F56C6C">当前时间范围无推送时间点，请扩大时间范围</span>
                    </div>
                </a-form-item>

                <!-- 设备范围 -->
                <a-divider title-placement="left">设备范围</a-divider>
                <a-form-item label="待升级设备" name="upgradeScopeType">
                    <a-radio-group v-model:value="form.upgradeScopeType" :options="upgradeScopeTypeOptions" />
                    <div v-if="estimateVisible" class="estimate-device-count">{{ estimateText }}</div>
                </a-form-item>

                <!-- 指定区域（大区 → 次区域 → 国家 三级联动） -->
                <template v-if="form.upgradeScopeType == 2">
                    <a-form-item label="选择区域" name="specifyProvince">
                        <a-spin :spinning="regionLoading">
                            <div class="region-toolbar">
                                <a-space :size="8">
                                    <a-button size="small" :disabled="regionLoading" @click="expandAllRegions">全部展开</a-button>
                                    <a-button size="small" :disabled="regionLoading" @click="collapseAllRegions">全部收起</a-button>
                                </a-space>
                            </div>
                            <div class="region-tree-box">
                                <a-tree ref="regionTreeRef" :tree-data="regionTreeData" :field-names="{ title: 'name', key: 'code', children: 'childList' }"
                                    checkable :checked-keys="checkedRegionKeys" :half-checked-keys="halfCheckedRegionKeys"
                                    :expanded-keys="expandedRegionKeys"
                                    @check="handleRegionCheck" @update:expanded-keys="expandedRegionKeys = $event" />
                            </div>
                        </a-spin>
                    </a-form-item>
                </template>

                <!-- 指定设备 -->
                <template v-if="form.upgradeScopeType == 3">
                    <a-form-item label="License列表" name="specifyLicense2DID">
                        <a-textarea v-model:value="form.specifyLicense2DID" :rows="6"
                            placeholder="请输入License，每行一个" />
                    </a-form-item>
                </template>

                <!-- 升级内容 -->
                <a-divider title-placement="left">升级内容</a-divider>
                <a-form-item label="升级内容（中文）" :name="['descLanguage', '1']">
                    <a-textarea v-model:value="form.descLanguage['1']" show-count :maxlength="200"
                        placeholder="请输入简体中文描述" />
                    <div class="mt-8">
                        <a-button @click="multilingualVisible = true"><template #icon><GlobalOutlined /></template>多语言</a-button>
                    </div>
                </a-form-item>
            </a-spin>
        </a-form>

        <multilingual v-model="multilingualVisible" v-model:data="form.descLanguage" show-word-limit maxlength="200" />

        <template #footer>
            <a-button @click="handleClose"><template #icon><CloseOutlined /></template>取 消</a-button>
            <a-button type="primary" @click="saveFirmwire" :loading="saveLoading">
                <template #icon><SaveOutlined /></template>
                {{ editId ? '保存修改' : '创建任务' }}
            </a-button>
        </template>
    </a-drawer>
</template>

<script setup>
import { addFirmwareUpgradeAPI, checkOtaTaskLicenseAPI, estimateOtaTaskDeviceCountAPI, getFirmwareUpgradeAPI, updateFirmwareUpgradeAPI } from '@/api/device/firmwareOta';
import { getFirmwareGetListAPI } from '@/api/productManage/firmware';
import { getProductDetail, getAuthProductListAPI } from '@/api/productManage/product';
import { getRepleaseProductList } from '@/api/production/order.js';
import multilingual from "@/components/multilingual/multilingualDialog.vue"
import { getAreaGroupTree } from "@/api/common"
import { computed, h, ref, watch, nextTick } from 'vue'
import { App } from 'antdv-next';
import { GlobalOutlined, CloseOutlined, SaveOutlined } from '@antdv-next/icons';
import { useAppStore } from "@/stores/app.js";
import { getHalfHourPoints } from '@/utils/ota.js'
import { buildInvalidLicenseConfirm, parseLicenseInput } from './license.js'
import { buildEstimateDeviceCountPayload, formatEstimateDeviceCountText, shouldEstimateDeviceCount } from './estimate.js'
import { calcRegionCheckState, collectExpandableKeys, normalizeAreaTree, resolveRegionCountryCodes, resolveSelectedCountryCodes } from './areaGroup.js'

const { message, modal } = App.useApp()
const model = defineModel({ type: Boolean, default: false })
const props = defineProps({
    row: { type: Object, default: null }
})
const emit = defineEmits(['success'])

const editId = computed(() => props.row?.id || null)
const formRef = ref(null)
const formLoading = ref(false)
const saveLoading = ref(false)
const productListLoading = ref(false)
const regionTreeRef = ref(null)
const regionList = ref([])
const regionLoading = ref(false)
// 区域树受控状态：勾选keys（叶子+全选父级）与半选父级keys（antdv 级联模式需显式维护 halfCheckedKeys）
const checkedRegionKeys = ref([])
const halfCheckedRegionKeys = ref([])
// 展开控制：异步数据下 default-expand-all 仅初始化生效（skill FAQ），改用受控 expandedKeys
const expandedRegionKeys = ref([])
const product = ref({})
const productList = ref([])
const firmwareVersionList = ref([])
const allFirmwareVersionList = ref([])
const multilingualVisible = ref(false)

const title = computed(() => editId.value ? '编辑发布任务' : '创建发布任务')

const defaultForm = () => ({
    productBelong: 1,
    productId: null,
    firmwareVersionId: null,
    upgradeType: 1,
    firmwareId: "",
    upgradeTime: null,
    upgradeFirmwareVersionType: 0,
    upgradeScopeType: 1,
    specifyDeviceType: 1,
    specifyLicense2DID: '',
    specifyFirmwareVersion: [],
    specifyCountry: [],
    specifyProvince: [],
    descLanguage: {},
    defaultLanguage: "1",
    isForcedUpgrade: 0,
})

const form = ref(defaultForm())

// 单选组选项
const upgradeFirmwareVersionTypeOptions = [
    { label: '不限版本', value: 0 },
    { label: '指定版本', value: 1 },
]
const upgradeTypeOptions = [
    { label: 'App提醒升级', value: 1 },
    { label: '静默升级', value: 2 },
]
// 升级范围选项：全部设备 / 指定区域 / 指定设备
const upgradeScopeTypeOptions = [
    { label: '全部设备', value: 1 },
    { label: '指定区域', value: 2 },
    { label: '指定设备', value: 3 },
]

// 「全部设备 / 指定区域」预估覆盖设备数（数仓仅返回 count，仅展示不参与提交）
const estimateLoading = ref(false)
const estimateError = ref(false)
const estimateCount = ref(0)
const estimateVisible = computed(() => shouldEstimateDeviceCount(form.value))
const estimateText = computed(() => formatEstimateDeviceCountText({
    visible: estimateVisible.value,
    loading: estimateLoading.value,
    error: estimateError.value,
    count: estimateCount.value,
}))
let estimateTimer = null
let estimateRequestSeq = 0

function clearEstimateTimer() {
    if (estimateTimer) {
        clearTimeout(estimateTimer)
        estimateTimer = null
    }
}

function resetEstimateDeviceCount() {
    clearEstimateTimer()
    estimateRequestSeq++
    estimateLoading.value = false
    estimateError.value = false
    estimateCount.value = 0
}

async function loadEstimateDeviceCount() {
    clearEstimateTimer()
    estimateRequestSeq++
    const seq = estimateRequestSeq
    if (!shouldEstimateDeviceCount(form.value)) {
        estimateLoading.value = false
        estimateError.value = false
        estimateCount.value = 0
        return
    }
    estimateLoading.value = true
    estimateError.value = false
    try {
        const res = await estimateOtaTaskDeviceCountAPI(buildEstimateDeviceCountPayload(form.value))
        if (seq !== estimateRequestSeq) return
        if (res.code === 0) {
            estimateCount.value = Number(res.data?.deviceCount || 0)
            estimateError.value = false
        } else {
            estimateError.value = true
        }
    } catch (e) {
        if (seq !== estimateRequestSeq) return
        estimateError.value = true
    } finally {
        if (seq === estimateRequestSeq) estimateLoading.value = false
    }
}

function scheduleEstimateDeviceCount() {
    clearEstimateTimer()
    estimateRequestSeq++
    if (!shouldEstimateDeviceCount(form.value)) {
        estimateLoading.value = false
        estimateError.value = false
        estimateCount.value = 0
        return
    }
    estimateLoading.value = true
    estimateError.value = false
    estimateTimer = setTimeout(() => {
        estimateTimer = null
        loadEstimateDeviceCount()
    }, 300)
}

watch(
    () => [
        form.value.productId,
        form.value.upgradeScopeType,
        form.value.upgradeFirmwareVersionType,
        form.value.specifyFirmwareVersion,
        form.value.specifyCountry,
    ],
    () => {
        scheduleEstimateDeviceCount()
    },
    { deep: true }
)

// OTA固件下拉选项（含自定义渲染）
const firmwareVersionOptions = computed(() =>
    firmwareVersionList.value.map(item => ({
        ...item,
        label: `${item.firmwareName} / ${item.firmwareVersion}`,
        value: item.id,
    }))
)

// 指定版本-选择固件下拉选项
const specifyFirmwareOptions = computed(() =>
    availableBaseFirmwareVersions.value.map(item => ({
        label: `${item.firmwareName} / ${item.firmwareVersion}`,
        value: item.firmwareVersion,
        firmwareName: item.firmwareName,
        firmwareVersion: item.firmwareVersion,
    }))
)

// 区域树数据（三级：大区 → 次区域 → 国家）
const regionTreeData = computed(() => normalizeAreaTree(regionList.value))

// 表单校验规则（validator 返回 Promise）
const rules = computed(() => ({
    productId: [{ required: true, message: '请选择产品', trigger: 'change' }],
    firmwareVersionId: [{ required: true, message: '请选择OTA固件', trigger: 'change' }],
    upgradeType: [{ required: true, message: '请选择升级方式', trigger: 'change' }],
    upgradeTime: form.value.upgradeType == 2 ? [
        { required: true, message: '请选择升级时间', trigger: 'change' },
        {
            validator: (rule, value) => {
                if (value && Array.isArray(value) && value.length === 2) {
                    const [start, end] = value
                    // 开始时间不能等于结束时间
                    if (start === end) {
                        return Promise.reject(new Error('开始时间不能等于结束时间'))
                    }
                    // 不能跨天（结束时间必须大于开始时间）
                    if (end <= start) {
                        return Promise.reject(new Error('升级时间不能跨天'))
                    }
                    const points = getHalfHourPoints(start, end)
                    if (points.length === 0) {
                        return Promise.reject(new Error('当前选择的时间段无升级推送，请重新选择时间范围'))
                    }
                }
                return Promise.resolve()
            },
            trigger: 'change'
        }
    ] : [],
    upgradeScopeType: [{ required: true, message: '请选择待升级设备类型', trigger: 'change' }],
    specifyProvince: form.value.upgradeScopeType == 2 ? [{
        validator: (rule, value) => {
            if (!form.value.specifyCountry.length) {
                return Promise.reject(new Error('请选择至少一个区域'))
            }
            return Promise.resolve()
        },
        trigger: 'change'
    }] : [],
    specifyLicense2DID: form.value.upgradeScopeType == 3 ? [
        { required: true, message: '请输入License列表', trigger: 'blur' },
        {
            validator: (rule, value) => {
                if (!value || value.trim() === '') {
                    return Promise.reject(new Error('至少输入一个设备标识'))
                }
                return Promise.resolve()
            },
            trigger: 'blur'
        }
    ] : [],
    upgradeFirmwareVersionType: [{ required: true, message: '请选择基于固件版本', trigger: 'change' }],
    specifyFirmwareVersion: form.value.upgradeFirmwareVersionType == 1 ? [
        { required: true, message: '请选择固件版本', trigger: 'change' },
        { type: 'array', min: 1, message: '请至少选择一个固件版本', trigger: 'change' }
    ] : [],
}))

// 计算属性：基于固件版本的可选项（排除已选择的升级版本）
const availableBaseFirmwareVersions = computed(() => {
    if (!form.value.firmwareVersionId) return allFirmwareVersionList.value
    return allFirmwareVersionList.value.filter(item => item.id !== form.value.firmwareVersionId)
})

// 计算属性：静默升级半点推送时间点预览
const halfHourPoints = computed(() => {
    if (form.value.upgradeType !== 2) return []
    if (!form.value.upgradeTime || !Array.isArray(form.value.upgradeTime)) return []
    return getHalfHourPoints(form.value.upgradeTime[0], form.value.upgradeTime[1])
})

// 监听固件升级版本变化，清空冲突的基于固件版本选择
watch(() => form.value.firmwareVersionId, (newVal) => {
    if (newVal && form.value.specifyFirmwareVersion.length > 0) {
        const currentFirmware = firmwareVersionList.value.find(item => item.id === newVal)
        if (currentFirmware && form.value.specifyFirmwareVersion.includes(currentFirmware.firmwareVersion)) {
            form.value.specifyFirmwareVersion = form.value.specifyFirmwareVersion.filter(
                version => version !== currentFirmware.firmwareVersion
            )
        }
    }
})

// 监听 drawer 打开，初始化数据
watch(model, async (val) => {
    if (!val) {
        resetEstimateDeviceCount()
        return
    }
    // 重置状态
    resetEstimateDeviceCount()
    form.value = defaultForm()
    firmwareVersionList.value = []
    allFirmwareVersionList.value = []
    product.value = {}

    await getProductList()
    await loadRegionList()

    // 编辑模式：加载详情
    if (editId.value) {
        await getFirmwareDetail(editId.value)
    }
})

function handleClose() {
    model.value = false
    formRef.value?.resetFields()
}

// 加载区域树数据（联合国 M49：大区 → 次区域 → 国家）
async function loadRegionList() {
    regionLoading.value = true
    // 默认全部折叠；用户可通过「全部展开 / 全部收起」快捷操作
    expandedRegionKeys.value = []
    try {
        const res = await getAreaGroupTree()
        if (res.code === 0) {
            const tree = normalizeAreaTree(res.data || [])
            regionList.value = tree
            expandedRegionKeys.value = []
        }
    } catch (e) {
        console.error('获取区域列表失败:', e)
    } finally {
        regionLoading.value = false
    }
}

// 全部展开：展开全部分组/次区域节点
function expandAllRegions() {
    expandedRegionKeys.value = collectExpandableKeys(regionTreeData.value)
}

// 全部收起：折叠全部分组/次区域节点
function collapseAllRegions() {
    expandedRegionKeys.value = []
}

// 区域树勾选回调（受控模式：写回 checkedKeys + 官方 halfCheckedKeys，避免半选父级丢失）
function handleRegionCheck(checkedKeys, e) {
    const keys = Array.isArray(checkedKeys) ? checkedKeys : (checkedKeys?.checked || [])
    checkedRegionKeys.value = keys
    halfCheckedRegionKeys.value = e?.halfCheckedKeys || []
    // 只取国家叶子码提交；国内只精确到中国，不再提交省份
    form.value.specifyCountry = resolveSelectedCountryCodes(keys, regionTreeData.value)
    form.value.specifyProvince = []
}

async function getProductList() {
    try {
        productListLoading.value = true
        const app = useAppStore()
        // 已发布产品（含方案产品与整机产品），不再按产品种类过滤
        const result = form.value.productBelong === 1
            ? await getRepleaseProductList(app.companyId)
            : await getAuthProductListAPI()
        if (result.code === 0) productList.value = result.data || []
    } catch (error) {
        console.error('获取产品列表失败:', error)
    } finally {
        productListLoading.value = false
    }
}

async function handleChange(id) {
    if (!id) return
    await loadFirmwareList(id)
    const productDetail = await getProductDetail(id)
    if (productDetail.code === 0) product.value = productDetail.data
}

// 加载固件列表
async function loadFirmwareList(productId) {
    try {
        const app = useAppStore()
        const result = await getFirmwareGetListAPI(app.companyId, productId)
        if (result.code === 0 && result.data) {
            // 全部固件版本（用于"指定版本-选择固件"）
            allFirmwareVersionList.value = result.data
            // OTA固件：包含升级固件类型（位掩码 & 2），固件测试状态由模板控制置灰
            firmwareVersionList.value = result.data.filter(
                item => (item.firmwareType & 2) === 2
            )
        }
    } catch (error) {
        console.error('获取固件列表失败:', error)
    }
}

// OTA固件选择变化，同步 firmwareId
function handleFirmwareSelectChange(value) {
    if (value) {
        const selected = firmwareVersionList.value.find(item => item.id === value)
        if (selected) {
            form.value.firmwareId = selected.firmwareId || selected.id
        }
    } else {
        form.value.firmwareId = ''
        form.value.firmwareVersionId = null
    }
}

async function getFirmwareDetail(id) {
    try {
        formLoading.value = true
        const result = await getFirmwareUpgradeAPI(id)
        if (result.code == 0) {
            const data = result.data

            let upgradeTime = null
            if (data.upgradeStartTime && data.upgradeEndTime) {
                upgradeTime = [data.upgradeStartTime, data.upgradeEndTime]
            }

            let specifyLicense2DID = ''
            if (data.specifyLicense) {
                specifyLicense2DID = Array.isArray(data.specifyLicense) ? data.specifyLicense.join('\n') : ''
            }

            let descLanguage = {}
            try {
                descLanguage = data.descLanguage ? JSON.parse(data.descLanguage) : {}
            } catch (e) {
                console.log("解析语言失败", e)
            }

            form.value = {
                ...form.value,
                ...data,
                productId: data.productId,
                descLanguage,
                defaultLanguage: data.defaultLanguage,
                upgradeTime,
                upgradeScopeType: data.upgradeScopeType ?? 1,
                specifyDeviceType: 1,
                specifyLicense2DID,
                specifyProvince: [],
                specifyCountry: [],
            }

            // 回显区域树（大区 → 次区域 → 国家；旧任务的省份数据不再展示/提交）
            if (form.value.upgradeScopeType === 2) {
                await nextTick()
                const countryCodes = resolveRegionCountryCodes(data.specifyCountry, data.specifyProvince)
                const { checkedKeys, halfCheckedKeys } = calcRegionCheckState(countryCodes, regionTreeData.value)
                checkedRegionKeys.value = checkedKeys
                halfCheckedRegionKeys.value = halfCheckedKeys
                // 表单值统一为 code 数组（与保存口径一致）
                form.value.specifyCountry = countryCodes
                form.value.specifyProvince = []
            }

            await handleChange(data.productId)
        }
    } catch (error) {
        console.error('获取固件详情失败:', error)
    } finally {
        formLoading.value = false
    }
}

// 组装创建/编辑请求体；licenses 为「指定设备」范围下最终提交的 License 列表
function buildTaskPayload(licenses) {
    const formData = {
        ...form.value,
        specifyLicense: [],
        specifyDidList: [],
        upgradeStartTime: "",
        upgradeEndTime: "",
        firmwareVersionId: parseInt(form.value.firmwareVersionId),
    }

    // 处理升级时间
    if (formData.upgradeType === 2 && formData.upgradeTime && Array.isArray(formData.upgradeTime)) {
        formData.upgradeStartTime = formData.upgradeTime[0]
        formData.upgradeEndTime = formData.upgradeTime[1]
    } else {
        formData.upgradeStartTime = null
        formData.upgradeEndTime = null
    }
    delete formData.upgradeTime

    // 处理设备范围
    if (formData.upgradeScopeType === 2) {
        formData.specifyCountry = form.value.specifyCountry || []
        formData.specifyProvince = form.value.specifyProvince || []
    } else if (formData.upgradeScopeType === 3) {
        formData.specifyLicense = licenses
    }

    // 清理冗余字段
    delete formData.specifyLicense2DID
    delete formData.specifyDeviceType
    if (formData.upgradeScopeType !== 2) {
        delete formData.specifyProvince
        delete formData.specifyCountry
    } else {
        formData.specifyProvince = JSON.stringify(formData.specifyProvince)
        formData.specifyCountry = JSON.stringify(formData.specifyCountry)
    }

    formData.firmwareId = form.value.firmwareId
    if (formData.specifyLicense) formData.specifyLicense = JSON.stringify(formData.specifyLicense)
    if (formData.specifyDidList) formData.specifyDidList = JSON.stringify(formData.specifyDidList)
    if (Array.isArray(formData.specifyFirmwareVersion)) formData.specifyFirmwareVersion = JSON.stringify(formData.specifyFirmwareVersion)
    if (formData.descLanguage) formData.descLanguage = JSON.stringify(formData.descLanguage)

    return formData
}

// 提交创建/编辑任务
async function submitTask(licenses = []) {
    saveLoading.value = true
    try {
        const formData = buildTaskPayload(licenses)

        let result
        if (editId.value) {
            result = await updateFirmwareUpgradeAPI({
                ...formData,
                productId: form.value.productId,
                id: parseInt(editId.value),
            })
        } else {
            result = await addFirmwareUpgradeAPI({
                ...formData,
                productId: product.value.productId || form.value.productId,
            })
        }

        if (result.code === 0) {
            message.success(`${title.value}成功`)
            model.value = false
            emit('success')
        }
    } catch (error) {
        console.error('保存失败:', error)
        if (error.message && !error.message.includes('validation')) {
            message.error('保存失败，请检查网络连接')
        }
    } finally {
        saveLoading.value = false
    }
}

async function saveFirmwire() {
    try {
        await formRef.value.validate()
    } catch {
        return
    }

    // 「指定设备」范围：创建前校验 License 归属；
    // 存在非法 License 时由用户决定继续（仅用合法 License 创建）或取消（不创建任务）
    if (!editId.value && form.value.upgradeScopeType === 3) {
        const licenses = parseLicenseInput(form.value.specifyLicense2DID)
        if (!licenses.length) {
            message.error('请输入License')
            return
        }

        saveLoading.value = true
        let checkResult
        try {
            checkResult = await checkOtaTaskLicenseAPI({
                productId: product.value.productId || form.value.productId,
                licenses,
            })
        } catch (error) {
            console.error('校验License失败:', error)
            saveLoading.value = false
            return
        }
        if (checkResult.code !== 0) {
            saveLoading.value = false
            return
        }

        const invalidLicenses = checkResult.data?.invalidLicenses || []
        const validCount = checkResult.data?.validCount || 0
        if (invalidLicenses.length) {
            // 全部非法：不弹确认框，直接拦截（避免创建覆盖 0 台设备的空任务）
            if (validCount === 0) {
                message.error('全部 License 均不属于所选产品，无法创建任务')
                saveLoading.value = false
                return
            }
            // 部分非法：确认后仅提交合法 License，非法 License 不进任务、不计入覆盖设备数
            const invalidSet = new Set(invalidLicenses)
            const validLicenses = licenses.filter(item => !invalidSet.has(item))
            const { summary, licenseText } = buildInvalidLicenseConfirm(invalidLicenses, validCount)
            modal.confirm({
                title: '存在不属于所选产品的 License',
                content: h('div', [
                    h('p', { style: 'margin-bottom: 8px;' }, summary),
                    h('p', { style: 'margin-bottom: 0; color: #F56C6C; word-break: break-all;' }, licenseText),
                ]),
                okText: '继续创建',
                cancelText: '取消',
                onOk: () => submitTask(validLicenses),
                onCancel: () => { saveLoading.value = false },
            })
            return
        }

        await submitTask(licenses)
        return
    }

    const licenses = form.value.upgradeScopeType === 3 ? parseLicenseInput(form.value.specifyLicense2DID) : []
    await submitTask(licenses)
}
</script>

<style scoped>
.form-desc {
    color: #999;
    font-size: 13px;
    margin-top: 4px;
}

.estimate-device-count {
    margin-top: 8px;
    color: #303133;
    font-size: 13px;
    font-weight: 500;
}

.region-toolbar {
    display: flex;
    align-items: center;
    justify-content: flex-start;
    margin-bottom: 8px;
}

.region-tree-box {
    width: 100%;
    border: 1px solid #d9d9d9;
    border-radius: 4px;
    padding: 8px;
    max-height: 360px;
    overflow-y: auto;
}

</style>
