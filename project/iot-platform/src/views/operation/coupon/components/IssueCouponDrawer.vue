<template>
    <a-drawer
        :open="open"
        title="发起发放"
        :size="640"
        destroy-on-hidden
        @update:open="(v) => emit('update:open', v)"
    >
        <a-alert type="warning" show-icon :closable="false" class="mb-16">
            <template #title>
                <div>发放为可选操作，用于将券码定向预绑给指定目标；未发放券码同样可被用户凭码核销。</div>
                <div>同一目标可多次发放（每次占用一张券码）；发放不可撤回；本批录入内的重复目标会自动合并。</div>
            </template>
        </a-alert>

        <!-- 跳过目标示例（后端最多回传 20 条；不弹第二个 message，避免提示堆叠） -->
        <a-alert
            v-if="skipTargets.length"
            type="info"
            show-icon
            :closable="false"
            class="mb-16"
        >
            <template #title>
                <div>已跳过的目标 {{ skipTargets.length }} 个（本批录入内重复）：{{ skipTargets.join('、') }}</div>
            </template>
        </a-alert>

        <!-- 每人限领跳过（v2.37）：已达上限的目标不再受理，其余照发 -->
        <a-alert
            v-if="limitSkipTargets.length"
            type="warning"
            show-icon
            :closable="false"
            class="mb-16"
        >
            <template #title>
                <div>
                    已跳过 {{ limitSkipCount }} 个目标（已达每人限领上限{{ perUserLimitSuffix }}）：{{ limitSkipTargets.join('、') }}
                </div>
            </template>
        </a-alert>

        <!-- 卡券信息：行内「发放」进入时固定；发放记录页「发起发放」进入时需选择 -->
        <a-form ref="formRef" :model="form" layout="vertical">
            <a-form-item v-if="isPickCoupon" name="couponId" label="卡券">
                <a-select
                    v-model:value="form.couponId"
                    show-search
                    allow-clear
                    :loading="couponLoading"
                    :options="couponOptions"
                    option-filter-prop="label"
                    placeholder="请选择要发放的卡券"
                    class="w-full"
                    @change="onCouponChange"
                />
            </a-form-item>
            <a-form-item v-else label="卡券">
                <span>{{ record?.name || '-' }}</span>
            </a-form-item>

            <!-- 适用域节点：**发放时也要选定**（2026-10-13 起域节点落在券码上；
                 语义是「向该域的这批目标发券」，随发放报文下发给 SaaS）。
                 选项来自 /common/regionNode?companyId=0；不带 allow-clear（必填项不给清除入口） -->
            <a-form-item name="regionId" label="适用域节点">
                <a-select
                    v-model:value="form.regionId"
                    placeholder="请选择适用域节点"
                    :options="regionOptions"
                    :loading="regionLoading"
                    show-search
                    option-filter-prop="label"
                    style="width: 320px"
                />
            </a-form-item>

            <!-- 域节点维度余额提示：卡券 + 域节点**都选好后**才展示（制券口径：
                 总 = 该域已制券数；可发放 = 已制券 − 已发放（含「发放中」）− 已作废未发放） -->
            <a-alert
                v-if="regionStatLoaded"
                type="info"
                show-icon
                :closable="false"
                class="mb-16"
            >
                <template #title>
                    域节点总卡券：{{ regionStat.totalCount }}，可发放：{{ regionStat.issuableCount }}
                </template>
            </a-alert>

            <a-form-item
                name="targetType"
                label="发放目标类型"
                :rules="[{ required: true, message: '请选择发放目标类型' }]"
            >
                <a-select
                    v-model:value="form.targetType"
                    :options="COUPON_TARGET_TYPE_OPTIONS"
                    placeholder="请选择发放目标类型"
                    class="w-full"
                />
            </a-form-item>

            <!-- 企业：仅「手机号 / 邮箱」目标需要（用户 2026-10-13）——这两种是跨企业标识，
                 必须显式指定企业；License / UID 天然属于本企业，不展示。企业随发放报文
                 `CompanyId` 下发给 SaaS，并落库 coupon_code.company_id（列表不展示）。 -->
            <a-form-item
                v-if="needCompany"
                name="companyId"
                label="企业"
                :rules="[{ required: true, message: '请选择企业' }]"
            >
                <companySelect
                    v-model="form.companyId"
                    placeholder="请选择发放目标所属企业"
                    style="width: 320px"
                />
            </a-form-item>

            <a-form-item label="发放目标">
                <a-tabs v-model:active-key="activeTab" :items="tabItems" />
                <div v-show="activeTab === 'manual'" class="w-full">
                    <a-textarea
                        v-model:value="form.targetsText"
                        :rows="10"
                        :maxlength="200000"
                        placeholder="每行一个发放标识，支持批量粘贴"
                    />
                    <div class="hint-text">
                        已录入 {{ manualTargets.length }} 个目标（去空行、去重后）；单次不超过
                        {{ COUPON_ISSUE_MAX_TARGETS }} 个
                    </div>
                </div>
                <div v-show="activeTab === 'file'" class="w-full">
                    <uploadOnceFile
                        v-model="form.importFile"
                        accept=".xlsx,.csv"
                        splicing-domain
                        label="点击或拖拽文件上传"
                    >
                        <template #tip>
                            <div class="flex items-center gap-8">
                                <span>支持 .xlsx / .csv，取第一列作为发放目标（首行为表头）</span>
                                <a-button type="link" size="small" @click="downloadTemplate">
                                    <template #icon><DownloadOutlined /></template>下载导入模板
                                </a-button>
                            </div>
                        </template>
                    </uploadOnceFile>
                </div>
            </a-form-item>
        </a-form>

        <template #footer>
            <div class="flex justify-end gap-8">
                <a-button @click="emit('update:open', false)">
                    <template #icon><CloseOutlined /></template>取消
                </a-button>
                <a-button
                    type="primary"
                    :loading="submitting"
                    :disabled="submitting || remainIssueCount === 0"
                    @click="handleSubmit"
                >
                    <template #icon><SendOutlined /></template>提交发放
                </a-button>
            </div>
        </template>
    </a-drawer>
</template>

<script setup>
import { ref, reactive, computed, watch, nextTick } from 'vue'
import { App } from 'antdv-next'
import { CloseOutlined, SendOutlined, DownloadOutlined } from '@antdv-next/icons'
import uploadOnceFile from '@/components/upload/uploadOnceFile.vue'
import companySelect from '@/components/select/companySelect.vue'
import { getIssueableCouponList, issueCoupon, getCouponRegionStat } from '@/api/operation/coupon.js'
import { getRegionList } from '@/api/common.js'
import {
    COUPON_TARGET_TYPE_OPTIONS,
    COUPON_TARGET_TYPE_NEED_COMPANY,
    COUPON_ISSUE_MAX_TARGETS,
    parseIssueTargets,
} from '../helper.js'

const props = defineProps({
    open: { type: Boolean, default: false },
    // null = 从发放记录页「发起发放」进入（卡券需在 Drawer 内选择）
    // 非空 = 从卡券列表行内「发放」进入（卡券固定为 record）
    record: { type: Object, default: null },
})
const emit = defineEmits(['update:open', 'issued'])

const { message } = App.useApp()

const formRef = ref(null)
const submitting = ref(false)
const activeTab = ref('manual')
const skipTargets = ref([])
// 每人限领：已达上限被跳过的目标（v2.37）
const limitSkipTargets = ref([])
const limitSkipCount = ref(0)

// 域节点维度统计（卡券 + 域节点都选好后才有值）
const regionStat = ref({ totalCount: 0, issuedCount: 0, issuableCount: 0 })
const regionStatLoaded = ref(false)

const regionOptions = ref([])
const regionLoading = ref(false)

const form = reactive({
    couponId: undefined,
    regionId: undefined,
    targetType: undefined,
    companyId: undefined,
    targetsText: '',
    importFile: '',
})

const tabItems = [
    { key: 'manual', label: '手动录入' },
    { key: 'file', label: '批量导入' },
]

const isPickCoupon = computed(() => !props.record?.couponId)

// 手机号 / 邮箱是跨企业标识，需额外选定企业（用户 2026-10-13）
const needCompany = computed(() => COUPON_TARGET_TYPE_NEED_COMPANY.includes(Number(form.targetType)))

// 切回 License / UID 时企业不再需要，清掉残留值，避免脏入参被提交
watch(() => form.targetType, (v) => {
    if (!COUPON_TARGET_TYPE_NEED_COMPANY.includes(Number(v))) form.companyId = undefined
})

// ==================== 可发放卡券下拉 ====================
// 数据源为后端筛好的「可用 + 未过期 + 有余量」卡券，前端不自行过滤——
// 「未过期」是读时派生口径，前端重算必然漂移。
const couponLoading = ref(false)
const couponList = ref([])
const couponOptions = computed(() =>
    couponList.value.map((c) => ({
        value: c.couponId,
        label: `${c.name}（可发放 ${c.remainIssueCount ?? 0} 张）`,
    }))
)
const pickedCoupon = computed(() =>
    couponList.value.find((c) => String(c.couponId) === String(form.couponId)) || null
)

async function loadIssueableCoupons() {
    couponLoading.value = true
    try {
        const res = await getIssueableCouponList({})
        if (res.code !== 0 && res.code !== 200) return
        couponList.value = res.data?.list || []
    } catch { /* 下拉拉取失败不影响已固定的卡券场景 */ } finally {
        couponLoading.value = false
    }
}

// ==================== 当前卡券与可发放数 ====================
const currentCoupon = computed(() => (isPickCoupon.value ? pickedCoupon.value : props.record))

// 每人限领上限文案：卡券行内有该字段才拼「N 张」，否则只显示「已达上限」
const perUserLimitSuffix = computed(() => {
    const v = currentCoupon.value?.perUserLimit
    return v == null ? '' : ` ${v} 张`
})

const remainIssueCount = computed(() => {
    const c = currentCoupon.value
    if (!c) return 0
    // GetCouponInfo / IssueableCouponInfo 已回传 remainIssueCount，直接透传；
    // 仅在发放记录入口（下拉项只有 remainIssueCount）之外做兜底
    return c.remainIssueCount ?? Math.max(0, (c.mintedCount ?? 0) - (c.issuedCount ?? 0))
})

// ==================== 域节点维度统计 ====================
// 卡券 + 域节点**都选好后**才请求：展示「域节点总卡券 / 可发放」（制券口径）。
// 拉取失败只隐藏提示（提交时后端仍会硬拦），不弹错、不阻塞。
async function loadRegionStat() {
    const couponId = currentCoupon.value?.couponId
    const regionId = form.regionId
    if (!couponId || !regionId) {
        regionStatLoaded.value = false
        return
    }
    try {
        const res = await getCouponRegionStat({ couponId, regionId: Number(regionId) })
        if (res.code !== 0 && res.code !== 200) {
            regionStatLoaded.value = false
            return
        }
        regionStat.value = {
            totalCount: res.data?.totalCount ?? 0,
            issuedCount: res.data?.issuedCount ?? 0,
            issuableCount: res.data?.issuableCount ?? 0,
        }
        regionStatLoaded.value = true
    } catch {
        regionStatLoaded.value = false
    }
}

// 卡券或域节点变化 → 重新统计（用字符串 key，避免数组/对象每次新建都触发）
watch(
    () => `${currentCoupon.value?.couponId || ''}|${form.regionId || ''}`,
    loadRegionStat
)

// ==================== 手动录入目标 ====================
const manualTargets = computed(() => parseIssueTargets(form.targetsText))

// 下载批量导入模板（静态文件在 front/public；与 4G / License 模板同一范式）
// 模板约定与后端解析一致：**只读第一列**、**首行为表头不导入**。
function downloadTemplate() {
    const link = document.createElement('a')
    link.href = '/发放目标导入模板.xlsx'
    link.download = '发放目标导入模板.xlsx'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
}

// 两种方式二选一：切换 Tab 时清空另一种方式的输入（提交时只带当前 Tab 的字段）
watch(activeTab, (tab) => {
    if (tab === 'manual') form.importFile = ''
    else form.targetsText = ''
})

function onCouponChange() {
    skipTargets.value = []
    limitSkipTargets.value = []
    limitSkipCount.value = 0
}

// 适用域节点选项（platform 域，companyId=0）。
// ⚠️ /common/regionNode 返回的是**裸数组** `[{region, name, domain}]`，没有 `{ list }` 包装。
async function loadRegions() {
    regionLoading.value = true
    try {
        const res = await getRegionList(0)
        if (res.code !== 0 && res.code !== 200) return
        const list = Array.isArray(res.data) ? res.data : (res.data?.list || [])
        regionOptions.value = list.map((r) => ({ value: r.region, label: r.name }))
    } catch {
        // 拉取失败只让下拉为空；提交时后端仍会硬拦
    } finally {
        regionLoading.value = false
    }
}

// ==================== 打开初始化 ====================
async function onOpen() {
    form.regionId = undefined
    form.targetType = undefined
    form.companyId = undefined
    form.targetsText = ''
    form.importFile = ''
    form.couponId = undefined
    activeTab.value = 'manual'
    skipTargets.value = []
    limitSkipTargets.value = []
    limitSkipCount.value = 0
    couponList.value = []
    regionStat.value = { totalCount: 0, issuedCount: 0, issuableCount: 0 }
    regionStatLoaded.value = false
    await nextTick()
    formRef.value?.clearValidate?.()
    await loadRegions()
    if (isPickCoupon.value) await loadIssueableCoupons()
    await loadRegionStat()
}

watch(() => props.open, (v) => { if (v) onOpen() })

// ==================== 提交 ====================
async function handleSubmit() {
    const couponId = currentCoupon.value?.couponId
    if (!couponId) {
        message.warning('请选择要发放的卡券')
        return
    }
    if (!form.regionId) {
        message.warning('请选择适用域节点')
        return
    }
    if (needCompany.value && !form.companyId) {
        message.warning('请选择企业')
        return
    }
    try {
        await formRef.value?.validate()
    } catch { return }

    const payload = {
        couponId,
        regionId: Number(form.regionId),
        targetType: Number(form.targetType),
    }
    // 企业：仅手机号 / 邮箱需要（后端同样只在两类时落库 / 下发，其余位置传了也会被丢弃）
    if (needCompany.value) payload.companyId = String(form.companyId)

    if (activeTab.value === 'manual') {
        const lines = manualTargets.value
        if (!lines.length) {
            message.warning('请输入发放目标（每行一个）')
            return
        }
        if (lines.length > COUPON_ISSUE_MAX_TARGETS) {
            // 单次超限在提交前拦截，避免无谓请求
            message.warning(`单次发放不超过 ${COUPON_ISSUE_MAX_TARGETS} 个目标`)
            return
        }
        payload.targets = lines
    } else {
        if (!form.importFile) {
            message.warning('请上传发放目标文件')
            return
        }
        payload.importFile = form.importFile
    }

    submitting.value = true
    skipTargets.value = []
    limitSkipTargets.value = []
    limitSkipCount.value = 0
    try {
        const res = await issueCoupon(payload)
        if (res.code !== 0 && res.code !== 200) {
            message.error(res.msg || '发放失败')
            return
        }
        // ⚠️ 出参是 acceptedCount / skipCount / skipTargets（2026-10-12 由 issuedCount 改名），
        // 不是 successCount（写成 successCount 会静默取到 undefined → 一律显示「已提交 0 个」）。
        //
        // ⚠️ 语义也变了：发放改由 **SaaS 出码**，这里回成功只代表「已受理并已下发」，
        // **不代表券已经发出去** —— 故文案是「已提交 N 个目标，发放中」，不是「发放成功 N 张」。
        // 券码与最终结果要等 SaaS 回传后《发放记录》页才看得到。
        const {
            acceptedCount = 0,
            skipCount = 0,
            skipTargets: skipped = [],
            limitSkipCount: limitSkippedCount = 0,
            limitSkipTargets: limitSkipped = [],
        } = res.data || {}
        if (skipCount > 0) {
            // skipCount = 本批录入内被合并的重复目标（库中已有该目标不再跳过，2026-10-14 起 License 也一样）
            message.success(`已提交 ${acceptedCount} 个目标（发放中），已跳过 ${skipCount} 个（本批重复）`)
        } else if (limitSkippedCount > 0) {
            // v2.37：已达「每人限领」上限的目标被跳过，其余照发
            message.success(`已提交 ${acceptedCount} 个目标（发放中），已跳过 ${limitSkippedCount} 个（超出每人限领）`)
        } else {
            message.success(`已提交 ${acceptedCount} 个目标，发放中`)
        }
        limitSkipCount.value = limitSkippedCount
        if (Array.isArray(skipped) && skipped.length) {
            // 不弹第二个 message，改在 Drawer 顶部 a-alert 展示示例
            skipTargets.value = skipped
        }
        if (Array.isArray(limitSkipped) && limitSkipped.length) {
            // 同上：用 a-alert 展示被限领拦下的目标示例
            limitSkipTargets.value = limitSkipped
        }
        emit('issued')
        // 有跳过项时保持 Drawer 打开，让运营看到具体被跳过的是谁
        if (skipTargets.value.length || limitSkipTargets.value.length) return
        emit('update:open', false)
    } finally {
        submitting.value = false
    }
}
</script>

<style scoped>
.hint-text {
    font-size: 12px;
    color: #909399;
    margin-top: 4px;
}
</style>
