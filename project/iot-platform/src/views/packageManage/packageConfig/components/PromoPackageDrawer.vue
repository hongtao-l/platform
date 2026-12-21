<script setup>
import { App } from 'antdv-next'
import { CloseOutlined, CheckOutlined, SettingOutlined } from '@antdv-next/icons'
import { addPromoPackage, updatePromoPackage, translatePromoPackageText } from '@/api/operation/promo.js'
import { getPackageDetail } from '@/api/packages/package.js'
import { getDurationList, getPackageTemplateList } from '@/api/packages/packageTemplate.js'
import MultiLangInline from './MultiLangInline.vue'
import ReleaseAppSelect from './releaseAppSelect.vue'
import TemplateDetailCards from './TemplateDetailCards.vue'
import TagDialog from './tagDialog.vue'
import PromoCategoryDialog from '@/views/operation/promo/components/PromoCategoryDialog.vue'
import ProductSelect from '@/components/select/productSelect.vue'
import { getPromoCategoryList, getPromoLabelList, getComboList } from '@/api/operation/promo.js'
import { getAppListByPermission } from '@/api/app/index.js'
import { getTranslateSetting, loadTranslateSetting } from '@/utils/packageTranslateSetting.js'
import { nextTick, watch } from 'vue'
import { useAppStore } from '@/stores/app.js'

const { message, modal } = App.useApp()

const show = defineModel('show', { default: false })
const props = defineProps({
    editData: { type: Object, default: null },
})
const emit = defineEmits(['success'])

// 套餐文案 AI 一键翻译（仅投放中心模式启用）：只翻译不落库，回填到多语言弹窗由人工确认后再保存
async function translateWithAI(text, maxLen) {
    const res = await translatePromoPackageText({ text, maxLen })
    if (res.code !== 0) throw new Error(res.msg || '翻译失败')
    return res.data?.content || {}
}

const formRef = ref()
const submitting = ref(false)
const templateList = ref([])
const tagOptions = ref([])
const descTagOptions = ref([])

const tagDialogShow = ref(false)
const descTagDialogShow = ref(false)
const labelCategoryDialogShow = ref(false)
const durationOptions = ref([])

// --- 其他标签配置 ---
const categoryOptions = ref([])
const comboOptions = ref([])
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
    comboIds: [],                                    // 所属套餐组合ID列表，空=未分组（一个套餐可属于多个组合）
    deviceNum: 1,                                    // 可绑定设备数
    deviceBuyCount: 0,                               // 限制设备购买次数：0不限制
    userBuyCount: 0,                                 // 限制用户购买次数：0不限制
    productLimitType: 0,                             // 产品购买限制类型：0不限制、1白名单、2黑名单
    productLimit: [],                                // 限制产品ID数组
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

// 复制模式：回填原套餐全部内容，但按「新增」提交（名称自动带「（副本）」，价格不锁定）
const isCopy = computed(() => !!props.editData?.packageId && !!props.editData?.copyMode)
const isEdit = computed(() => !!props.editData?.packageId && !props.editData?.copyMode)

// 复制来源名称与待填价格统计（原型：复制不继承价格，清空并提示「还有 N 处待填」）
const copySource = ref('')
const showCopyTip = ref(false)

// 翻译设置：名称 / 订阅文案的字数上限由「⚙ 翻译设置」控制
const translateCfg = ref(getTranslateSetting())
const PRICE_FIELDS = [
    'noSubscriptionLinePriceCny', 'noSubscriptionLinePriceUsd',
    'noSubscriptionPriceCny', 'noSubscriptionPriceUsd',
    'saleLinePriceCny', 'saleLinePriceUsd', 'salePriceCny', 'salePriceUsd',
    'trialPriceCny', 'trialPriceUsd',
]
const copyMissingPrice = computed(() => {
    if (!showCopyTip.value || form.isFree === 1) return 0
    const fields = []
    if (form.isNoSubscription === 1) fields.push(...PRICE_FIELDS.slice(0, 4))
    if (form.isSubscription === 1) {
        fields.push(...PRICE_FIELDS.slice(4, 8))
        if (form.freeTrial === 1 && form.trialType === 'paid') fields.push('trialPriceCny', 'trialPriceUsd')
    }
    return fields.filter((k) => form[k] === undefined || form[k] === null || form[k] === '').length
})

// ==================== 锁定规则（原型 legend ⑧ / 改造方案 5.5）====================
// 创建后可编辑；价格自创建起永久锁定（下架也不解锁）；已上架时生效配置锁定
const pkgStatus = ref(1)                              // 当前套餐状态：1=上架，0=下架
const isPriceLocked = computed(() => isEdit.value)
const isOnlineLocked = computed(() => isEdit.value && pkgStatus.value === 1)
const lockTip = computed(() => {
    if (!isEdit.value) return ''
    if (isOnlineLocked.value) {
        return '套餐已上架：价格不可修改，应用方向、生效时长、套餐模板、购买限制、试用、落地页、内购 Key、投放区域等生效配置已锁定；本次仅可修改套餐名称、套餐分类、订阅文案与标签。如需调整生效配置，请先下架。'
    }
    return '套餐已下架：生效配置可修改，但价格自创建起永久锁定，不可修改。'
})
const drawerTitle = computed(() => {
    if (isCopy.value) return '复制套餐（新建）'
    if (!isEdit.value) return '创建套餐'
    return pkgStatus.value === 1 ? '编辑套餐（已上架）' : '编辑套餐（已下架）'
})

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
// 套餐标签 / 套餐描述标签均读新体系 promo_label（bizType=1），
// 用 labelKind 隔离两套字典，避免混入老套餐配置在 label 表里的历史标签
async function loadTags() {
    try {
        const res = await getPromoLabelList(1, 2)
        if (res.code === 0) tagOptions.value = (res.data?.list || []).filter(v => v.status !== 0)
    } catch { /* ignore */ }
}

async function loadDescTags() {
    try {
        const res = await getPromoLabelList(1, 1)
        if (res.code === 0) descTagOptions.value = (res.data?.list || []).filter(v => v.status !== 0)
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
// 套餐分类读 promo_category(bizType=1)，与活动/地址/模版共用一张字典表；
// 停用（status=0）的分类不出现在新配置下拉里。
async function loadCategoryOptions() {
    try {
        const res = await getPromoCategoryList(1)
        if (res.code === 0) {
            categoryOptions.value = (res.data?.list || []).filter((item) => item.status === 1)
        }
    } catch { /* ignore */ }
}

// 所属套餐组合：可多选，不选即未分组（一个套餐可同时属于多个组合）
async function loadComboOptions() {
    try {
        const res = await getComboList({ page: 1, pageSize: 200 })
        if (res.code === 0) comboOptions.value = res.data?.list || []
    } catch { /* ignore */ }
}



function safeParseJson(str, fallback = {}) {
    if (!str) return fallback
    if (typeof str === 'object') return str
    try { return JSON.parse(str) } catch { return fallback }
}

function resetForm() {
    Object.assign(form, {
        languageName: { '1': '' },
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
        comboIds: [],
        deviceNum: 1,
        deviceBuyCount: 0,
        userBuyCount: 0,
        productLimitType: 0,
        productLimit: [],
    })
    form.selectedDurationKey = ''
    pkgStatus.value = 1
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
    copySource.value = ''
    showCopyTip.value = false
    // 先渲染缓存值，再拉后端最新翻译设置（失败静默保留缓存）
    translateCfg.value = getTranslateSetting()
    loadTranslateSetting().then((cfg) => {
        translateCfg.value = cfg
    })
    loadDescTags()
    loadTags()
    loadCategoryOptions()
    loadComboOptions()
    await loadDurationOptions()
    await nextTick()
    if (props.editData?.packageId) {
        try {
            const res = await getPackageDetail(props.editData.packageId)
            if (res.code !== 0 || !res.data) return
            const d = res.data
            await nextTick()
            Object.assign(form, {
                languageName: safeParseJson(d.languageName, { '1': d.name || '' }),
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
                // 列表行已带全量 comboIds；兜底用详情里的主组合
                comboIds: Array.isArray(props.editData?.comboIds) && props.editData.comboIds.length
                    ? props.editData.comboIds.map(Number)
                    : (d.comboId ? [Number(d.comboId)] : []),
                deviceNum: d.deviceNum ?? 1,
                deviceBuyCount: d.deviceBuyCount ?? 0,
                userBuyCount: d.userBuyCount ?? 0,
                productLimitType: d.productLimitType ?? 0,
                productLimit: d.productLimit ? (typeof d.productLimit === 'string' ? JSON.parse(d.productLimit) : d.productLimit) : [],
            })
            // 复制模式：内容全部回填，但按新增提交，价格与生效配置不锁定，状态回到新建默认
            if (isCopy.value) {
                const baseName = (form.languageName?.['1'] || d.name || '').trim()
                form.languageName['1'] = `${baseName}（副本）`
                // 复制不继承价格：清空全部价格项并给出待填提示
                PRICE_FIELDS.forEach((k) => { form[k] = undefined })
                copySource.value = baseName
                showCopyTip.value = true
                pkgStatus.value = 1
            } else {
                // 套餐状态决定价格 / 生效配置的锁定范围
                pkgStatus.value = Number(d.status ?? 1)
            }
            // 详情的 applicationDirection 可能与默认值不同，需重新加载时长列表
            await loadDurationOptions()
            await nextTick()
            // 根据 serviceDuration 和 serviceDurationUnit 拼接 key 回显下拉框
            if (d.serviceDuration && d.serviceDurationUnit) {
                form.selectedDurationKey = `${d.serviceDuration}-${d.serviceDurationUnit}`
            }
            // 直接加载模板，不经过 watcher，避免 templateId 被清空
            loadTemplates()
            // 详情回填后再加载 App 列表，合并已有 iapKeys
            await loadAllApps()
        } catch { /* ignore */ }
    } else {
        resetForm()
        await nextTick()
        formRef.value?.clearValidate()
        await loadAllApps()
    }
}

// 保存前预览（原型 legend ⑦：先预览，确认后才落库并上架）
const previewVisible = ref(false)
const previewData = computed(() => {
    const Y = v => (v === undefined || v === null || v === '') ? '-' : `¥${(Number(v) / 100).toFixed(2)}`
    const U = v => (v === undefined || v === null || v === '') ? '-' : `$${(Number(v) / 100).toFixed(2)}`
    const isSub = form.isSubscription === 1
    const isNoSub = form.isNoSubscription === 1
    const isFree = form.isFree === 1
    const durationText = form.selectedDurationKey
        ? (durationOptions.value.find(i => i.key === form.selectedDurationKey)?.label || form.selectedDurationKey)
        : '-'
    const templateNames = (templateIds.value || [])
        .map(id => templateList.value.find(t => Number(t.id) === Number(id))?.name)
        .filter(Boolean)
        .join('、') || '-'
    return {
        name: (form.languageName?.['1'] || '').trim() || '-',
        comboName: (form.comboIds || [])
            .map(id => comboOptions.value.find(c => Number(c.id) === Number(id))?.name)
            .filter(Boolean)
            .join('、') || '未分组',
        categoryName: categoryOptions.value.find(c => Number(c.id) === Number(form.categoryId))?.name || '-',
        langCount: Object.values(form.languageName || {}).filter(v => String(v ?? '').trim()).length,
        labelCount: (tags.value || []).length,
        descLabelCount: (descTags.value || []).length,
        direction: form.applicationDirection === 2 ? '用户套餐' : '设备套餐',
        durationText,
        templateNames,
        deviceNum: form.applicationDirection === 1 ? (form.deviceNum ?? '-') : '不适用',
        isSub,
        isFree,
        lineCN: isFree ? '-' : (isSub ? Y(form.saleLinePriceCny) : (isNoSub ? Y(form.noSubscriptionLinePriceCny) : '-')),
        lineUS: isFree ? '-' : (isSub ? U(form.saleLinePriceUsd) : (isNoSub ? U(form.noSubscriptionLinePriceUsd) : '-')),
        priceCN: isFree ? '免费' : (isSub ? Y(form.salePriceCny) : (isNoSub ? Y(form.noSubscriptionPriceCny) : '-')),
        priceUS: isFree ? '免费' : (isSub ? U(form.salePriceUsd) : (isNoSub ? U(form.noSubscriptionPriceUsd) : '-')),
        trialText: !isSub || form.freeTrial !== 1
            ? '不支持试用'
            : (form.trialType === 'paid'
                ? `付费试用 ${form.trialCount || 1} 期，试用售价 ${Y(form.trialPriceCny)}`
                : `免费试用 ${form.trialDay || 0} 天`),
        landingText: (form.landingPageCN || form.landingPageEN) ? '已配置' : '未配置',
        areaText: (form.releaseArea || []).map(v => v === '1' ? '国内' : '海外').join('、') || '-',
        appText: (form.releaseApp || []).length ? `${(form.releaseApp || []).length} 个 APP` : '-',
        opsText: (form.releaseOpsPosition || []).join('、') || '-',
    }
})

// 预览按钮文案与提示随场景变化：新建=确认上架，编辑=确认保存
const previewOkText = computed(() => (isEdit.value ? '确认保存' : '确认上架'))
const previewTip = computed(() => {
    if (!isEdit.value) {
        return '请核对以下信息。点击「确认上架」后套餐立即对用户可见，价格自创建起永久不可修改；套餐服务的生效配置在上架后锁定，如需调整须先下架。'
    }
    return pkgStatus.value === 1
        ? '本次仅更新套餐名称、套餐分类、订阅文案与标签。价格与套餐服务的生效配置保持上架时的值，不会因本次保存而变化。'
        : '本次将保存套餐服务的生效配置等调整；价格自创建起永久不可修改（下架也不解锁），本次不会变化。'
})

// 点击保存：先校验，再弹预览
async function handleSubmit() {
    try {
        await formRef.value?.validate()
    } catch (err) {
        // 校验失败必须给可见反馈：antdv 默认既不滚动到错误项也不弹提示，
        // 抽屉滚动到底部时表现为「点保存毫无反应、页面像卡死」
        const fields = Array.isArray(err?.errorFields) ? err.errorFields : []
        const firstErr = fields[0]
        const firstField = firstErr?.name
        if (firstField) {
            try {
                formRef.value?.scrollToField(firstField, { behavior: 'smooth', block: 'center' })
            } catch { /* 低版本无 scrollToField 时忽略 */ }
        }
        const reason = firstErr?.errors?.[0]
        const content = reason
            ? (fields.length > 1 ? `${reason}（还有 ${fields.length - 1} 处待完善）` : reason)
            : '还有必填项未填写或格式不正确，已定位到标红字段'
        // 默认 3 秒容易错过，延长到 5 秒
        message.warning({ content, duration: 5 })
        return
    }
    previewVisible.value = true
}

// 预览确认后真正提交
async function confirmSave() {
    previewVisible.value = false
    await doSave()
}

async function doSave() {
    submitting.value = true
    try {
        const raw = toRaw(form)
        const { selectedDurationKey: _, ...formData } = raw
        const payload = {
            ...formData,
            name: raw.languageName['1'] || '',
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
        // 区域定价（海外）已下线：不提交 regionalPricing*，后端沿用库里原值；
        // 海外售价回到原型中的「售价（$）」「订阅售价（$）」两个单值列，正常提交
        delete payload.regionalPricingNonSub
        delete payload.regionalPricingSub
        // 新建默认上架；编辑时保留原状态（上下架由列表操作控制，不能被编辑保存覆盖）
        payload.status = isEdit.value ? pkgStatus.value : 1
        if (isEdit.value) payload.packageId = props.editData.packageId
        // 所属组合随主请求一起提交（全量覆盖），不再额外调 bind 接口，
        // 否则空数组会被旧的 comboId=0 语义覆盖成“解绑全部”
        payload.comboIds = (form.comboIds || []).map(Number)
        const fn = isEdit.value ? updatePromoPackage : addPromoPackage
        const res = await fn(payload)
        if (res.code === 0) {
            message.success(isEdit.value ? '编辑成功' : '创建成功')
            show.value = false
            emit('success')
        } else if (res && res.code !== 40101) {
            // 业务失败提示由请求层拦截器统一弹出，这里只记录，保证 finally 解除按钮 loading
            console.warn('[PromoPackageDrawer] 保存失败', res)
        }
    } catch (err) {
        // 请求异常（超时/网络/序列化）也必须复位 loading 并给出提示，避免页面停在灰态
        console.error('[PromoPackageDrawer] 保存异常', err)
        message.error(err?.message || '保存失败，请稍后重试')
    } finally {
        submitting.value = false
    }
}

const appStore = useAppStore();</script>

<template>
    <a-drawer v-model:open="show" :title="drawerTitle" :size="760" placement="right"
        :mask="{ closable: false }" destroy-on-hidden>
        <a-form ref="formRef" :model="form" :rules="rules" layout="vertical" :disabled="submitting">

            <!-- 锁定提示：价格自创建起永久锁定；已上架时生效配置锁定（原型 legend ⑧） -->
            <a-alert v-if="lockTip" :title="lockTip" type="warning" show-icon :closable="false" class="mb-16" />

            <!-- 复制套餐：配置已预填，价格需重新填写（原型「复制套餐（新建）」） -->
            <a-alert v-if="showCopyTip && copyMissingPrice > 0" type="warning" show-icon :closable="false"
                class="mb-16"
                :title="`已复制「${copySource}」的配置，价格为安全起见需重新填写：还有 ${copyMissingPrice} 处待填，填完后即可保存上架`" />
            <a-alert v-else-if="showCopyTip" type="success" show-icon :closable="false" class="mb-16"
                :title="`已复制「${copySource}」的配置，价格已填全，可点「保存」进入预览上架`" />

            <!-- 套餐名称 -->
            <a-form-item name="languageName.1">
                <template #label>
                    <div class="inline-flex items-center gap-8 w-full">
                        <span class="mr-4">套餐名称</span>
                    </div>
                </template>
                <a-input v-model:value="form.languageName['1']" placeholder="请输入套餐名称"
                    :maxlength="translateCfg.name" show-count />
                <!-- 投放中心：多语言内嵌展开（原型改造点①），不再弹小窗 -->
                <MultiLangInline v-model="form.languageName" title="多语言名称" :maxlength="translateCfg.name"
                    :ai-translate="translateWithAI" />
            </a-form-item>

            <!-- 套餐标签 / 套餐描述标签：紧随名称（原型顺序 名称 → 标签 → 分类 → 服务） -->
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 0 16px;">
                <a-form-item name="packageLabel">
                    <template #label>
                        <div class="inline-flex items-center">
                            <span>套餐标签</span>
                            <a-button type="link" size="small" class="ml-8 p-0"
                                @click.stop="tagDialogShow = true"><template #icon><SettingOutlined /></template>管理</a-button>
                        </div>
                    </template>
                    <a-select v-model:value="tags" mode="multiple" placeholder="请选择套餐标签" style="width: 100%"
                        :options="tagOptions.map(item => ({ label: item.name, value: item.id }))" />
                </a-form-item>

                <a-form-item name="descLabel">
                    <template #label>
                        <div class="inline-flex items-center">
                            <span>套餐描述标签</span>
                            <a-button type="link" size="small" class="ml-8 p-0"
                                @click.stop="descTagDialogShow = true"><template #icon><SettingOutlined /></template>管理</a-button>
                        </div>
                    </template>
                    <a-select v-model:value="descTags" mode="multiple" placeholder="请选择套餐描述标签" style="width: 100%"
                        :options="descTagOptions.map(item => ({ label: item.name, value: item.id }))" />
                </a-form-item>
            </div>

            <!-- 套餐分类：必填单选 + 管理分类 -->
            <a-form-item name="categoryId">
                <template #label>
                    <div class="inline-flex items-center">
                        <span v-if="appStore.isPlatform" class="required-mark">*</span>
                        <span>套餐分类</span>
                        <a-button type="link" size="small" class="ml-8 p-0"
                            @click.stop="labelCategoryDialogShow = true"><template #icon><SettingOutlined /></template>管理分类</a-button>
                    </div>
                </template>
                <a-select v-model:value="form.categoryId" placeholder="请选择套餐分类" style="width: 100%"
                    :options="categoryOptions.map(item => ({ label: item.name, value: item.id }))" />
            </a-form-item>

            <!-- 所属套餐组合：选填、可多选，不选即未分组 -->
            <a-form-item name="comboIds">
                <template #label>
                    <div class="inline-flex items-center">
                        <span>所属套餐组合</span>
                        <span class="ml-8" style="color: #909399; font-size: 12px">
                            选填，可多选；服务内容相同、定价或服务形式不同的套餐归入同一组合
                        </span>
                    </div>
                </template>
                <a-select v-model:value="form.comboIds" mode="multiple" placeholder="不归属任何组合（未分组）"
                    allow-clear show-search option-filter-prop="label" style="width: 100%"
                    :options="comboOptions.map(item => ({ label: item.name, value: item.id }))" />
            </a-form-item>

            <!-- 选择套餐服务 -->
            <div class="section-block-gray" :class="{ 'lock-field': isOnlineLocked }">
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
                <a-input-number v-model:value="form.deviceNum" :min="0" :max="9999" :disabled="isOnlineLocked"
                    style="width: 100%" />
            </a-form-item>

            <!-- 购买限制设置 -->
            <div class="section-block-gray" :class="{ 'lock-field': isOnlineLocked }">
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
                <a-checkbox-group v-model:value="subTypeChecked" :disabled="isPriceLocked"
                    :options="[{ label: '非订阅', value: 'noSub' }, { label: '订阅制', value: 'sub' }]"
                    @change="handleSubTypeChange" />
                <a-checkbox v-model:checked="form.isFree" :checked-value="1" :un-checked-value="0"
                    :disabled="isPriceLocked" @change="handleFreeChange">
                    <span class="free-package-tag">免费套餐</span>
                </a-checkbox>
            </a-form-item>

            <a-alert v-if="form.isFree === 1" title="免费套餐用户无需付费，请仔细核对套餐内容和服务范围。" type="warning" :closable="false"
                show-icon class="mb-16" />

            <!-- 定价区域：非订阅 -->
            <div v-if="form.isNoSubscription === 1 && form.isFree !== 1" class="section-block-gray"
                :class="{ 'lock-field': isPriceLocked }">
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
                    <a-col :span="12">
                        <a-form-item label="售价（$）" name="noSubscriptionPriceUsd">
                            <a-input-number v-model:value="noSubscriptionPriceUsdYuan" :min="0"
                                :precision="2" :controls="false" placeholder="0.00" style="width: 100%" />
                        </a-form-item>
                    </a-col>
                </a-row>

            </div>

            <!-- 定价区域：订阅制 -->
            <div v-if="form.isSubscription === 1 && form.isFree !== 1" class="section-block-gray">
                <div class="section-title">订阅制定价</div>

                <a-form-item name="subscriptionLanguageDesc.1"
                    :rules="[{ required: true, message: '请输入订阅文案', trigger: 'blur' }]">
                    <template #label>
                        <div class="inline-flex items-center justify-between">
                            <span class="mr-4">订阅文案</span>
                        </div>
                    </template>
                    <a-input v-model:value="form.subscriptionLanguageDesc['1']" placeholder="如：每月自动续费，可随时取消" />
                    <MultiLangInline v-model="form.subscriptionLanguageDesc" title="多语言文案"
                        :maxlength="translateCfg.sub" :ai-translate="translateWithAI" />
                </a-form-item>

                <div :class="{ 'lock-field': isPriceLocked }">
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
                        <a-col :span="12">
                            <a-form-item label="订阅售价（$）" name="salePriceUsd">
                                <a-input-number v-model:value="salePriceUsdYuan" :min="0" :precision="2"
                                    :controls="false" placeholder="0.00" style="width: 100%" />
                            </a-form-item>
                        </a-col>
                    </a-row>
                </div>

                <!-- 允许试用 开关 -->
                <div class="inline-form-item" :class="{ 'lock-field': isOnlineLocked }">
                    <span class="form-label">允许试用</span>
                    <a-switch v-model:checked="form.freeTrial" :checked-value="1" :un-checked-value="2"
                        @change="handleTrialToggle" />
                </div>

                <!-- 展开：试用配置区域 -->
                <div v-if="form.freeTrial == 1" class="trial-config" :class="{ 'lock-field': isOnlineLocked }">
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
            <div class="section-block-gray" :class="{ 'lock-field': isOnlineLocked }">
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

            <!-- 其他标签配置 -->
            <div class="section-title">其他标签配置</div>
            <div class="section-block-gray" :class="{ 'lock-field': isOnlineLocked }">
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
            </div>

            <TagDialog v-model:show="tagDialogShow" promo-mode @change="loadTags" />


            <TagDialog v-model:show="descTagDialogShow" :type="1" promo-mode @change="loadDescTags" />
            <PromoCategoryDialog v-model:show="labelCategoryDialogShow" :default-biz-type="1" @change="loadCategoryOptions" />

            <!-- 保存前预览：确认后才落库并上架（原型 legend ⑦） -->
            <a-modal v-model:open="previewVisible" title="套餐信息预览" :width="620" :mask="{ closable: false }"
                :ok-text="previewOkText" cancel-text="返回修改" @ok="confirmSave">
                <a-alert type="warning" show-icon :closable="false" class="mb-16" :message="previewTip" />
                <div class="preview-grid">
                    <div class="preview-row full">
                        <span class="preview-label">套餐名称</span>
                        <span class="preview-value">{{ previewData.name }}</span>
                    </div>
                    <div class="preview-row">
                        <span class="preview-label">所属组合</span>
                        <span class="preview-value">{{ previewData.comboName }}</span>
                    </div>
                    <div class="preview-row">
                        <span class="preview-label">套餐分类</span>
                        <span class="preview-value">{{ previewData.categoryName }}</span>
                    </div>
                    <div class="preview-row">
                        <span class="preview-label">应用方向</span>
                        <span class="preview-value">{{ previewData.direction }}</span>
                    </div>
                    <div class="preview-row">
                        <span class="preview-label">生效时长</span>
                        <span class="preview-value">{{ previewData.durationText }}</span>
                    </div>
                    <div class="preview-row full">
                        <span class="preview-label">套餐模板</span>
                        <span class="preview-value">{{ previewData.templateNames }}</span>
                    </div>
                    <div class="preview-row">
                        <span class="preview-label">可绑定设备数</span>
                        <span class="preview-value">{{ previewData.deviceNum }}</span>
                    </div>
                    <div class="preview-row">
                        <span class="preview-label">多语言名称</span>
                        <span class="preview-value">已配置 {{ previewData.langCount }} / 16</span>
                    </div>
                    <div class="preview-row">
                        <span class="preview-label">套餐标签</span>
                        <span class="preview-value">{{ previewData.labelCount }} 个</span>
                    </div>
                    <div class="preview-row">
                        <span class="preview-label">描述标签</span>
                        <span class="preview-value">{{ previewData.descLabelCount }} 个</span>
                    </div>
                    <div class="preview-row">
                        <span class="preview-label">定价类型</span>
                        <span class="preview-value">
                            {{ previewData.isFree ? '免费套餐' : (previewData.isSub ? '订阅制' : '非订阅') }}
                        </span>
                    </div>
                    <div class="preview-row">
                        <span class="preview-label">试用方案</span>
                        <span class="preview-value">{{ previewData.trialText }}</span>
                    </div>
                    <div class="preview-row">
                        <span class="preview-label">划线价（国内）</span>
                        <span class="preview-value">{{ previewData.lineCN }}</span>
                    </div>
                    <div class="preview-row">
                        <span class="preview-label">划线价（海外）</span>
                        <span class="preview-value">{{ previewData.lineUS }}</span>
                    </div>
                    <div class="preview-row">
                        <span class="preview-label">售价（国内）</span>
                        <span class="preview-value">{{ previewData.priceCN }}</span>
                    </div>
                    <div class="preview-row">
                        <span class="preview-label">售价（海外）</span>
                        <span class="preview-value">{{ previewData.priceUS }}</span>
                    </div>
                    <div class="preview-row">
                        <span class="preview-label">落地页</span>
                        <span class="preview-value">{{ previewData.landingText }}</span>
                    </div>
                    <div class="preview-row">
                        <span class="preview-label">投放区域</span>
                        <span class="preview-value">{{ previewData.areaText }}</span>
                    </div>
                    <div class="preview-row">
                        <span class="preview-label">投放APP</span>
                        <span class="preview-value">{{ previewData.appText }}</span>
                    </div>
                    <div class="preview-row">
                        <span class="preview-label">投放运营位</span>
                        <span class="preview-value">{{ previewData.opsText }}</span>
                    </div>
                    <div class="preview-row full">
                        <span class="preview-label">购买限制</span>
                        <span class="preview-value">
                            <template v-if="form.productLimitType === 1">白名单 {{ (form.productLimit || []).length }} 个产品</template>
                            <template v-else-if="form.productLimitType === 2">黑名单 {{ (form.productLimit || []).length }} 个产品</template>
                            <template v-else>不限制</template>
                        </span>
                    </div>
                </div>
            </a-modal>

        </a-form>

        <template #footer>
            <a-space>
                <a-button @click="show = false"><template #icon><CloseOutlined /></template>取消</a-button>
                <a-button type="primary" :loading="submitting" @click="handleSubmit()"><template #icon><CheckOutlined /></template>保存</a-button>
            </a-space>
        </template>
    </a-drawer>
</template>

<style scoped>
/* 锁定区域：仅可查看不可交互（价格永久锁 / 已上架生效配置锁） */
.lock-field {
    pointer-events: none;
    opacity: 0.8;
}

.lock-field :deep(.ant-input),
.lock-field :deep(.ant-input-number),
.lock-field :deep(.ant-select-selector),
.lock-field :deep(.ant-input-affix-wrapper) {
    background-color: #f5f7fa !important;
}

/* 保存前预览 */
.preview-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 10px 20px;
    max-height: 54vh;
    overflow-y: auto;
}

.preview-row {
    display: flex;
    gap: 8px;
    font-size: 13px;
    line-height: 20px;
}

.preview-row.full {
    grid-column: 1 / -1;
}

.preview-label {
    flex: 0 0 92px;
    color: #909399;
}

.preview-value {
    color: #303133;
    word-break: break-all;
}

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
.text-secondary {
    color: #909399;
}
</style>
