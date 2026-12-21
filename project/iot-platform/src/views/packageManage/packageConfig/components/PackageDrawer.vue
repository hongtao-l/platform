<script setup>
import { App } from 'antdv-next'
import { CloseOutlined, CheckOutlined, SettingOutlined, PlusOutlined, DeleteOutlined } from '@antdv-next/icons'
import { addPackage, updatePackageList } from '@/api/packages/package.js'
import { getPackageDetail, addRegionalPriceTemplate } from '@/api/packages/package.js'
import { getRegionAreaList } from '@/api/common.js'
import { matchTemplateId } from '../regionalTemplate.js'
import { getDescTagList, getDescTags } from '@/api/packages/packageDescTag.js'
import { getDurationList, getPackageTemplateList } from '@/api/packages/packageTemplate.js'
import Multilingual from '@/components/multilingual/index.vue'
import ReleaseAppSelect from './releaseAppSelect.vue'
import TemplateDetailCards from './TemplateDetailCards.vue'
import TagDialog from './tagDialog.vue'
import NameTemplateDialog from './NameTemplateDialog.vue'
import LabelCategoryDialog from './LabelCategoryDialog.vue'
import ProductSelect from '@/components/select/productSelect.vue'
import { getTags } from '@/api/packages/packageTag'
import { getPackageNameTemplateList, addPackageNameTemplate } from '@/api/packages/packageNameTemplate.js'
import { getPackageCategoryList } from '@/api/packages/packageLabelConfig.js'
import { getAppListByPermission } from '@/api/app/index.js'
import { nextTick, watch } from 'vue'
import { useAppStore } from '@/stores/app.js'

const { message, modal } = App.useApp()

const show = defineModel('show', { default: false })
const props = defineProps({
    editData: { type: Object, default: null },
    // 区域定价模板库由页面级共享状态传入（与「区域定价模板管理」弹窗同源）
    regionalTemplates: { type: Array, default: () => [] },
    // 页面提供的重载函数（另存为模板 / 抽屉打开时刷新共享模板库）
    reloadRegionalTemplates: { type: Function, default: null },
})
const emit = defineEmits(['success', 'manage-templates'])


const formRef = ref()
const submitting = ref(false)
const templateList = ref([])
const tagOptions = ref([])
const descTagOptions = ref([])

const tagDialogShow = ref(false)
const descTagDialogShow = ref(false)
const labelCategoryDialogShow = ref(false)
const nameTemplateDialogShow = ref(false)
const nameTemplates = ref([])
const applyingNameTemplate = ref(false)
const appliedNameTemplateId = ref(0)
const appliedNameLanguage = ref({})
const nameEditConfirming = ref(false)
const saveAsTemplateShow = ref(false)
const saveAsTemplateName = ref('')
const saveAsTemplateFormRef = ref()
const saveAsTemplateSubmitting = ref(false)
const saveAsTemplateRules = {
    templateName: [
        { required: true, message: '请输入模板名称', trigger: 'blur' },
        { max: 30, message: '模板名称不能超过30个字符', trigger: 'blur' },
    ],
}
const durationOptions = ref([])
// 区域定价：国家/地区列表（模板库由 props 传入，不再自带内部状态）
const countryList = ref([])

// 区域定价：另存为模板弹窗
const saveTemplateShow = ref(false)
const saveTemplateType = ref('nonSub')   // 当前来源定价块：nonSub | sub
const saveTemplateName = ref('')
const saveTemplateFormRef = ref()
const saveTemplateSubmitting = ref(false)

const saveTemplateRules = {
    name: [
        { required: true, message: '请输入模板名称', trigger: 'blur' },
        { max: 64, message: '模板名称过长', trigger: 'blur' },
    ],
}
const saveTemplateTitle = computed(() => saveTemplateType.value === 'sub'
    ? '另存为「订阅售价」区域定价模板'
    : '另存为「非订阅售价」区域定价模板')
const saveTemplateTip = computed(() => saveTemplateType.value === 'sub'
    ? '将保存当前「订阅售价」定价块的区域定价配置。'
    : '将保存当前「非订阅售价」定价块的区域定价配置。')

// --- 其他标签配置 ---
const categoryOptions = ref([])
const allAppList = ref([])
// selectedDurationKey 已移入 form 中，不再单独声明

const durationUnitMap = { 1: '天', 2: '月', 3: '年' }

async function loadDurationOptions() {
    try {
        durationOptions.value = [];
        const res = await getDurationList(form.applicationDirection)
        if (res.code === 0) {
            const list = res.data.list
            await nextTick()
            durationOptions.value = list.map((item, index) => ({
                label: `${item.serviceDuration || ''}${durationUnitMap[item.serviceDurationUnit] || ''}`,
                value: `${index}`, // 使用索引作为 value
                key: `${item.serviceDuration}-${item.serviceDurationUnit}`, // 用于标识时长和单位的组合
                unit: item.serviceDurationUnit,
                // 保留原始的 serviceDuration 值
                serviceDuration: item.serviceDuration,
                // 使用索引作为唯一的 key
            }))
            console.log('生成的durationOptions:', durationOptions.value)
        }
    } catch (error) {
        console.log('错误:', error)
    }
}

// 应用方向变化时重新加载生效时长


const form = reactive({
    languageName: { '1': '' },                     // 后端: languageName (json字符串), name 由 ['1'] 派生
    nameTemplateId: undefined,                      // 名称模板ID，undefined=未选中
    applicationDirection: 1,                        // 后端: applicationDirection (integer) 1设备、2用户
    serviceDuration: undefined,                     // 后端: serviceDuration (integer)
    serviceDurationUnit: undefined,                  // 后端: serviceDurationUnit (integer 1天/2月/3年)
    templateId: '',                                 // 后端: templateId (string, json数组)
    iapKeys: { sub: [], nonSub: [] },                 // 后端: iapKeys (按定价类型分组: {sub, nonSub})
    landingPageCN: '',                               // 国内落地页URL
    landingPageEN: '',                               // 海外落地页URL
    isSubscription: 0,                               // 后端: isSubscription (integer) 0未勾选、1订阅
    isNoSubscription: 0,                              // 后端: isNoSubscription (integer) 0未勾选、1非订阅
    isFree: 0,                                        // 后端: isFree (integer) 0否、1是
    noSubscriptionLinePriceCny: undefined,           // 后端: noSubscriptionLinePriceCny (integer, 分) 不订阅划线售价CNY
    noSubscriptionLinePriceUsd: undefined,           // 后端: noSubscriptionLinePriceUsd (integer, 分) 不订阅划线售价USD
    noSubscriptionPriceCny: undefined,              // 后端: noSubscriptionPriceCny (integer, 分) 不订阅售价CNY
    noSubscriptionPriceUsd: undefined,              // 后端: noSubscriptionPriceUsd (integer, 分) 不订阅售价USD
    saleLinePriceCny: undefined,                    // 后端: saleLinePriceCny (integer, 分) 订阅划线售价CNY
    saleLinePriceUsd: undefined,                    // 后端: saleLinePriceUsd (integer, 分) 订阅划线售价USD
    salePriceCny: undefined,                        // 后端: salePriceCny (integer, 分) 订阅售价CNY
    salePriceUsd: undefined,                        // 后端: salePriceUsd (integer, 分) 订阅售价USD
    subscriptionLanguageDesc: { '1': '' },          // 后端: subscriptionLanguageDesc (json字符串), ['1']即中文文案
    trialDay: undefined,                            // 后端: trialDay (integer)
    trialCount: 1,                                  // 试用期数（付费试用专用，固定为1，不可编辑）
    trialCondition: 0,                              // 试用条件：0不限制、1从未试用过该服务类型、2从未试用过此套餐
    trialType: 'free',                              // 后端: trialType (string 'free'|'paid')
    trialPriceCny: undefined,                       // 后端: trialPriceCny (integer, 分) 付费试用售价CNY
    trialPriceUsd: undefined,                       // 后端: trialPriceUsd (integer, 分) 付费试用售价USD
    descLabel: '',
    packageLabel: "",                                  // 后端: descLabel (string, json数组)
    freeTrial: 2, // 允许试用
    selectedDurationKey: '',                        // 下拉框绑定值，用于生效时长选择
    // --- 其他标签配置 ---
    releaseArea: [],                                  // 投放区域：数组，提交时 JSON.stringify 为 string
    releaseApp: [],                                  // 投放APP（数组，提交时 JSON.stringify 为 string）
    releaseOpsPosition: [],                          // 投放运营位（数组，提交时 JSON.stringify）
    categoryId: undefined,                           // 套餐分类ID（integer）
    deviceNum: 1,                                    // 可绑定设备数
    deviceBuyCount: 0,                               // 限制设备购买次数：0不限制
    userBuyCount: 0,                                 // 限制用户购买次数：0不限制
    productLimitType: 0,                             // 产品购买限制类型：0不限制、1白名单、2黑名单
    productLimit: [],                                // 限制产品ID数组
    // --- 区域定价（海外），单套结构，与后端两列一一对应，单位分 ---
    regionalPricingNonSub: { templateId: 0, defaultPriceUsd: undefined, overrides: [] },  // 后端: regionalPricingNonSub
    regionalPricingSub: { templateId: 0, defaultPriceUsd: undefined, overrides: [] },     // 后端: regionalPricingSub
})

// 内购Key Tab 状态（必须在 form 定义之后）
const activeIapTab = ref('')
const activePricingTabs = computed(() => {
    const tabs = []
    if (form.isSubscription) tabs.push({ key: 'sub', label: '订阅制' })
    if (form.isNoSubscription) tabs.push({ key: 'nonSub', label: '非订阅' })
    // 免费套餐不需要内购Key配置，不加入 Tab
    return tabs
})

// 订阅类型 checkbox-group（非订阅/订阅制）
const subTypeChecked = computed({
    get: () => {
        const arr = []
        if (form.isNoSubscription === 1) arr.push('noSub')
        if (form.isSubscription === 1) arr.push('sub')
        return arr
    },
    set: (val) => {
        form.isNoSubscription = val.includes('noSub') ? 1 : 0
        form.isSubscription = val.includes('sub') ? 1 : 0
    },
})

// 订阅类型勾选变化（排除免费套餐互斥）
function handleSubTypeChange() {
    if (form.isSubscription === 1 || form.isNoSubscription === 1) form.isFree = 0
    formRef.value?.validateFields(['isSubscription', 'isNoSubscription'])
}

// 免费套餐勾选变化（互斥清空订阅类型）
function handleFreeChange(e) {
    if (e.target.checked) {
        form.isSubscription = 0
        form.isNoSubscription = 0
    }
    formRef.value?.validateFields(['isSubscription', 'isNoSubscription'])
}
watch(activePricingTabs, (tabs) => {
    if (tabs.length === 0) {
        activeIapTab.value = ''
    } else if (!tabs.find(t => t.key === activeIapTab.value)) {
        activeIapTab.value = tabs[0].key
    } else if (!activeIapTab.value && tabs.length > 0) {
        activeIapTab.value = tabs[0].key
    }
}, { immediate: true })

// 应用方向变化 —— 仅由用户手动切换 radio 时触发
function handleApplicationDirectionChange() {
    form.serviceDuration = undefined
    form.serviceDurationUnit = undefined
    form.selectedDurationKey = ''
    form.templateId = ''
    loadDurationOptions()
}

// 生效时长变化 —— 仅由用户手动选择下拉框时触发
function handleDurationChange(key) {
    if (!key) {
        form.serviceDuration = undefined
        form.serviceDurationUnit = undefined
        form.templateId = ''
        templateList.value = []
        return
    }
    const matched = durationOptions.value.find(item => item.key === key)
    if (matched) {
        form.serviceDuration = matched.serviceDuration
        form.serviceDurationUnit = matched.unit
        form.templateId = ''
        loadTemplates()
    }
}


// 切换试用开关时重置试用配置为默认值
function handleTrialToggle(val) {
    if (val === 1) {
        form.trialType = 'free'
        form.trialPriceCny = undefined
        form.trialPriceUsd = undefined
        form.trialDay = 7
        form.trialCount = 1
        form.trialCondition = 0
    }
}

// 试用类型切换时自动调整试用期数
watch(() => form.trialType, (newType) => {
    if (newType === 'paid') {
        form.trialDay = 1
        form.trialCount = 1
    } else if (newType === 'free') {
        form.trialDay = form.trialDay || 7
        form.trialPriceCny = undefined
        form.trialPriceUsd = undefined
    }
})

const subscriptionTypeValidator = (rule, value) => {
    if (form.isFree === 1 || form.isSubscription === 1 || form.isNoSubscription === 1) {
        return Promise.resolve()
    }
    return Promise.reject(new Error('请至少选择一种订阅类型'))
}

const rules = {
    'languageName.1': [{ required: true, message: '请输入套餐名称', trigger: 'blur' }],
    applicationDirection: [{ required: true, message: '请选择应用方向', trigger: 'change' }],
    selectedDurationKey: [{ required: true, message: '请选择生效时长', trigger: 'change' }],
    templateId: [{
        required: true, message: '请选择套餐模板', trigger: 'change', validator: (rule, value) => {
            try {
                const arr = JSON.parse(value)
                if (Array.isArray(arr) && arr.length > 0) return Promise.resolve()
            } catch { }
            return Promise.reject(new Error('请选择套餐模板'))
        }
    }],
    isSubscription: [{ required: true, validator: subscriptionTypeValidator, trigger: 'change' }],
    isNoSubscription: [{ required: true, validator: subscriptionTypeValidator, trigger: 'change' }],
    descLabel: [],
    packageLabel: [],
    releaseArea: [],
    releaseApp: [],
    releaseOpsPosition: [],
    // 套餐分类：企业端非必填（平台端仍必填）。
    // 注意：appStore 在 <script setup> 末尾才声明，规则对象若直接读取会触发 TDZ，
    // 故只能在 validator 回调内读取（校验发生在 setup 完成之后）。
    categoryId: [{
        validator: () => {
            if (appStore.isPlatform && !form.categoryId) {
                return Promise.reject(new Error('请选择套餐分类'))
            }
            return Promise.resolve()
        },
        trigger: 'change',
    }],
    deviceNum: [{ required: true, message: '请输入可绑定设备数', trigger: 'blur' }],
}

const isEdit = computed(() => !!props.editData?.packageId)
const drawerTitle = computed(() => isEdit.value ? '编辑套餐' : '创建套餐')

// 购买限制辅助计算属性
const deviceBuyLimitEnabled = computed({
    get: () => form.deviceBuyCount > 0 ? 1 : 0,
    set: (val) => { form.deviceBuyCount = val === 1 ? (form.deviceBuyCount || 1) : 0 }
})
const userBuyLimitEnabled = computed({
    get: () => form.userBuyCount > 0 ? 1 : 0,
    set: (val) => { form.userBuyCount = val === 1 ? (form.userBuyCount || 1) : 0 }
})

const subscribeTextLangCount = computed(() =>
    Object.values(form.subscriptionLanguageDesc).filter(v => v && v.trim()).length
)

const saveAsTemplateLangCount = computed(() =>
    Object.values(form.languageName || {}).filter(value => String(value ?? '').trim()).length)



// --- 前端数组 ↔ 后端 JSON 字符串 ---
const tags = computed({
    get: () => { try { return JSON.parse(form.packageLabel) || [] } catch { return [] } },
    set: (val) => { form.packageLabel = JSON.stringify(val) },
})
const descTags = computed({
    get: () => { try { return JSON.parse(form.descLabel) || [] } catch { return [] } },
    set: (val) => { form.descLabel = JSON.stringify(val) },
})
const templateIds = computed({
    get: () => { try { return JSON.parse(form.templateId) || [] } catch { return [] } },
    set: (val) => { form.templateId = JSON.stringify(val) },
})

// --- 价格 元 ↔ 分 ---
function yuan2fen(v) { return (v === undefined || v === null || v === '') ? undefined : Math.round(Number(v) * 100) }
function fen2yuan(v) { return (v === undefined || v === null) ? undefined : Number((Number(v) / 100).toFixed(2)) }

// 非订阅价格
const noSubscriptionLinePriceCnyYuan = computed({
    get: () => fen2yuan(form.noSubscriptionLinePriceCny), set: (v) => { form.noSubscriptionLinePriceCny = yuan2fen(v) },
})
const noSubscriptionLinePriceUsdYuan = computed({
    get: () => fen2yuan(form.noSubscriptionLinePriceUsd), set: (v) => { form.noSubscriptionLinePriceUsd = yuan2fen(v) },
})
const noSubscriptionPriceCnyYuan = computed({
    get: () => fen2yuan(form.noSubscriptionPriceCny), set: (v) => { form.noSubscriptionPriceCny = yuan2fen(v) },
})
const noSubscriptionPriceUsdYuan = computed({
    get: () => fen2yuan(form.noSubscriptionPriceUsd), set: (v) => { form.noSubscriptionPriceUsd = yuan2fen(v) },
})
// 订阅价格
const saleLinePriceCnyYuan = computed({
    get: () => fen2yuan(form.saleLinePriceCny), set: (v) => { form.saleLinePriceCny = yuan2fen(v) },
})
const saleLinePriceUsdYuan = computed({
    get: () => fen2yuan(form.saleLinePriceUsd), set: (v) => { form.saleLinePriceUsd = yuan2fen(v) },
})
const salePriceCnyYuan = computed({
    get: () => fen2yuan(form.salePriceCny), set: (v) => { form.salePriceCny = yuan2fen(v) },
})
const salePriceUsdYuan = computed({
    get: () => fen2yuan(form.salePriceUsd), set: (v) => { form.salePriceUsd = yuan2fen(v) },
})

// 根据上架区域决定显示 CNY / USD
const showCny = computed(() => form.releaseArea.includes('1'))
const showUsd = computed(() => form.releaseArea.includes('2'))

// ==================== 区域定价（海外） ====================

// 是否投放海外 —— 复用既有 showUsd（RULE-003 的判据）
const showOversea = computed(() => showUsd.value)

// 海外默认价：投放海外时必填，未投放海外时不做必填（RULE-003）
const defaultPriceUsdRules = computed(() => showOversea.value
    ? [{ required: true, message: '请输入海外默认价', trigger: ['change', 'blur'] }]
    : [])

// 海外默认价 元 ↔ 分（与非订阅/订阅两个块一一对应）
const defaultPriceUsdNonSubYuan = computed({
    get: () => fen2yuan(form.regionalPricingNonSub.defaultPriceUsd),
    set: (v) => { form.regionalPricingNonSub.defaultPriceUsd = yuan2fen(v) },
})
const defaultPriceUsdSubYuan = computed({
    get: () => fen2yuan(form.regionalPricingSub.defaultPriceUsd),
    set: (v) => { form.regionalPricingSub.defaultPriceUsd = yuan2fen(v) },
})

// 国家覆盖表格列定义
const overrideColumns = [
    { key: 'countryCode', title: '国家/地区', dataIndex: 'countryCode' },
    { key: 'priceUsd', title: '售价（$）', dataIndex: 'priceUsd', width: 180 },
    { key: 'action', title: '操作', width: 100 },
]

function regionalKey(type) { return type === 'sub' ? 'regionalPricingSub' : 'regionalPricingNonSub' }
function regionalTypeLabel(type) { return type === 'sub' ? '订阅售价' : '非订阅售价' }

// 区域定价模板下拉的「强制重挂载」计数。受控 Select 在用户点选的一瞬间就改了内部状态，
// 只有 props.value 变化才会同步回来；当本次点选最终没有写回 templateId（用户取消覆盖 / 模板数据异常）时，
// 递增计数让下拉重挂载并重新读取 form 中的旧值，从而做到「确认后下拉才变更」
const regionalSelectVersion = reactive({ nonSub: 0, sub: 0 })
function rollbackRegionalSelect(type) { regionalSelectVersion[type]++ }

// 手动改动任一区域定价字段 → 该块 templateId 置 0（下拉置空、无模板），另一块不受影响
function markCustom(type) { form[regionalKey(type)].templateId = 0 }

// 模板库由页面级共享状态传入，本函数仅触发页面重载（另存 / 抽屉打开时）
async function loadRegionalTemplates() {
    if (typeof props.reloadRegionalTemplates === 'function') {
        await props.reloadRegionalTemplates()
    }
}

async function loadCountryList() {
    try {
        const res = await getRegionAreaList()
        if (res.code === 0) countryList.value = res.data || []
    } catch { /* ignore */ }
}

// templateId 指向的模板已被删除 / 类型已改变 / 区域定价已被修改（与当前表单内容不再一致）
// → 降级为无模板（下拉置空），不报错、不阻断保存。
// ⚠️ 只清 templateId，绝不触碰 defaultPriceUsd / overrides（快照语义：价格保留）
function reconcileTemplateId(key) {
    const target = form[key]
    if (!target) return
    target.templateId = matchTemplateId(props.regionalTemplates, target)
}

// 共享模板库变化（新增 / 编辑 / 删除）→ 立即校正两块下拉选中态，
// 保证「抽屉里选中的模板被删除后，下拉自动回退『自定义』、价格保留」
watch(() => props.regionalTemplates, () => {
    reconcileTemplateId('regionalPricingNonSub')
    reconcileTemplateId('regionalPricingSub')
})

// 详情回填：解析单套 JSON，templateId 缺失按 0 兜底，overrides 缺失兜底成 []
function normalizeRegionalPricing(raw) {
    const obj = typeof raw === 'string' ? safeParseJson(raw, {}) : (raw || {})
    const overrides = Array.isArray(obj.overrides) ? obj.overrides : []
    return {
        templateId: Number(obj.templateId) || 0,
        defaultPriceUsd: (obj.defaultPriceUsd === undefined || obj.defaultPriceUsd === null) ? undefined : obj.defaultPriceUsd,
        overrides: overrides.map((o, i) => ({
            __key: `${o.countryCode || 'row'}-${i}`,
            countryCode: o.countryCode || '',
            priceUsd: o.priceUsd,
        })),
    }
}

function filterTemplate(input, option) {
    return (option?.label || '').toLowerCase().includes(input.toLowerCase())
}

// 模板下拉：列出**本企业全部模板**（不按定价类型过滤，模板对两个定价块通用）；无模板时下拉为空
function templateOptions() {
    return (props.regionalTemplates || [])
        .map(t => ({ label: t.name, value: t.id }))
}

function handleTemplateChange(type, value) {
    const target = form[regionalKey(type)]
    // 清空模板（点下拉的 x）：连带清掉该块已应用的模板配置（默认价 + 国家覆盖），无模板即无配置
    if (!value) {
        target.templateId = 0
        target.defaultPriceUsd = undefined
        target.overrides = []
        return
    }
    const tpl = (props.regionalTemplates || []).find(t => Number(t.id) === Number(value))
    if (!tpl) {
        message.warning('模板数据异常，请重新选择')
        target.templateId = 0
        rollbackRegionalSelect(type)
        return
    }
    const cfg = tpl.regionalPricing || {}
    const hasTplValue = Number(cfg.defaultPriceUsd) > 0 || (cfg.overrides || []).length > 0
    if (!hasTplValue) {
        message.warning('模板数据异常，请重新选择')
        target.templateId = 0
        rollbackRegionalSelect(type)
        return
    }
    const apply = () => {
        target.defaultPriceUsd = Number(cfg.defaultPriceUsd) > 0 ? cfg.defaultPriceUsd : undefined
        target.overrides = (cfg.overrides || []).map((o, i) => ({
            __key: `${Date.now()}-${i}`,
            countryCode: o.countryCode || '',
            priceUsd: o.priceUsd,
        }))
        target.templateId = tpl.id
    }
    const hasCurrent = Number(target.defaultPriceUsd) > 0 || (target.overrides || []).length > 0
    if (hasCurrent) {
        modal.confirm({
            title: '覆盖确认',
            content: '当前区域定价已配置，选择模板将覆盖现有配置，是否继续？',
            okText: '确定',
            cancelText: '取消',
            onOk: () => { apply() },
            // 取消：templateId 未被写回，下拉显示回滚到 form 中的旧值
            onCancel: () => { rollbackRegionalSelect(type) },
        })
    } else {
        apply()
    }
}

function countrySelectOptions(type, record) {
    const used = new Set((form[regionalKey(type)].overrides || [])
        .map(r => r.countryCode).filter(Boolean))
    used.delete(record.countryCode)
    return countryList.value.map(c => ({ label: c.name, value: c.code, disabled: used.has(c.code) }))
}

function filterCountry(input, option) {
    return (option?.label || '').toLowerCase().includes(input.toLowerCase())
}

function addOverride(type) {
    const target = form[regionalKey(type)]
    target.overrides.push({ __key: `${Date.now()}-${target.overrides.length}`, countryCode: '', priceUsd: undefined })
    markCustom(type)
}

function removeOverride(type, record) {
    const target = form[regionalKey(type)]
    const idx = target.overrides.indexOf(record)
    if (idx > -1) target.overrides.splice(idx, 1)
    markCustom(type)
}

// RULE-004：同一区块内国家不可重复
function handleOverrideCountryChange(type, record, value) {
    const dup = form[regionalKey(type)].overrides.some(r => r !== record && r.countryCode && r.countryCode === value)
    if (dup) {
        message.warning('该国家已添加')
        record.countryCode = ''
        return
    }
    markCustom(type)
}

function collectRegionalOverrides(type) {
    return (form[regionalKey(type)].overrides || []).map(r => ({
        countryCode: r.countryCode,
        priceUsd: Number(r.priceUsd) || 0,
    }))
}

function buildRegionalPricing(type) {
    const src = form[regionalKey(type)]
    return {
        templateId: Number(src.templateId) || 0,
        defaultPriceUsd: Number(src.defaultPriceUsd) || 0,
        overrides: collectRegionalOverrides(type),
    }
}

// RULE-004：国家不可重复、覆盖价 > 0
function validateRegionalPricing() {
    if (form.isFree === 1) return true
    const blocks = []
    if (form.isNoSubscription === 1) blocks.push('nonSub')
    if (form.isSubscription === 1) blocks.push('sub')
    for (const type of blocks) {
        const codes = []
        for (const row of form[regionalKey(type)].overrides || []) {
            if (!row.countryCode) {
                message.warning(`「${regionalTypeLabel(type)}」区域定价请选择国家/地区`)
                return false
            }
            if (!(Number(row.priceUsd) > 0)) {
                message.warning(`「${regionalTypeLabel(type)}」区域定价的国家覆盖价必须大于0`)
                return false
            }
            if (codes.includes(row.countryCode)) {
                message.warning(`「${regionalTypeLabel(type)}」区域定价存在重复国家`)
                return false
            }
            codes.push(row.countryCode)
        }
    }
    return true
}

// 另存为模板：当前块那一套「默认价空 且 国家覆盖空」才拦截（FUNC-003）
function openSaveTemplate(type) {
    const src = form[regionalKey(type)]
    const defaultEmpty = !(Number(src.defaultPriceUsd) > 0)
    const overridesEmpty = !(src.overrides && src.overrides.length)
    if (defaultEmpty && overridesEmpty) {
        message.warning('请先配置区域定价后再另存为模板')
        return
    }
    for (const row of src.overrides || []) {
        if (!row.countryCode) { message.warning('请先完善国家/地区覆盖配置'); return }
        if (!(Number(row.priceUsd) > 0)) { message.warning('国家覆盖价必须大于0'); return }
    }
    saveTemplateType.value = type
    saveTemplateName.value = ''
    saveTemplateShow.value = true
}

async function submitSaveTemplate() {
    await saveTemplateFormRef.value?.validate()
    const type = saveTemplateType.value
    saveTemplateSubmitting.value = true
    try {
        // 模板侧不记录「来自哪个模板」，提交体为单套结构且不含 templateId
        const res = await addRegionalPriceTemplate({
            name: saveTemplateName.value.trim(),
            pricingType: type,
            regionalPricing: {
                defaultPriceUsd: Number(form[regionalKey(type)].defaultPriceUsd) || 0,
                overrides: collectRegionalOverrides(type),
            },
        })
        if (res.code !== 0) return
        message.success('保存成功')
        saveTemplateShow.value = false
        await loadRegionalTemplates()
        // 新模板作为本次填充来源（后端返回的 id 即为已落库的有效模板）
        const newId = Number(res.data?.id) || 0
        form[regionalKey(type)].templateId = newId
    } finally {
        saveTemplateSubmitting.value = false
    }
}

// 付费试用价格
const trialPriceCnyYuan = computed({
    get: () => fen2yuan(form.trialPriceCny), set: (v) => { form.trialPriceCny = yuan2fen(v) },
})
const trialPriceUsdYuan = computed({
    get: () => fen2yuan(form.trialPriceUsd), set: (v) => { form.trialPriceUsd = yuan2fen(v) },
})

// 试用售价校验器工厂：返回 Promise（antdv 推荐写法），读取 form 中的分字段（不依赖模板 ref 解包，避免 undefined/NaN 误判）
function trialPriceValidator(field) {
    return () => {
        if (form.trialType !== 'paid') return Promise.resolve()
        const v = form[field]
        if (v === undefined || v === null || v === '' || Number(v) <= 0) {
            return Promise.reject(new Error('试用售价必须大于0'))
        }
        return Promise.resolve()
    }
}

// 防止价格输入非数字字符（如 e、+、-）
watchEffect(() => {
    const keys = ['noSubscriptionLinePriceCny', 'noSubscriptionLinePriceUsd', 'noSubscriptionPriceCny', 'noSubscriptionPriceUsd', 'saleLinePriceCny', 'saleLinePriceUsd', 'salePriceCny', 'salePriceUsd', 'trialPriceCny', 'trialPriceUsd']
    keys.forEach(key => {
        const val = form[key]
        if (val !== undefined && val !== null && typeof val === 'number' && !Number.isFinite(val)) {
            form[key] = undefined
        }
    })
    // 区域定价：两块各自净化（默认价 / 逐行覆盖价）
    for (const type of ['nonSub', 'sub']) {
        const target = form[regionalKey(type)]
        if (!target) continue
        const dv = target.defaultPriceUsd
        if (dv !== undefined && dv !== null && typeof dv === 'number' && !Number.isFinite(dv)) {
            target.defaultPriceUsd = undefined
        }
        for (const row of target.overrides || []) {
            if (row.priceUsd !== undefined && row.priceUsd !== null && typeof row.priceUsd === 'number' && !Number.isFinite(row.priceUsd)) {
                row.priceUsd = undefined
            }
        }
    }
})

async function loadTemplates() {
    if (!form.serviceDuration || !form.serviceDurationUnit) {
        templateList.value = []
        return
    }
    try {
        const res = await getPackageTemplateList({
            serviceDuration: form.serviceDuration,
            applicationDirection: form.applicationDirection,
            serviceDurationUnit: form.serviceDurationUnit,
        })
        if (res.code === 0) templateList.value = res.data?.list
    } catch { /* ignore */ }
}
async function loadTags() {
    try {
        const res = await getTags()
        if (res.code === 0) tagOptions.value = res.data || []
    } catch { /* ignore */ }
}

async function loadDescTags() {
    try {
        const res = await getDescTags()
        if (res.code === 0) descTagOptions.value = res.data || []
    } catch { /* ignore */ }
}

// --- 加载全部 App 并自动填充 iapKeys ---
async function loadAllApps() {
    try {
        const res = await getAppListByPermission()
        const list = (res.code === 0 && Array.isArray(res.data)) ? res.data : []
        allAppList.value = list
        // 确保三个 bucket 都存在（兼容旧数据）
        if (!form.iapKeys || Array.isArray(form.iapKeys)) {
            form.iapKeys = { sub: [], nonSub: [] }
        }
        for (const pt of ['sub', 'nonSub']) {
            if (!form.iapKeys[pt]) form.iapKeys[pt] = []

            const existingMap = {}
            form.iapKeys[pt].forEach(item => { existingMap[item.appId || item.appCode] = item })

            form.iapKeys[pt] = list.map(a => ({
                ...a,
                appleKey: existingMap[a.appCode]?.appleKey || '',
                googleKey: existingMap[a.appCode]?.googleKey || '',
                wechatKey: existingMap[a.appCode]?.wechatKey || '',
            }))
        }
    } catch { /* ignore */ }
}

// --- 其他标签配置：数据加载 ---
async function loadCategoryOptions() {
    try {
        const res = await getPackageCategoryList()
        if (res.code === 0) categoryOptions.value = res.data?.list || []
    } catch { /* ignore */ }
}

// ==================== 套餐名称模板 ====================
const nameTemplateOptions = computed(() => nameTemplates.value.map(item => ({
    label: item.templateName || item.name,
    value: item.id,
})))

function findNameTemplate(id) {
    return nameTemplates.value.find(item => Number(item.id) === Number(id))
}

function parseTemplateLanguage(tpl) {
    const raw = tpl?.language
    if (!raw) return {}
    let lang = {}
    if (typeof raw === 'object') lang = { ...raw }
    else {
        try { lang = JSON.parse(raw) || {} } catch { return {} }
    }
    for (const code of Object.keys(lang)) {
        if (!String(lang[code] ?? '').trim()) delete lang[code]
    }
    return lang
}

// 仅比较非空语言值，忽略多语言弹窗自动补全的空字段
function languageSignature(lang) {
    return Object.keys(lang || {})
        .filter(code => String(lang[code] ?? '').trim())
        .sort()
        .map(code => `${code}:${String(lang[code]).trim()}`)
        .join('|')
}

async function loadNameTemplates() {
    try {
        const res = await getPackageNameTemplateList()
        if (res.code === 0) nameTemplates.value = res.data?.list || []
    } catch { /* ignore */ }
}

// 应用模板：套餐多语言严格以模板为准（模板未包含的语言会被移除）
function applyNameTemplate(tpl) {
    applyingNameTemplate.value = true
    const lang = { ...parseTemplateLanguage(tpl), '1': tpl.name }
    form.languageName = lang
    form.nameTemplateId = Number(tpl.id)
    appliedNameTemplateId.value = Number(tpl.id)
    appliedNameLanguage.value = { ...lang }
    nextTick(() => { applyingNameTemplate.value = false })
}

function handleNameTemplateChange(value) {
    const prev = appliedNameTemplateId.value
    if (!value) {
        form.nameTemplateId = undefined
        appliedNameTemplateId.value = 0
        appliedNameLanguage.value = {}
        return
    }
    const tpl = findNameTemplate(value)
    if (!tpl) {
        message.warning('模板数据异常，请重新选择')
        form.nameTemplateId = prev || undefined
        return
    }
    const currentName = (form.languageName?.['1'] || '').trim()
    const hasCurrent = Object.values(form.languageName || {}).some(v => (v || '').trim())
    const targetLang = { ...parseTemplateLanguage(tpl), '1': tpl.name }
    const languageChanged = languageSignature(form.languageName) !== languageSignature(targetLang)
    if (hasCurrent && (currentName !== tpl.name || languageChanged)) {
        modal.confirm({
            title: '覆盖确认',
            content: '选择名称模板将覆盖当前套餐名称及多语言配置（模板未包含的语言会被移除），是否继续？',
            okText: '确定',
            cancelText: '取消',
            onOk: () => { applyNameTemplate(tpl) },
            onCancel: () => { form.nameTemplateId = prev || undefined },
        })
    } else {
        applyNameTemplate(tpl)
    }
}

// 名称模板管理弹窗变更后：刷新下拉；当前模板被删除则解绑（名称保留）；
// 当前模板仅改名/改多语言且表单名称仍与旧模板一致时，同步刷新抽屉内名称
async function handleNameTemplateDialogChange() {
    const oldTpl = findNameTemplate(form.nameTemplateId)
    const currentMatchesOld = !!oldTpl && (form.languageName?.['1'] || '').trim() === oldTpl.name
    await loadNameTemplates()
    const newTpl = findNameTemplate(form.nameTemplateId)
    if (form.nameTemplateId && !newTpl) {
        form.nameTemplateId = undefined
        appliedNameTemplateId.value = 0
        appliedNameLanguage.value = {}
        return
    }
    if (currentMatchesOld && newTpl) applyNameTemplate(newTpl)
}

// 另存为模板：把当前套餐名称与多语言保存为名称模板，并绑定当前模板
function openSaveAsNameTemplate() {
    const name = (form.languageName?.['1'] || '').trim()
    if (!name) {
        message.warning('请先输入套餐名称')
        return
    }
    if (form.nameTemplateId) {
        message.info('当前套餐名称已绑定名称模板，无需另存')
        return
    }
    saveAsTemplateName.value = name
    saveAsTemplateShow.value = true
    nextTick(() => saveAsTemplateFormRef.value?.clearValidate())
}

async function submitSaveAsNameTemplate() {
    await saveAsTemplateFormRef.value?.validate()
    const name = (form.languageName?.['1'] || '').trim()
    if (!name) {
        message.warning('请先输入套餐名称')
        return
    }
    saveAsTemplateSubmitting.value = true
    try {
        const res = await addPackageNameTemplate({
            templateName: saveAsTemplateName.value.trim(),
            name,
            language: JSON.stringify(form.languageName),
        })
        if (res.code === 0) {
            message.success('已保存为名称模板')
            saveAsTemplateShow.value = false
            await loadNameTemplates()
            const tpl = findNameTemplate(res.data?.id)
            if (tpl) applyNameTemplate(tpl)
        }
    } catch { /* ignore */ } finally {
        saveAsTemplateSubmitting.value = false
    }
}

// 手动修改名称（含中文输入、多语言弹窗）→ 提示解除模板关联
watch(() => form.languageName, () => {
    if (applyingNameTemplate.value || !form.nameTemplateId || nameEditConfirming.value) return
    // 仅打开多语言弹窗时，组件会自动补全空字段，不视为修改
    if (languageSignature(form.languageName) === languageSignature(appliedNameLanguage.value)) return
    const tpl = findNameTemplate(form.nameTemplateId)
    nameEditConfirming.value = true
    modal.confirm({
        title: '解除名称模板关联',
        content: '修改套餐名称将解除与名称模板的关联，是否继续？',
        okText: '解除关联',
        cancelText: '取消',
        onOk: () => {
            form.nameTemplateId = undefined
            appliedNameTemplateId.value = 0
            appliedNameLanguage.value = {}
            nameEditConfirming.value = false
        },
        onCancel: () => {
            nameEditConfirming.value = false
            if (!tpl) return
            applyingNameTemplate.value = true
            // 取消必须完整回滚到绑定/回填时的多语言快照，不能保留本次输入
            const baseline = Object.keys(appliedNameLanguage.value).length
                ? { ...appliedNameLanguage.value }
                : { ...parseTemplateLanguage(tpl), '1': tpl.name }
            form.languageName = baseline
            nextTick(() => { applyingNameTemplate.value = false })
        },
    })
}, { deep: true })


function safeParseJson(str, fallback = {}) {
    if (!str) return fallback
    if (typeof str === 'object') return str
    try { return JSON.parse(str) } catch { return fallback }
}

function resetForm() {
    Object.assign(form, {
        languageName: { '1': '' },
        nameTemplateId: undefined,
        applicationDirection: 1,
        serviceDuration: undefined,
        serviceDurationUnit: undefined,
        templateId: '',
        iapKeys: { sub: [], nonSub: [] },
        landingPageCN: '',
        landingPageEN: '',
        isSubscription: 0,
        isNoSubscription: 0,
        isFree: 0,
        noSubscriptionLinePriceCny: undefined,
        noSubscriptionLinePriceUsd: undefined,
        noSubscriptionPriceCny: undefined,
        noSubscriptionPriceUsd: undefined,
        saleLinePriceCny: undefined,
        saleLinePriceUsd: undefined,
        salePriceCny: undefined,
        salePriceUsd: undefined,
        // 区域定价（海外）：两套独立配置，单位为分，模板下拉置空（无模板）
        regionalPricingNonSub: { templateId: 0, defaultPriceUsd: undefined, overrides: [] },
        regionalPricingSub: { templateId: 0, defaultPriceUsd: undefined, overrides: [] },
        subscriptionLanguageDesc: { '1': '' },
        trialDay: undefined,
        trialCount: 1,
        trialCondition: 0,
        trialType: 'free',
        trialPriceCny: undefined,
        trialPriceUsd: undefined,
        descLabel: '',
        packageLabel: "",
        releaseArea: [],
        releaseApp: [],
        releaseOpsPosition: [],
        categoryId: undefined,
        deviceNum: 1,
        deviceBuyCount: 0,
        userBuyCount: 0,
        productLimitType: 0,
        productLimit: [],
    })
    form.selectedDurationKey = ''
    appliedNameTemplateId.value = 0
    appliedNameLanguage.value = { ...form.languageName }
    applyingNameTemplate.value = false
}

// 规范化 iapKeys 为新结构 {sub, nonSub}（兼容旧数组格式）
function normalizeIapKeys(rawKeys, isSub, isNoSub) {
    // 1. 新结构（对象，有 sub/nonSub 任一 key）
    if (rawKeys && typeof rawKeys === 'object' && !Array.isArray(rawKeys)) {
        return {
            sub: rawKeys.sub || [],
            nonSub: rawKeys.nonSub || [],
        }
    }

    // 2. 旧结构（数组）→ 按定价类型迁移
    if (Array.isArray(rawKeys) && rawKeys.length > 0) {
        return {
            sub: isSub ? rawKeys : [],
            nonSub: isNoSub ? rawKeys : (isSub ? [] : rawKeys),
        }
    }

    // 3. 空数据
    return { sub: [], nonSub: [] }
}

function cleanIapKeysForSubmit(keys) {
    if (!keys || Array.isArray(keys)) return { sub: [], nonSub: [] }
    const result = {}
    for (const pt of ['sub', 'nonSub']) {
        result[pt] = (keys[pt] || []).map(item => ({
            appCode: item.appCode,
            googleKey: (item.googleKey || '').trim(),
            appleKey: (item.appleKey || '').trim(),
            wechatKey: (item.wechatKey || '').trim(),
        }))
    }
    return result
}

// 打开初始化 / 关闭清理
watch(show, (val) => {
    if (val) {
        handleOpen()
    } else {
        formRef.value?.clearValidate()
    }
})

async function handleOpen() {
    loadDescTags()
    loadTags()
    loadCategoryOptions()
    // 名称模板下拉与区域定价模板先就绪，回填后才能正确显示选中项/校验 templateId
    const regionalReady = Promise.all([loadRegionalTemplates(), loadCountryList(), loadNameTemplates()])
    await loadDurationOptions()
    await regionalReady
    // 等待父级重载后的共享模板库经 props 传回，避免按旧列表误清 templateId（F11）
    await nextTick()
    if (props.editData?.packageId) {
        try {
            const res = await getPackageDetail(props.editData.packageId)
            if (res.code !== 0 || !res.data) return
            const d = res.data
            await nextTick()
            applyingNameTemplate.value = true
            Object.assign(form, {
                languageName: safeParseJson(d.languageName, { '1': d.name || '' }),
                nameTemplateId: d.nameTemplateId || undefined,
                applicationDirection: d.applicationDirection ?? 1,
                serviceDuration: d.serviceDuration ?? undefined,
                serviceDurationUnit: d.serviceDurationUnit ?? undefined,
                templateId: d.templateId || '',
                iapKeys: normalizeIapKeys(d.iapKeys || {}, d.isSubscription, d.isNoSubscription),
                landingPageCN: d.landingPageCN || '',
                landingPageEN: d.landingPageEN || '',
                isSubscription: d.isSubscription ?? 0,
                isNoSubscription: d.isNoSubscription ?? 0,
                isFree: d.isFree ?? 0,
                noSubscriptionLinePriceCny: d.noSubscriptionLinePriceCny,
                noSubscriptionLinePriceUsd: d.noSubscriptionLinePriceUsd,
                noSubscriptionPriceCny: d.noSubscriptionPriceCny,
                noSubscriptionPriceUsd: d.noSubscriptionPriceUsd,
                saleLinePriceCny: d.saleLinePriceCny,
                saleLinePriceUsd: d.saleLinePriceUsd,
                salePriceCny: d.salePriceCny,
                salePriceUsd: d.salePriceUsd,
                regionalPricingNonSub: normalizeRegionalPricing(d.regionalPricingNonSub),
                regionalPricingSub: normalizeRegionalPricing(d.regionalPricingSub),
                subscriptionLanguageDesc: safeParseJson(d.subscriptionLanguageDesc, { '1': '' }),
                trialDay: d.trialDay,
                trialCount: d.trialCount ?? 1,
                freeTrial: d.freeTrial,
                trialCondition: d.trialCondition ?? 0,
                trialType: d.trialType || 'free',
                trialPriceCny: d.trialPriceCny ?? undefined,
                trialPriceUsd: d.trialPriceUsd ?? undefined,
                descLabel: d.descLabel || '',
                packageLabel: d.packageLabel || "",
                companyId: d.companyId || '',
                releaseArea: d.releaseArea ? (typeof d.releaseArea === 'string' ? JSON.parse(d.releaseArea) : d.releaseArea) : [],
                releaseApp: d.releaseApp ? (typeof d.releaseApp === 'string' ? JSON.parse(d.releaseApp) : d.releaseApp) : [],
                releaseOpsPosition: d.releaseOpsPosition ? (typeof d.releaseOpsPosition === 'string' ? JSON.parse(d.releaseOpsPosition) : d.releaseOpsPosition) : [],
                categoryId: d.categoryId || undefined,
                deviceNum: d.deviceNum ?? 1,
                deviceBuyCount: d.deviceBuyCount ?? 0,
                userBuyCount: d.userBuyCount ?? 0,
                productLimitType: d.productLimitType ?? 0,
                productLimit: d.productLimit ? (typeof d.productLimit === 'string' ? JSON.parse(d.productLimit) : d.productLimit) : [],
            })
            appliedNameTemplateId.value = Number(d.nameTemplateId || 0)
            appliedNameLanguage.value = { ...form.languageName }
            // 模板已被删除或不可见时，回显降级为无模板
            reconcileTemplateId('regionalPricingNonSub')
            reconcileTemplateId('regionalPricingSub')
            // 详情的 applicationDirection 可能与默认值不同，需重新加载时长列表
            await loadDurationOptions()
            await nextTick()
            applyingNameTemplate.value = false
            // 根据 serviceDuration 和 serviceDurationUnit 拼接 key 回显下拉框
            if (d.serviceDuration && d.serviceDurationUnit) {
                form.selectedDurationKey = `${d.serviceDuration}-${d.serviceDurationUnit}`
            }
            // 直接加载模板，不经过 watcher，避免 templateId 被清空
            loadTemplates()
            // 详情回填后再加载 App 列表，合并已有 iapKeys
            await loadAllApps()
        } catch { applyingNameTemplate.value = false }
    } else {
        resetForm()
        await nextTick()
        formRef.value?.clearValidate()
        await loadAllApps()
    }
}

async function handleSubmit() {
    await formRef.value?.validate()
    if (!validateRegionalPricing()) return
    submitting.value = true
    try {
        const raw = toRaw(form)
        const { selectedDurationKey: _, ...formData } = raw
        const payload = {
            ...formData,
            name: raw.languageName['1'] || '',
            nameTemplateId: raw.nameTemplateId || 0,
            languageName: JSON.stringify(raw.languageName),
            subscriptionLanguageDesc: JSON.stringify(raw.subscriptionLanguageDesc),
            isSubscription: raw.isSubscription,
            isNoSubscription: raw.isNoSubscription,
            isFree: raw.isFree,
            releaseArea: JSON.stringify(raw.releaseArea || []),
            releaseApp: JSON.stringify(raw.releaseApp || []),
            releaseOpsPosition: JSON.stringify(raw.releaseOpsPosition || []),
            // iapKeys: 清洗每层的展示字段，只保留 appCode/googleKey/appleKey
            iapKeys: cleanIapKeysForSubmit(raw.iapKeys),
        }
        if (raw.applicationDirection !== 1) delete payload.deviceNum
        payload.deviceBuyCount = raw.deviceBuyCount
        payload.userBuyCount = raw.userBuyCount
        payload.productLimitType = raw.productLimitType
        payload.productLimit = JSON.stringify(raw.productLimit || [])
        if (raw.freeTrial === 1) {
            payload.trialType = raw.trialType
        }
        // 区域定价（海外）：两套独立字段，单位分；不再发送旧的两个 USD 单值列（后端保留原值）
        delete payload.noSubscriptionPriceUsd
        delete payload.salePriceUsd
        if (raw.isFree === 1) {
            // RULE-005：免费套餐不保存区域定价
            delete payload.regionalPricingNonSub
            delete payload.regionalPricingSub
        } else {
            payload.regionalPricingNonSub = buildRegionalPricing('nonSub')
            payload.regionalPricingSub = buildRegionalPricing('sub')
        }
        // 老套餐页：保持待上架
        payload.status = 2
        if (isEdit.value) payload.packageId = props.editData.packageId
        const fn = isEdit.value ? updatePackageList : addPackage
        const res = await fn(payload)
        if (res.code === 0) {
            message.success(isEdit.value ? '编辑成功' : '创建成功')
            show.value = false
            emit('success')
        }
    } finally {
        submitting.value = false
    }
}

const appStore = useAppStore();</script>

<template>
    <a-drawer v-model:open="show" :title="drawerTitle" :size="760" placement="right"
        :mask="{ closable: false }" destroy-on-hidden>
        <a-form ref="formRef" :model="form" :rules="rules" layout="vertical" :disabled="submitting">

            <!-- 套餐名称 -->
            <a-form-item name="languageName.1">
                <template #label>
                    <div class="inline-flex items-center gap-8 w-full">
                        <span class="mr-4">套餐名称</span>
                        <a-select v-model:value="form.nameTemplateId" size="small" placeholder="选择名称模板"
                            allow-clear style="width: 160px"
                            :options="nameTemplateOptions" @change="handleNameTemplateChange" />
                        <a-button type="link" size="small" class="p-0"
                            @click.stop="nameTemplateDialogShow = true">管理</a-button>
                        <a-button type="link" size="small" class="p-0"
                            @click.stop="openSaveAsNameTemplate">另存为模板</a-button>
                    </div>
                </template>
                <a-input v-model:value="form.languageName['1']" placeholder="请输入套餐名称" :maxlength="30" show-count />
                <div class="mt-4">
                    <Multilingual :link="true" v-model="form.languageName" show-word-limit :maxlength="30"
                        :ai-translate="null" dialog-title="套餐名称—多语言翻译" />
                </div>
            </a-form-item>

            <!-- 选择套餐服务 -->
            <div class="section-block-gray">
                <div class="section-title">选择套餐服务</div>

                <a-form-item label="应用方向" name="applicationDirection">
                    <a-radio-group v-model:value="form.applicationDirection"
                        :options="[{ label: '设备套餐', value: 1 }, { label: '用户套餐', value: 2 }]"
                        @change="handleApplicationDirectionChange" />
                </a-form-item>

                <a-row :gutter="16">
                    <a-col :span="12">
                        <a-form-item label="生效时长" name="selectedDurationKey">
                            <a-select v-model:value="form.selectedDurationKey" placeholder="请选择" allow-clear
                                style="width: 100%" @change="handleDurationChange"
                                :options="durationOptions.map(item => ({ label: item.label, value: item.key }))" />
                        </a-form-item>
                    </a-col>
                    <a-col :span="12">
                        <a-form-item label="套餐模板" name="templateId">
                            <a-select :disabled="!form.serviceDuration" v-model:value="templateIds" mode="multiple"
                                placeholder="选择模板" style="width: 100%" allow-clear
                                :options="templateList.map(item => ({ label: item.name, value: item.id }))" />
                        </a-form-item>
                    </a-col>
                </a-row>
                <TemplateDetailCards :template-ids="templateIds" :template-list="templateList" />
            </div>

            <!-- 可绑定设备数（仅设备套餐） -->
            <a-form-item v-if="form.applicationDirection === 1" label="可绑定设备数" name="deviceNum">
                <a-input-number v-model:value="form.deviceNum" :min="0" :max="9999" style="width: 100%" />
            </a-form-item>

            <!-- 购买限制设置 -->
            <div class="section-block-gray">
                <a-form-item>
                    <template #label>
                        <span class="font-600">限制设备购买次数</span>
                    </template>
                    <a-radio-group v-model:value="deviceBuyLimitEnabled"
                        :options="[{ label: '不限制', value: 0 }, { label: '限制', value: 1 }]" />
                </a-form-item>
                <a-form-item v-if="deviceBuyLimitEnabled === 1" label="购买次数上限" name="deviceBuyCount"
                    :rules="[{ required: true, message: '请输入购买次数上限', trigger: 'blur' }]">
                    <a-input-number v-model:value="form.deviceBuyCount" :min="0" :max="9999" style="width: 100%" />
                </a-form-item>

                <a-divider style="margin: 12px 0;" />

                <a-form-item>
                    <template #label>
                        <span class="font-600">限制用户购买次数</span>
                    </template>
                    <a-radio-group v-model:value="userBuyLimitEnabled"
                        :options="[{ label: '不限制', value: 0 }, { label: '限制', value: 1 }]" />
                </a-form-item>
                <a-form-item v-if="userBuyLimitEnabled === 1" label="购买次数上限" name="userBuyCount"
                    :rules="[{ required: true, message: '请输入购买次数上限', trigger: 'blur' }]">
                    <a-input-number v-model:value="form.userBuyCount" :min="0" :max="9999" style="width: 100%" />
                </a-form-item>

                <a-divider style="margin: 12px 0;" />

                <a-form-item>
                    <template #label>
                        <span class="font-600">限制产品购买</span>
                    </template>
                    <a-radio-group v-model:value="form.productLimitType"
                        :options="[{ label: '不限制', value: 0 }, { label: '黑名单', value: 2 }, { label: '白名单', value: 1 }]" />
                </a-form-item>
                <a-form-item v-if="form.productLimitType > 0" :label="form.productLimitType === 1 ? '白名单产品' : '黑名单产品'"
                    name="productLimit"
                    :rules="[{ required: true, type: 'array', min: 1, message: '请选择产品', trigger: 'change' }]">
                    <ProductSelect multiple v-model="form.productLimit" style="width: 100%" placeholder="搜索并选择产品ID" showId />
                </a-form-item>
            </div>

            <!-- 套餐定价 -->
            <a-form-item label="套餐定价" name="isSubscription">
                <a-checkbox-group v-model:value="subTypeChecked"
                    :options="[{ label: '非订阅', value: 'noSub' }, { label: '订阅制', value: 'sub' }]"
                    @change="handleSubTypeChange" />
                <a-checkbox v-model:checked="form.isFree" :checked-value="1" :un-checked-value="0"
                    @change="handleFreeChange">
                    <span class="free-package-tag">免费套餐</span>
                </a-checkbox>
            </a-form-item>

            <a-alert v-if="form.isFree === 1" title="免费套餐用户无需付费，请仔细核对套餐内容和服务范围。" type="warning" :closable="false"
                show-icon class="mb-16" />

            <!-- 定价区域：非订阅 -->
            <div v-if="form.isNoSubscription === 1 && form.isFree !== 1" class="section-block-gray">
                <div class="section-title">非订阅定价</div>
                <a-row :gutter="16">
                    <a-col :span="12">
                        <a-form-item label="划线价（¥）" name="noSubscriptionLinePriceCny">
                            <a-input-number v-model:value="noSubscriptionLinePriceCnyYuan" :min="0"
                                :precision="2" :controls="false" placeholder="0.00" style="width: 100%" />
                        </a-form-item>
                    </a-col>
                    <a-col :span="12">
                        <a-form-item label="划线价（$）" name="noSubscriptionLinePriceUsd">
                            <a-input-number v-model:value="noSubscriptionLinePriceUsdYuan" :min="0"
                                :precision="2" :controls="false" placeholder="0.00" style="width: 100%" />
                        </a-form-item>
                    </a-col>
                </a-row>

                <a-row :gutter="16">
                    <a-col :span="12">
                        <a-form-item label="售价（¥）" name="noSubscriptionPriceCny"
                            :rules="[{ required: true, message: '请输入售价', trigger: 'blur' }]">
                            <a-input-number v-model:value="noSubscriptionPriceCnyYuan" :min="0"
                                :precision="2" :controls="false" placeholder="0.00" style="width: 100%" />
                        </a-form-item>
                    </a-col>
                </a-row>

                <!-- 区域定价（海外）——非订阅 -->
                <div class="regional-pricing-block">
                    <div class="section-title">区域定价（海外）</div>
                    <a-alert v-if="!showOversea" type="info" :closable="false" show-icon class="mb-16"
                        message="当前套餐未投放海外，区域定价暂不生效；若后续投放海外将按此配置售卖。" />

                    <div class="regional-toolbar">
                        <span class="form-label">定价模板</span>
                        <!-- 单向绑定：不直绑 v-model，避免用户选模板后弹「覆盖确认」时
                             templateId 已被改掉；只有 apply()（或清空/异常分支）才写回 form。
                             :key 用于取消覆盖后强制重挂载，让下拉显示回滚到 form 中的旧值 -->
                        <a-select :key="regionalSelectVersion.nonSub" :value="form.regionalPricingNonSub.templateId || undefined"
                            :options="templateOptions()" :filter-option="filterTemplate" show-search
                            placeholder="请选择模板" allow-clear style="width: 260px"
                            @change="(v) => handleTemplateChange('nonSub', v)" />
                        <a-button type="link" class="p-0" @click="emit('manage-templates')">管理模板</a-button>
                    </div>

                    <a-form-item label="海外默认价（$）" name="regionalPricingNonSub.defaultPriceUsd"
                        :rules="defaultPriceUsdRules">
                        <a-input-number v-model:value="defaultPriceUsdNonSubYuan" :min="0" :precision="2"
                            :controls="false" placeholder="0.00" style="width: 220px"
                            @change="markCustom('nonSub')" />
                        <span class="regional-hint">投放区域含海外时必填</span>
                    </a-form-item>

                    <div class="regional-override-header">
                        <span class="font-600">国家/地区覆盖</span>
                        <a-button type="link" @click="addOverride('nonSub')">
                            <template #icon><PlusOutlined /></template>
                            添加国家
                        </a-button>
                    </div>
                    <a-table :data-source="form.regionalPricingNonSub.overrides" :columns="overrideColumns"
                        :pagination="false" row-key="__key" size="small">
                        <template #bodyCell="{ column, record }">
                            <template v-if="column.key === 'countryCode'">
                                <a-select v-model:value="record.countryCode"
                                    :options="countrySelectOptions('nonSub', record)" :filter-option="filterCountry"
                                    show-search placeholder="请选择国家/地区" style="width: 100%"
                                    @change="(v) => handleOverrideCountryChange('nonSub', record, v)" />
                            </template>
                            <template v-else-if="column.key === 'priceUsd'">
                                <a-input-number :value="fen2yuan(record.priceUsd)" :min="0" :precision="2"
                                    :controls="false" placeholder="0.00" style="width: 100%"
                                    @change="(v) => { record.priceUsd = yuan2fen(v); markCustom('nonSub') }" />
                            </template>
                            <template v-else-if="column.key === 'action'">
                                <a-button type="link" danger @click="removeOverride('nonSub', record)">
                                    <template #icon><DeleteOutlined /></template>
                                    删除
                                </a-button>
                            </template>
                        </template>
                        <template #emptyText>
                            <span class="text-secondary">未配置国家覆盖时，海外统一按上方默认价售卖</span>
                        </template>
                    </a-table>
                    <div class="regional-save-template">
                        <a-button type="link" @click="openSaveTemplate('nonSub')">
                            <template #icon><SettingOutlined /></template>另存为模板
                        </a-button>
                    </div>
                </div>
            </div>

            <!-- 定价区域：订阅制 -->
            <div v-if="form.isSubscription === 1 && form.isFree !== 1" class="section-block-gray">
                <div class="section-title">订阅制定价</div>

                <a-form-item name="subscriptionLanguageDesc.1"
                    :rules="[{ required: true, message: '请输入订阅文案', trigger: 'blur' }]">
                    <template #label>
                        <div class="inline-flex items-center justify-between">
                            <span class="mr-4">订阅文案</span>
                            <Multilingual :link="true" v-model="form.subscriptionLanguageDesc" show-word-limit
                                :maxlength="50" :ai-translate="null"
                                dialog-title="订阅文案—多语言翻译" />
                        </div>
                    </template>
                    <a-input v-model:value="form.subscriptionLanguageDesc['1']" placeholder="如：每月自动续费，可随时取消" />
                </a-form-item>

                <a-row :gutter="16">
                    <a-col :span="12">
                        <a-form-item label="划线价（¥）">
                            <a-input-number v-model:value="saleLinePriceCnyYuan" :min="0" :precision="2"
                                :controls="false" placeholder="0.00" style="width: 100%" />
                        </a-form-item>
                    </a-col>
                    <a-col :span="12">
                        <a-form-item label="划线价（$）">
                            <a-input-number v-model:value="saleLinePriceUsdYuan" :min="0" :precision="2"
                                :controls="false" placeholder="0.00" style="width: 100%" />
                        </a-form-item>
                    </a-col>
                </a-row>


                <a-row :gutter="16">
                    <a-col :span="12">
                        <a-form-item label="订阅售价（¥）" name="salePriceCny"
                            :rules="[{ required: true, message: '请输入订阅售价', trigger: 'blur' }]">
                            <a-input-number v-model:value="salePriceCnyYuan" :min="0" :precision="2"
                                :controls="false" placeholder="0.00" style="width: 100%" />
                        </a-form-item>
                    </a-col>
                </a-row>

                <!-- 区域定价（海外）——订阅 -->
                <div class="regional-pricing-block">
                    <div class="section-title">区域定价（海外）</div>
                    <a-alert v-if="!showOversea" type="info" :closable="false" show-icon class="mb-16"
                        message="当前套餐未投放海外，区域定价暂不生效；若后续投放海外将按此配置售卖。" />

                    <div class="regional-toolbar">
                        <span class="form-label">定价模板</span>
                        <!-- 单向绑定：同非订阅块，确认覆盖后才由 apply() 写回 templateId；
                             :key 用于取消覆盖后强制重挂载，回滚下拉显示 -->
                        <a-select :key="regionalSelectVersion.sub" :value="form.regionalPricingSub.templateId || undefined"
                            :options="templateOptions()" :filter-option="filterTemplate" show-search
                            placeholder="请选择模板" allow-clear style="width: 260px"
                            @change="(v) => handleTemplateChange('sub', v)" />
                        <a-button type="link" class="p-0" @click="emit('manage-templates')">管理模板</a-button>
                    </div>

                    <a-form-item label="海外默认价（$）" name="regionalPricingSub.defaultPriceUsd"
                        :rules="defaultPriceUsdRules">
                        <a-input-number v-model:value="defaultPriceUsdSubYuan" :min="0" :precision="2"
                            :controls="false" placeholder="0.00" style="width: 220px"
                            @change="markCustom('sub')" />
                        <span class="regional-hint">投放区域含海外时必填</span>
                    </a-form-item>

                    <div class="regional-override-header">
                        <span class="font-600">国家/地区覆盖</span>
                        <a-button type="link" @click="addOverride('sub')">
                            <template #icon><PlusOutlined /></template>
                            添加国家
                        </a-button>
                    </div>
                    <a-table :data-source="form.regionalPricingSub.overrides" :columns="overrideColumns"
                        :pagination="false" row-key="__key" size="small">
                        <template #bodyCell="{ column, record }">
                            <template v-if="column.key === 'countryCode'">
                                <a-select v-model:value="record.countryCode"
                                    :options="countrySelectOptions('sub', record)" :filter-option="filterCountry"
                                    show-search placeholder="请选择国家/地区" style="width: 100%"
                                    @change="(v) => handleOverrideCountryChange('sub', record, v)" />
                            </template>
                            <template v-else-if="column.key === 'priceUsd'">
                                <a-input-number :value="fen2yuan(record.priceUsd)" :min="0" :precision="2"
                                    :controls="false" placeholder="0.00" style="width: 100%"
                                    @change="(v) => { record.priceUsd = yuan2fen(v); markCustom('sub') }" />
                            </template>
                            <template v-else-if="column.key === 'action'">
                                <a-button type="link" danger @click="removeOverride('sub', record)">
                                    <template #icon><DeleteOutlined /></template>
                                    删除
                                </a-button>
                            </template>
                        </template>
                        <template #emptyText>
                            <span class="text-secondary">未配置国家覆盖时，海外统一按上方默认价售卖</span>
                        </template>
                    </a-table>
                    <div class="regional-save-template">
                        <a-button type="link" @click="openSaveTemplate('sub')">
                            <template #icon><SettingOutlined /></template>另存为模板
                        </a-button>
                    </div>
                </div>

                <!-- 允许试用 开关 -->
                <div class="inline-form-item">
                    <span class="form-label">允许试用</span>
                    <a-switch v-model:checked="form.freeTrial" :checked-value="1" :un-checked-value="2"
                        @change="handleTrialToggle" />
                </div>

                <!-- 展开：试用配置区域 -->
                <div v-if="form.freeTrial == 1" class="trial-config">
                    <!-- 试用类型 -->
                    <a-form-item label="试用类型">
                        <a-radio-group v-model:value="form.trialType"
                            :options="[{ label: '免费试用', value: 'free' }, { label: '付费试用', value: 'paid' }]" />
                    </a-form-item>

                    <!-- 试用售价（仅付费试用） -->
                    <a-row v-if="form.trialType === 'paid'" :gutter="12">
                        <a-col :span="12">
                            <a-form-item label="试用售价（¥）" name="trialPriceCny"
                                :rules="[{ required: true, validator: trialPriceValidator('trialPriceCny'), trigger: ['change', 'blur'] }]">
                                <a-input-number v-model:value="trialPriceCnyYuan" :min="0" :precision="2"
                                    :controls="false" placeholder="0.00" style="width: 100%" />
                            </a-form-item>
                        </a-col>
                        <a-col :span="12">
                            <a-form-item label="试用售价（$）" name="trialPriceUsd"
                                :rules="[{ required: true, validator: trialPriceValidator('trialPriceUsd'), trigger: ['change', 'blur'] }]">
                                <a-input-number v-model:value="trialPriceUsdYuan" :min="0" :precision="2"
                                    :controls="false" placeholder="0.00" style="width: 100%" />
                            </a-form-item>
                        </a-col>
                    </a-row>

                    <!-- 试用周期 / 试用期数 + 过滤条件 -->
                    <div class="trial-period-row">
                        <!-- 免费试用：试用周期（天） -->
                        <a-form-item v-if="form.trialType === 'free'" label="试用周期（天）" class="trial-day"
                            :rules="[{ required: true, message: '请输入试用周期', trigger: 'blur' }]"
                            name="trialDay">
                            <a-input-number v-model:value="form.trialDay" :min="1" :max="365" style="width: 100%" />
                        </a-form-item>
                        <!-- 付费试用：试用期数（固定为1，不可编辑） -->
                        <a-form-item v-else label="试用期数" class="trial-day">
                            <a-input-number v-model:value="form.trialCount" :min="1" :max="1" disabled style="width: 100%" />
                        </a-form-item>
                        <a-form-item label="过滤条件" class="trial-filter-item">
                            <a-select v-model:value="form.trialCondition" placeholder="不限制" style="width: 100%"
                                :options="[{ label: '从未试用过该服务类型', value: 1 }, { label: '从未试用过此套餐', value: 2 }, { label: '不限制', value: 0 }]" />
                        </a-form-item>
                    </div>
                </div>
            </div>
            <!-- 套餐介绍 -->
            <div class="section-title">套餐介绍</div>
            <div class="section-block-gray">
                <a-form-item label="国内落地页URL">
                    <a-input v-model:value="form.landingPageCN"
                        placeholder="请输入国内落地页URL，例如：https://www.example.com/cn/package/xxx" />
                </a-form-item>
                <a-form-item label="海外落地页URL">
                    <a-input v-model:value="form.landingPageEN"
                        placeholder="请输入海外落地页URL，例如：https://www.example.com/en/package/xxx" />
                </a-form-item>

                <!-- 内购KEY配置（免费套餐无需配置） -->
                <template v-if="!form.isFree">
                <div class="section-label mb-12">
                    <span class="font-600">内购KEY配置</span>
                    <span class="text-12 color-#909399 ml-8">选填，针对每个APP配置</span>
                </div>
                <!-- 空态：无定价类型勾选 -->
                <div v-if="activePricingTabs.length === 0" class="section-block-gray">
                    <span class="text-12 color-#909399">请先在『套餐定价』中勾选定价类型</span>
                </div>
                <!-- 正常态：定价类型切换 + APP 行 -->
                <template v-else>
                    <a-radio-group v-model:value="activeIapTab" option-type="button" class="iap-tabs mb-12"
                        :options="activePricingTabs.map(tab => ({ label: tab.label, value: tab.key }))" />
                    <div v-for="item in form.iapKeys[activeIapTab]" :key="item.appCode" class="iap-app-row mb-12">
                        <div class="iap-app-info">
                            <div class="font-600">{{ item.appName }}</div>
                        </div>
                        <div class="iap-key-inputs">
                            <a-input v-model:value="item.googleKey" placeholder="Google 内购 Key" />
                            <a-input v-model:value="item.appleKey" placeholder="Apple 内购 Key" />
                            <a-input v-model:value="item.wechatKey" placeholder="微信 内购 Key" />
                        </div>
                    </div>
                </template>
                </template>
            </div>

            <!-- 套餐标签 -->
            <div class="flex items-baseline mb-12">
                <span class="section-title mb-0">套餐标签</span>
                <a-button type="link" size="small" class="ml-8 p-0" @click.stop="tagDialogShow = true"><template #icon><SettingOutlined /></template>管理</a-button>
            </div>
            <a-form-item name="packageLabel">
                <a-select v-model:value="tags" mode="multiple" placeholder="请选择套餐标签" style="width: 100%"
                    :options="tagOptions.map(item => ({ label: item.name, value: item.id }))" />
            </a-form-item>
            <!-- 套餐描述标签 -->
            <div class="flex items-baseline mb-12">
                <span class="section-title mb-0">套餐描述标签</span>
                <a-button type="link" size="small" class="ml-8 p-0" @click.stop="descTagDialogShow = true"><template #icon><SettingOutlined /></template>管理</a-button>
            </div>
            <a-form-item name="descLabel">
                <a-select v-model:value="descTags" mode="multiple" placeholder="请选择套餐描述标签" style="width: 100%"
                    :options="descTagOptions.map(item => ({ label: item.name, value: item.id }))" />
            </a-form-item>

            <!-- 其他标签配置 -->
            <div class="section-title">其他标签配置</div>
            <div class="section-block-gray">
                <a-form-item label="投放区域" name="releaseArea">
                    <a-select v-model:value="form.releaseArea" mode="multiple" placeholder="请选择投放区域" style="width: 100%"
                        :options="[{ label: '国内', value: '1' }, { label: '海外', value: '2' }]" />
                </a-form-item>

                <a-form-item label="投放APP" name="releaseApp">
                    <ReleaseAppSelect :multiple="true" v-model="form.releaseApp" style="width: 100%" />
                </a-form-item>

                <a-form-item label="投放运营位" name="releaseOpsPosition">
                    <a-select v-model:value="form.releaseOpsPosition" mode="multiple" placeholder="请选择投放运营位" style="width: 100%"
                        :options="[{ label: '推荐位', value: '推荐位' }, { label: '商城位', value: '商城位' }]" />
                </a-form-item>

                <a-form-item name="categoryId">
                    <template #label>
                        <div class="inline-flex items-center">
                            <span v-if="appStore.isPlatform" class="required-mark">*</span>
                            <span>套餐分类</span>
                            <a-button type="link" size="small" class="ml-8 p-0"
                                @click.stop="labelCategoryDialogShow = true"><template #icon><SettingOutlined /></template>管理</a-button>
                        </div>
                    </template>
                    <a-select v-model:value="form.categoryId" placeholder="请选择套餐分类" style="width: 100%" allow-clear
                        :options="categoryOptions.map(item => ({ label: item.name, value: item.id }))" />
                </a-form-item>
            </div>

            <TagDialog v-model:show="tagDialogShow" @change="loadTags" />


            <TagDialog v-model:show="descTagDialogShow" :type="1" @change="loadDescTags" />
            <NameTemplateDialog v-model:show="nameTemplateDialogShow" @change="handleNameTemplateDialogChange" />
            <LabelCategoryDialog v-model:show="labelCategoryDialogShow" @change="loadCategoryOptions" />

            <a-modal v-model:open="saveAsTemplateShow" title="另存为名称模板"
                :confirm-loading="saveAsTemplateSubmitting" ok-text="保存" cancel-text="取消"
                :mask="{ closable: false }" @ok="submitSaveAsNameTemplate">
                <a-form ref="saveAsTemplateFormRef" :model="{ templateName: saveAsTemplateName }"
                    :rules="saveAsTemplateRules" layout="vertical">
                    <a-form-item label="模板名称" name="templateName">
                        <a-input v-model:value="saveAsTemplateName" placeholder="请输入模板名称"
                            :maxlength="30" show-count />
                    </a-form-item>
                </a-form>
                <div class="text-secondary">套餐名称：{{ form.languageName['1'] || '-' }}</div>
                <div class="text-secondary">多语言配置：{{ saveAsTemplateLangCount }} 个</div>
            </a-modal>

        </a-form>

        <!-- 另存为区域定价模板 -->
        <a-modal v-model:open="saveTemplateShow" :title="saveTemplateTitle" :confirm-loading="saveTemplateSubmitting"
            ok-text="确定" cancel-text="取消" :mask="{ closable: false }" @ok="submitSaveTemplate">
            <a-form ref="saveTemplateFormRef" :model="{ name: saveTemplateName }" :rules="saveTemplateRules"
                layout="vertical">
                <a-form-item label="模板名称" name="name">
                    <a-input v-model:value="saveTemplateName" placeholder="请输入模板名称" :maxlength="64" show-count />
                </a-form-item>
            </a-form>
            <div class="text-secondary">{{ saveTemplateTip }}</div>
        </a-modal>

        <template #footer>
            <a-space>
                <a-button @click="show = false"><template #icon><CloseOutlined /></template>取消</a-button>
                <a-button type="primary" :loading="submitting" @click="handleSubmit()"><template #icon><CheckOutlined /></template>保存</a-button>
            </a-space>
        </template>
    </a-drawer>
</template>

<style scoped>
.section-block-gray {
    background: #f5f7fa;
    border-radius: 8px;
    padding: 20px;
    margin-bottom: 20px;
}

.section-title {
    font-size: 15px;
    font-weight: 600;
    color: #303133;
    margin-bottom: 16px;
}

/* label + switch 同行布局 */
.inline-form-item {
    display: flex;
    justify-content: flex-start;
    align-items: center;
    gap: 12px;
    margin-bottom: 18px;
}

.inline-form-item .form-label {
    font-size: 14px;
    color: #606266;
}

/* 试用配置容器 */
.trial-config {
    margin-top: 12px;
    padding: 16px;
    background: #fafafa;
    border-radius: 8px;
    border: 1px solid #e4e7ed;
    margin-bottom: 16px;
}

/* 双列并排布局 */
.price-row {
    display: flex;
    gap: 12px;
}

.price-row > * {
    flex: 1;
}

/* 试用配置表单项 */
.trial-period-row {
    display: flex;
    gap: 16px;
    align-items: flex-start;
}

.trial-period-row .trial-day,
.trial-period-row .trial-filter-item {
    flex: 1;
    margin-bottom: 0;
}

.trial-day :deep(.ant-form-item-label),
.trial-filter-item :deep(.ant-form-item-label) {
    width: auto !important;
}

.non-subscribe-block {
    background: rgba(22, 119, 255, 0.04);
    border-radius: 8px;
    padding: 16px;
}

.iap-key-row {
    display: flex;
    align-items: center;
    gap: 16px;
    padding: 12px 16px;
    background: #fff;
    border: 1px solid #e4e7ed;
    border-radius: 6px;
}

.iap-app-info {
    flex-shrink: 0;
    min-width: 120px;
}

.iap-key-inputs {
    flex: 1;
    display: flex;
    gap: 12px;
}

.free-package-tag {
    color: #e6a23c;
    padding: 1px 6px;
    border-radius: 3px;
    font-size: 13px;
    line-height: 1;
}

/* 内购Key Tab 样式 */
.iap-tabs {
    margin-bottom: 12px;
}

/* 必填红色星号（自定义label手动标记） */
.required-mark {
    color: #f56c6c;
    margin-right: 4px;
    line-height: 1;
}

/* 区域定价（海外）区块 */
.regional-pricing-block {
    margin-top: 16px;
    margin-bottom: 16px;
    padding: 16px;
    background: #fff;
    border: 1px solid #e4e7ed;
    border-radius: 8px;
}

.regional-toolbar {
    display: flex;
    align-items: center;
    gap: 12px;
    margin-bottom: 16px;
}

.regional-toolbar .form-label {
    font-size: 14px;
    color: #606266;
}

.regional-hint {
    margin-left: 12px;
    font-size: 12px;
    color: #909399;
}

.regional-override-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 8px;
}

.regional-save-template {
    margin-top: 8px;
    text-align: right;
}

.text-secondary {
    color: #909399;
}
</style>
