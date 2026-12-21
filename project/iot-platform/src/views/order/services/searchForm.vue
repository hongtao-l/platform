<script setup>
import CompanySelect from '@/components/searchSelect/companySelect.vue'
import AppPlatformCascader from '@/components/select/appPlatformCascader.vue'
import PackageSelect from '@/components/searchSelect/packageSelect.vue'
import { SearchOutlined, ReloadOutlined, ArrowUpOutlined, ArrowDownOutlined } from '@antdv-next/icons'
import { channelKV } from '@/views/applicationService/merchant/enmu.js'
import { useAppStore } from '@/stores/app.js'
import { getVasOrderPackageOptions, getShareOrderPackageOptions } from '@/api/order/services.js'
import {
    ORDER_TAB_VAS,
    ORDER_TAB_SHARE_PLATFORM,
    toAppIds,
    packageInRow3 as isPackageInRow3,
    expandedRowCols,
} from './tabMeta.js'

const appStore = useAppStore()

const props = defineProps({
    /**
     * 所属 tab：'vas' App订单（原「增值服务订单」） | 'share' 分成订单。
     * 仅影响「套餐」下拉的数据源（两 tab 可见订单范围不同，套餐集合必须跟着分开口径，
     * 否则会出现下拉里能选、列表却查不到的空结果）。
     */
    mode: {
        type: String,
        default: ORDER_TAB_VAS,
    },
})

const formModel = defineModel({ required: true })
const emit = defineEmits(['search', 'reset'])

const expanded = ref(false)
const formRef = ref()

const isVasMode = computed(() => props.mode === ORDER_TAB_VAS)
// 平台「企业分成订单」：多出分成上级/下级两个企业选择，且支付时间只保留 UTC 口径
const isPlatformShareMode = computed(() => props.mode === ORDER_TAB_SHARE_PLATFORM)

// 布局规则在 tabMeta.js 中（纯函数，可单测）
// 分成订单：套餐在常显区；App订单：套餐在展开区。
const packageInRow3 = computed(() => isPackageInRow3(props.mode))
const expandedCols = computed(() => expandedRowCols(props.mode))


// 独立状态（不参与 a-form resetFields）
// 「选择下单应用」为**多选**（用户口径 2026-09-23，两个 tab 一致）：
// 恒为 string[]，空数组表示未筛选；组件写回数组，写回标量时由 toAppIds 收口。
const appIds = ref([])
const packageId = ref('')
const appCompanyId = ref('')
const deviceCompanyId = ref('')
// 分成上级 / 分成下级（仅平台「企业分成订单」使用；企业端不渲染、不传参）
// 2026-11-12 用户口径：平台默认分成上级固定为「汇云」，前端写死 companyId。
const DEFAULT_PLATFORM_SHARE_FROM_COMPANY_ID = 'DrS1623205604012'
const fromCompanyId = ref(props.mode === ORDER_TAB_SHARE_PLATFORM ? DEFAULT_PLATFORM_SHARE_FROM_COMPANY_ID : '')
const toCompanyId = ref('')

// License/DID 切换查询（默认 License）
const searchKeyType = ref('license') // 'license' | 'did'
const licenseDid = ref('')

const onSearchKeyTypeChange = () => {
    licenseDid.value = ''
}

// 套餐选项（从可见订单中获取，非全部套餐；点展开后才加载）
// 两 tab 的可见范围不同，故按 mode 选择套餐下拉接口
const packageOptions = ref([])
const packagesLoaded = ref(false)
const loadPackageOptions = async () => {
    try {
        const fetchOptions = props.mode === ORDER_TAB_VAS ? getVasOrderPackageOptions : getShareOrderPackageOptions
        const res = await fetchOptions({
            // 下单应用多选：数组交给请求层展开为重复 key（appIds=A&appIds=B），与后端 []string 绑定一致
            appIds: toAppIds(appIds.value),
            appCompanyId: appCompanyId.value || '',
            // 分成订单 tab 无设备企业搜索项，恒传空（该 tab 的口径维度只是「分入本企业」）
            deviceCompanyId: isVasMode.value ? (deviceCompanyId.value || '') : '',
            // 平台「企业分成订单」：套餐下拉随分成上级/下级收窄
            fromCompanyId: isPlatformShareMode.value ? (fromCompanyId.value || '') : '',
            toCompanyId: isPlatformShareMode.value ? (toCompanyId.value || '') : '',
        })
        if (res.code === 0) {
            const list = res.data?.list || []
            packageOptions.value = list.map(item => ({
                packageId: item.packageId,
                name: item.packageName,
            }))
        }
    } catch { /* ignore */ }
}

// 监听展开：首次展开时加载套餐选项
watch(expanded, (val) => {
    if (val && !packagesLoaded.value) {
        packagesLoaded.value = true
        loadPackageOptions()
    }
})

/**
 * 套餐下拉是否可以直接挂载。
 *
 * ⚠️ 必须等 `packageOptions` 有值再挂载 `PackageSelect`，否则会踩到它的回退分支：
 * 该组件在 `packages` 为空数组时**视为未提供**（`if (!props.packages)`，空数组是 truthy
 * 故会走 `loadPackages()`），而 `loadPackages` 调的是平台全量 `getAllPackages()`，
 * 结果会被随后的 `filterByDirection()` 用空 `sourceList` 清空 —— 下拉**永久为空**，
 * 表现为「能点但什么都没有」，且不会自愈。分成 tab 的套餐来自可见订单，必须走本页预加载。
 */
const packageReady = computed(() => packageOptions.value.length > 0)

// 套餐在第 3 行（分成订单 tab）= 常显，不等用户展开就要加载
if (packageInRow3.value && !packagesLoaded.value) {
    packagesLoaded.value = true
    loadPackageOptions()
}

// 时区模式
const timezoneMode = ref('utc')

const onTimezoneChange = () => {
    form.payTime = []
    form.lastRefundTime = []
}

// 内部表单状态（payTime 存 dayjs 对象，提交时转秒时间戳）
const form = reactive({
    orderId: '',
    status: undefined,
    paymentChannel: undefined,
    currency: '',
    amount: '',
    outTradeNo: '',
    payTime: [],
    syncTime: [],
    lastRefundTime: [],
    isTrial: undefined,
    orderSource: undefined,
    orderSourceSubType: undefined,
    orderSourceActivity: undefined,
    applicationDirection: undefined,
    orderType: undefined,
    paymentMethod: undefined,
    userId: '',
    isSubscription: undefined,
    // 优惠券码：精确匹配（后端按券码归一化后比对，大小写不敏感）
    couponCode: '',
})

const channelOptions = computed(() =>
    Object.entries(channelKV).map(([value, label]) => ({ value, label }))
)

const statusOptions = [
    { value: 1, label: '已支付' },
    { value: 2, label: '已全额退款' },
    { value: 3, label: '已部分退款' },
    { value: 4, label: '已作废' },
]

const currencyOptions = [
    { value: 'CNY', label: '人民币' },
    { value: 'USD', label: '美元' },
]

// 是否订阅：1订阅、2非订阅（后端非1按 is_subscribe != 1 处理）
const isSubscriptionOptions = [
    { value: 1, label: '订阅' },
    { value: 2, label: '非订阅' },
]

// 是否试用：1是、2否（对应 order.is_trial；清空=不筛选）
const isTrialOptions = [
    { value: 1, label: '是' },
    { value: 2, label: '否' },
]

// 收款方式：1企业自收款、2平台代收款
const paymentMethodOptions = [
    { value: 1, label: '企业自收款' },
    { value: 2, label: '平台代收款' },
]

// 订单来源级联：赠送(企业赠送 / 平台赠送) / 购买(常规购买 / 活动专享(单次解锁事件记录))
// 父级可选（change-on-select），选中父级即代表其全部子类，故不再设「全部」节点
const orderSourceOptions = [
    {
        value: 'gift', label: '赠送', children: [
            { value: 'gift_enterprise', label: '企业赠送' },
            { value: 'gift_platform', label: '平台赠送' },
        ]
    },
    {
        value: 'purchase', label: '购买', children: [
            { value: 'purchase_normal', label: '常规购买' },
            {
                value: 'purchase_activity', label: '活动专享', children: [
                    { value: 'activity_single_unlock', label: '单次解锁事件记录' },
                ]
            },
        ]
    },
]

// 应用方向级联：用户 / 设备(单设备/多设备)
const applicationDirectionOptions = [
    { value: 'user', label: '用户' },
    {
        value: 'device', label: '设备', children: [
            { value: 'device_single', label: '单设备' },
            { value: 'device_multi', label: '多设备' },
        ]
    },
]

// 级联选中路径（独立状态，不直接进 formModel）
const orderSourcePath = ref([])
const applicationDirectionPath = ref([])

// 订单来源路径 → 请求参数（父级可选，选中父级即其全部子类）
const mapOrderSource = (path) => {
    const v = path?.[path.length - 1]
    switch (v) {
        case 'gift': return { orderSource: 2 }
        case 'gift_enterprise': return { orderSource: 2, orderSourceSubType: 1 }
        case 'gift_platform': return { orderSource: 2, orderSourceSubType: 2 }
        case 'purchase': return { orderSource: 1 }
        case 'purchase_normal': return { orderSource: 1, orderSourceSubType: 1 }
        case 'purchase_activity': return { orderSource: 1, orderSourceSubType: 2 }
        case 'activity_single_unlock': return { orderSource: 1, orderSourceSubType: 2, orderSourceActivity: 1 }
        default: return {}
    }
}

// 应用方向路径 → 请求参数
// 设备-单设备/多设备：直接传 orderType（1单设备、2多设备）
const mapApplicationDirection = (path) => {
    const v = path?.[path.length - 1]
    switch (v) {
        case 'user': return { applicationDirection: 2 }
        case 'device': return { applicationDirection: 1 }
        case 'device_single': return { applicationDirection: 1, orderType: 1 }
        case 'device_multi': return { applicationDirection: 1, orderType: 2 }
        default: return {}
    }
}

const searchKeyOptions = [
    { value: 'license', label: 'License' },
    { value: 'did', label: 'DID' },
]

const timezoneOptions = [
    { value: 'utc8', label: 'UTC+8支付时间' },
    { value: 'utc', label: 'UTC支付时间' },
]

const syncToModel = () => {
    const raw = toRaw(form)
    const orderSource = mapOrderSource(orderSourcePath.value)
    const applicationDirection = mapApplicationDirection(applicationDirectionPath.value)
    Object.assign(formModel.value, raw, {
        // 下单应用多选：统一归一化为 string[]（空数组 = 未筛选，请求层整参数丢弃）
        appIds: toAppIds(appIds.value),
        packageId: packageId.value,
        appCompanyId: appCompanyId.value,
        // 分成上级/下级仅平台「企业分成订单」使用；其余 tab 恒置空（企业端由后端再兜底强制清空）
        fromCompanyId: isPlatformShareMode.value ? fromCompanyId.value : '',
        toCompanyId: isPlatformShareMode.value ? toCompanyId.value : '',
        // 分成订单 tab 没有该搜索项：强制置空，避免残留值把请求悄悄收窄
        // （后端按 visibility + deviceCompanyId 同时过滤，会给出「筛选后没数据」的静默错误结果）
        deviceCompanyId: isVasMode.value ? deviceCompanyId.value : '',
        timezoneMode: timezoneMode.value,
        amount: raw.amount !== '' ? Math.round(parseFloat(raw.amount) * 100) : '',
        payTime: raw.payTime?.length ? raw.payTime.map(d => d.unix()) : [],
        syncTime: raw.syncTime?.length ? raw.syncTime.map(d => d.unix()) : [],
        lastRefundTime: raw.lastRefundTime?.length ? raw.lastRefundTime.map(d => d.unix()) : [],
        // 按查询类型组装 license/did（另一字段置空，覆盖残留值）
        license: searchKeyType.value === 'license' ? licenseDid.value : '',
        did: searchKeyType.value === 'did' ? licenseDid.value : '',
        // 订单来源级联 → 扁平参数
        orderSource: orderSource.orderSource,
        orderSourceSubType: orderSource.orderSourceSubType,
        orderSourceActivity: orderSource.orderSourceActivity,
        // 应用方向级联 → 扁平参数
        applicationDirection: applicationDirection.applicationDirection,
        orderType: applicationDirection.orderType,
    })
}

const handleSearch = () => {
    syncToModel()
    emit('search')
}

const handleReset = () => {
    formRef.value?.resetFields()
    timezoneMode.value = 'utc'
    // 多选必须重置为**新数组**（同一引用在组件 watch 里无法触发回填清空）
    appIds.value = []
    packageId.value = ''
    appCompanyId.value = ''
    deviceCompanyId.value = ''
    // 平台「企业分成订单」重置后仍保留默认分成上级（汇云）
    fromCompanyId.value = isPlatformShareMode.value ? DEFAULT_PLATFORM_SHARE_FROM_COMPANY_ID : ''
    toCompanyId.value = ''
    licenseDid.value = ''
    searchKeyType.value = 'license'
    orderSourcePath.value = []
    applicationDirectionPath.value = []
    form.isSubscription = undefined
    form.isTrial = undefined
    form.syncTime = []
    syncToModel()
    emit('reset')
}

// 初始化即同步一次：平台「企业分成订单」默认分成上级（汇云）需要随首屏列表请求发出，
// 否则 onMounted 的首查会不带 fromCompanyId（表现为「看起来默认选了，实际没过滤」）。
syncToModel()
</script>

<template>
    <a-form ref="formRef" :model="form">
        <!-- 平台「企业分成订单」：分成上级 / 分成下级（企业端不渲染） -->
        <a-row v-if="isPlatformShareMode" :gutter="12">
            <a-col :span="6">
                <a-form-item>
                    <CompanySelect v-model="fromCompanyId" type1-label="分成上级" type2-label="企业ID"
                        placeholder="可输入分成上级企业名称或ID" class="w-full" />
                </a-form-item>
            </a-col>
            <a-col :span="6">
                <a-form-item>
                    <CompanySelect v-model="toCompanyId" type1-label="分成下级" type2-label="企业ID"
                        placeholder="可输入分成下级企业名称或ID" class="w-full" />
                </a-form-item>
            </a-col>
        </a-row>

        <!-- 第1行 -->
        <a-row :gutter="12">
            <a-col :span="6">
                <a-form-item name="orderId">
                    <a-input v-model:value="form.orderId" placeholder="请输入订单编号" allow-clear class="w-full" />
                </a-form-item>
            </a-col>
            <a-col :span="6">
                <a-form-item name="status">
                    <a-select v-model:value="form.status" placeholder="订单状态" allow-clear class="w-full"
                        :options="statusOptions" />
                </a-form-item>
            </a-col>
            <a-col :span="6">
                <a-form-item>
                    <a-space-compact>
                        <a-select v-model:value="searchKeyType" style="width: 150px" @change="onSearchKeyTypeChange"
                            :options="searchKeyOptions" />
                        <a-input v-model:value="licenseDid"
                            :placeholder="searchKeyType === 'did' ? '请输入设备DID' : '请输入License'" allow-clear
                            class="w-full" />
                    </a-space-compact>
                </a-form-item>
            </a-col>
            <a-col :span="6">
                <a-form-item name="paymentChannel">
                    <a-select v-model:value="form.paymentChannel" placeholder="支付通道" allow-clear class="w-full"
                        :options="channelOptions" />
                </a-form-item>
            </a-col>
        </a-row>

        <!-- 第2行：支付币种 / 金额 / 同步时间 / 支付时间（一行四个） -->
        <a-row :gutter="12">
            <a-col :span="4">
                <a-form-item name="currency">
                    <a-select v-model:value="form.currency" placeholder="支付币种" allow-clear class="w-full"
                        :options="currencyOptions" />
                </a-form-item>
            </a-col>
            <a-col :span="4">
                <a-form-item name="amount">
                    <a-input v-model:value="form.amount" placeholder="请输入支付金额" allow-clear class="w-full" />
                </a-form-item>
            </a-col>
            <a-col :span="8">
                <a-form-item name="syncTime">
                    <!-- 同步时间：查询 order.created_at，口径固定 UTC（无 UTC+8 切换） -->
                    <a-range-picker v-model:value="form.syncTime" format="YYYY-MM-DD" class="w-full"
                        :placeholder="['UTC订单同步时间', 'UTC订单同步时间']" />
                </a-form-item>
            </a-col>
            <a-col :span="8">
                <a-form-item name="payTime">
                    <!-- 平台「企业分成订单」：支付时间仅 UTC 口径，不提供 UTC+8 切换 -->
                    <a-range-picker v-if="isPlatformShareMode" v-model:value="form.payTime" format="YYYY-MM-DD"
                        class="w-full" :placeholder="['支付时间开始(UTC)', '支付时间结束(UTC)']" />
                    <a-space-compact v-else class="w-full">
                        <a-select v-model:value="timezoneMode" @change="onTimezoneChange" style="width: 130px"
                            :options="timezoneOptions" />
                        <a-range-picker v-model:value="form.payTime" format="YYYY-MM-DD" style="width: 340px" />
                    </a-space-compact>
                </a-form-item>
            </a-col>
        </a-row>

        <!-- 第3行：支付单号 / 订单来源 / 下单应用 / App企业(平台) 或 套餐|设备企业(非平台) -->
        <a-row :gutter="12">
            <a-col :span="6">
                <a-form-item name="outTradeNo">
                    <a-input v-model:value="form.outTradeNo" placeholder="请输入支付单号" allow-clear class="w-full" />
                </a-form-item>
            </a-col>
            <a-col :span="6">
                <a-form-item name="orderSource">
                    <a-cascader v-model:value="orderSourcePath" placeholder="订单来源" allow-clear change-on-select
                        expand-trigger="hover" class="w-full" :options="orderSourceOptions" />
                </a-form-item>
            </a-col>
            <a-col :span="6">
                <a-form-item>
                    <!-- 「选择下单应用」多选（两 tab 一致）：max-tag-count="responsive" 把已选标签折叠为 首个+“+N”，
                         否则在窄栅格里标签会换行堆叠、把搜索区撑成多行。
                         ⚠️ 必须写 `:multiple="true"`（显式布尔），不要退回裸属性 `multiple`。 -->
                    <AppPlatformCascader v-model:identifier="appIds" :multiple="true" max-tag-count="responsive"
                        placeholder="选择下单应用" source="orderSearch" class="w-full" />
                </a-form-item>
            </a-col>
            <a-col :span="6" v-if="appStore.isPlatform">
                <a-form-item>
                    <CompanySelect v-model="appCompanyId" type1-label="App企业" type2-label="企业ID"
                        placeholder="可输入App企业名称或ID" class="w-full" />
                </a-form-item>
            </a-col>
            <!-- 非平台：末列由「套餐(分成) / 设备企业(App订单)」补位 -->
            <a-col :span="6" v-else>
                <a-form-item>
                    <CompanySelect v-if="isVasMode" v-model="deviceCompanyId" type1-label="设备企业" type2-label="企业ID"
                        placeholder="可输入设备企业名称或ID" class="w-full" />
                    <template v-else>
                        <PackageSelect v-if="packageReady" v-model="packageId" :packages="packageOptions" />
                        <a-input v-else disabled placeholder="套餐选项加载中…" class="w-full" />
                    </template>
                </a-form-item>
            </a-col>
        </a-row>

        <!-- 第4行：平台末列（套餐/设备企业）/ 最后退款时间 / 是否试用 / 收款方式 -->
        <a-row :gutter="12">
            <a-col :span="6" v-if="appStore.isPlatform">
                <a-form-item>
                    <CompanySelect v-if="isVasMode" v-model="deviceCompanyId" type1-label="设备企业" type2-label="企业ID"
                        placeholder="可输入设备企业名称或ID" class="w-full" />
                    <template v-else>
                        <PackageSelect v-if="packageReady" v-model="packageId" :packages="packageOptions" />
                        <a-input v-else disabled placeholder="套餐选项加载中…" class="w-full" />
                    </template>
                </a-form-item>
            </a-col>
            <a-col :span="6">
                <a-form-item name="lastRefundTime">
                    <a-range-picker v-model:value="form.lastRefundTime" format="YYYY-MM-DD"
                        :placeholder="['最后退款开始日期', '最后退款结束日期']" class="w-full" />
                </a-form-item>
            </a-col>
            <a-col :span="6">
                <!-- 是否试用：按 order.is_trial 精确筛选（1是/2否），紧跟在「最后退款时间」右侧 -->
                <a-form-item name="isTrial">
                    <a-select v-model:value="form.isTrial" placeholder="是否试用" allow-clear class="w-full"
                        :options="isTrialOptions" />
                </a-form-item>
            </a-col>
            <a-col :span="6">
                <a-form-item name="paymentMethod">
                    <a-select v-model:value="form.paymentMethod" placeholder="收款方式" allow-clear class="w-full"
                        :options="paymentMethodOptions" />
                </a-form-item>
            </a-col>
        </a-row>

        <!-- 可收起的行 -->
        <template v-if="expanded">
            <!-- 平台「企业分成订单」展开首行：设备企业 + 应用方向 / 用户ID / 是否订阅 -->
            <a-row v-if="isPlatformShareMode" :gutter="12">
                <a-col :span="6">
                    <a-form-item>
                        <CompanySelect v-model="deviceCompanyId" type1-label="设备企业" type2-label="企业ID"
                            placeholder="可输入设备企业名称或ID" class="w-full" />
                    </a-form-item>
                </a-col>
                <a-col :span="6">
                    <a-form-item name="applicationDirection">
                        <a-cascader v-model:value="applicationDirectionPath" placeholder="应用方向" allow-clear
                            change-on-select expand-trigger="hover" class="w-full"
                            :options="applicationDirectionOptions" />
                    </a-form-item>
                </a-col>
                <a-col :span="6">
                    <a-form-item name="userId">
                        <a-input v-model:value="form.userId" placeholder="请输入用户ID" allow-clear class="w-full" />
                    </a-form-item>
                </a-col>
                <a-col :span="6">
                    <a-form-item name="isSubscription">
                        <a-select v-model:value="form.isSubscription" placeholder="是否订阅" allow-clear class="w-full"
                            :options="isSubscriptionOptions" />
                    </a-form-item>
                </a-col>
            </a-row>

            <!-- 其他 tab 的展开区 -->
            <a-row v-else :gutter="12">
                <!-- 分成订单 tab 的套餐已在常显的第 3 行，此处不再重复渲染 -->
                <a-col :span="6" v-if="!packageInRow3">
                    <a-form-item>
                        <PackageSelect v-if="packageReady" v-model="packageId" :packages="packageOptions" />
                        <a-input v-else disabled placeholder="套餐选项加载中…" class="w-full" />
                    </a-form-item>
                </a-col>
                <a-col :span="expandedCols[0]">
                    <a-form-item name="applicationDirection">
                        <a-cascader v-model:value="applicationDirectionPath" placeholder="应用方向" allow-clear
                            change-on-select expand-trigger="hover" class="w-full"
                            :options="applicationDirectionOptions" />
                    </a-form-item>
                </a-col>
                <a-col :span="expandedCols[1]">
                    <a-form-item name="userId">
                        <a-input v-model:value="form.userId" placeholder="请输入用户ID" allow-clear class="w-full" />
                    </a-form-item>
                </a-col>
                <a-col :span="expandedCols[2]">
                    <a-form-item name="isSubscription">
                        <a-select v-model:value="form.isSubscription" placeholder="是否订阅" allow-clear class="w-full"
                            :options="isSubscriptionOptions" />
                    </a-form-item>
                </a-col>
                <a-col :span="6" class="flex justify-end items-center">
                    <a-button type="primary" @click="handleSearch">
                        <template #icon>
                            <SearchOutlined />
                        </template>查询
                    </a-button>
                    <a-button @click="handleReset">
                        <template #icon>
                            <ReloadOutlined />
                        </template>重置
                    </a-button>
                    <a-button type="link" @click="expanded = false">
                        <template #icon>
                            <ArrowUpOutlined />
                        </template>收起
                    </a-button>
                </a-col>
            </a-row>
            <!-- 展开区第 2 行：优惠券码（订单侧用券记录的唯一检索入口；单独占一行，
                 以免打乱上方各列 span 合计 = 24 的布局） -->
            <a-row :gutter="12">
                <a-col :span="6">
                    <a-form-item name="couponCode">
                        <a-input v-model:value="form.couponCode" placeholder="优惠券码" allow-clear class="w-full" />
                    </a-form-item>
                </a-col>
                <!-- 平台「企业分成订单」：按钮放在本行末列，上方展开行保持 24 栅格 -->
                <a-col v-if="isPlatformShareMode" :span="6" :offset="12" class="flex justify-end items-center">
                    <a-button type="primary" @click="handleSearch">
                        <template #icon>
                            <SearchOutlined />
                        </template>查询
                    </a-button>
                    <a-button @click="handleReset">
                        <template #icon>
                            <ReloadOutlined />
                        </template>重置
                    </a-button>
                    <a-button type="link" @click="expanded = false">
                        <template #icon>
                            <ArrowUpOutlined />
                        </template>收起
                    </a-button>
                </a-col>
            </a-row>
        </template>

        <!-- 收起时按钮行 -->
        <a-row v-else :gutter="12">
            <a-col :span="18" />
            <a-col :span="6" class="flex justify-end items-center">
                <a-space>
                    <a-button type="primary" @click="handleSearch">
                        <template #icon>
                            <SearchOutlined />
                        </template>查询
                    </a-button>
                    <a-button @click="handleReset">
                        <template #icon>
                            <ReloadOutlined />
                        </template>重置
                    </a-button>
                    <a-button type="link" @click="expanded = true">
                        <template #icon>
                            <ArrowDownOutlined />
                        </template>展开
                    </a-button>
                </a-space>
            </a-col>
        </a-row>
    </a-form>
</template>

<style scoped>
/* a-space 会给子项包一层 wrapper，input 需在 wrapper 内撑满剩余宽度 */
.license-space :deep(.ant-space-item) {
    flex: 1;
}

.license-space :deep(.ant-space-item:first-child) {
    flex: 0 0 auto;
}
</style>
