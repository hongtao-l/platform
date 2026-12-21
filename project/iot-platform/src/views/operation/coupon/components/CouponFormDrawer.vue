<template>
    <a-drawer
        :open="open"
        :title="isEdit ? '编辑卡券' : '新建卡券'"
        :size="720"
        destroy-on-hidden
        @update:open="(v) => emit('update:open', v)"
    >
        <a-form ref="formRef" :model="form" :rules="rules" layout="vertical">
            <!-- 卡券名称（label 右侧挂多语言配置，同套餐表单口径） -->
            <a-form-item name="name">
                <template #label>
                    <div class="inline-flex items-center justify-between">
                        <span class="mr-4">卡券名称</span>
                        <Multilingual
                            :link="true"
                            v-model="form.languageName"
                            :maxlength="128"
                            show-word-limit
                            dialog-title="卡券名称—多语言翻译"
                        />
                    </div>
                </template>
                <a-input
                    v-model:value="form.name"
                    :maxlength="128"
                    show-count
                    placeholder="请输入卡券名称"
                />
            </a-form-item>

            <!-- 券类型 -->
            <a-form-item name="couponType" label="券类型">
                <a-radio-group
                    v-model:value="form.couponType"
                    :options="COUPON_TYPE_OPTIONS"
                    option-type="button"
                    @change="onCouponTypeChange"
                />
            </a-form-item>

            <!-- 绑定套餐：兑换券必填（红星 + 文案切换），折扣/满减券选填 -->
            <a-form-item name="packageId" label="绑定套餐" :required="isExchange">
                <packageSelect
                    v-model="form.packageId"
                    :placeholder="isExchange ? '请选择绑定套餐' : '可输入套餐名称或套餐ID查询'"
                />
            </a-form-item>

            <!-- 套餐信息区：v-if / v-else 挂在 form-item 上（form-item 级条件渲染是安全的） -->
            <a-form-item v-if="form.packageId" label="套餐信息">
                <a-descriptions :column="1" size="small" bordered :items="packageItems" />
            </a-form-item>
            <a-form-item v-else label="套餐信息">
                <span v-if="isExchange" class="hint-required">请选择绑定套餐</span>
                <span v-else class="hint-text">该卡券对所有套餐生效</span>
            </a-form-item>

            <!-- 有效期只到「日」：不传 show-time（否则会带时/分/秒面板） -->
            <a-form-item name="validity" label="有效期">
                <a-range-picker
                    v-model:value="form.validity"
                    format="YYYY-MM-DD"
                    class="w-full"
                    :placeholder="['开始日期', '结束日期']"
                />
            </a-form-item>

            <!-- 每人最多可领取张数（v2.32）：选填，留空 = 不限（payload 不带该键，不是 0） -->
            <a-form-item name="perUserLimit" label="每人最多可领取张数">
                <div class="flex items-center gap-8">
                    <a-input-number
                        v-model:value="form.perUserLimit"
                        :min="1"
                        :max="COUPON_PER_USER_LIMIT_MAX"
                        :precision="0"
                        :step="1"
                        placeholder="不限"
                        style="width: 220px"
                    />
                    <span class="hint-text">张，留空表示不限</span>
                </div>
            </a-form-item>

            <!-- 折扣券专属：折扣率 -->
            <a-form-item v-if="isDiscount" name="discountRate" label="折扣率">
                <div class="flex items-center gap-8">
                    <a-input-number
                        v-model:value="form.discountRate"
                        :min="0.01"
                        :max="1"
                        :step="0.01"
                        :precision="2"
                        placeholder="0.01 ~ 1，如 0.85"
                        style="width: 220px"
                    />
                    <span class="hint-text">{{ discountRateText(form.discountRate) }}</span>
                </div>
            </a-form-item>

            <!-- 折扣券专属：最高抵扣（两个独立选填；留空 = 该币种不限，填 0 被拦） -->
            <a-form-item v-if="isDiscount" name="maxDiscountCny" label="国内最高抵扣金额（CNY）">
                <div class="flex items-center gap-8">
                    <a-input-number
                        v-model:value="form.maxDiscountCny"
                        :min="0.01"
                        :precision="2"
                        placeholder="不限"
                        style="width: 220px"
                    >
                        <template #prefix>¥</template>
                    </a-input-number>
                    <span class="hint-text">留空表示该币种不限</span>
                </div>
            </a-form-item>
            <a-form-item v-if="isDiscount" name="maxDiscountUsd" label="海外最高抵扣金额（USD）">
                <div class="flex items-center gap-8">
                    <a-input-number
                        v-model:value="form.maxDiscountUsd"
                        :min="0.01"
                        :precision="2"
                        placeholder="不限"
                        style="width: 220px"
                    >
                        <template #prefix>US$</template>
                    </a-input-number>
                    <span class="hint-text">留空表示该币种不限</span>
                </div>
            </a-form-item>

            <!-- 满减券专属：国内必填 + 海外同填同空 -->
            <template v-if="isFullCut">
                <a-form-item name="fullAmountCny" label="国内满减门槛（CNY）">
                    <a-input-number
                        v-model:value="form.fullAmountCny"
                        :min="0.01"
                        :precision="2"
                        placeholder="请输入国内满减门槛"
                        style="width: 220px"
                    >
                        <template #prefix>¥</template>
                    </a-input-number>
                </a-form-item>
                <a-form-item name="reduceAmountCny" label="国内减免金额（CNY）">
                    <a-input-number
                        v-model:value="form.reduceAmountCny"
                        :min="0.01"
                        :precision="2"
                        placeholder="请输入国内减免金额"
                        style="width: 220px"
                    >
                        <template #prefix>¥</template>
                    </a-input-number>
                </a-form-item>
                <a-form-item name="fullAmountUsd" label="海外满减门槛（USD）">
                    <a-input-number
                        v-model:value="form.fullAmountUsd"
                        :min="0.01"
                        :precision="2"
                        placeholder="不填表示不支持海外"
                        style="width: 220px"
                        @change="revalidateOverseasPair"
                    >
                        <template #prefix>US$</template>
                    </a-input-number>
                </a-form-item>
                <a-form-item name="reduceAmountUsd" label="海外减免金额（USD）">
                    <a-input-number
                        v-model:value="form.reduceAmountUsd"
                        :min="0.01"
                        :precision="2"
                        placeholder="不填表示不支持海外"
                        style="width: 220px"
                        @change="revalidateOverseasPair"
                    >
                        <template #prefix>US$</template>
                    </a-input-number>
                </a-form-item>
                <a-form-item>
                    <span class="hint-text">海外满减为「同填同空」：门槛与减免金额要么都填，要么都不填</span>
                </a-form-item>
            </template>
        </a-form>

        <template #footer>
            <div class="flex justify-end gap-8">
                <a-button @click="emit('update:open', false)">
                    <template #icon><CloseOutlined /></template>取消
                </a-button>
                <a-button type="primary" :loading="submitting" @click="handleSubmit">
                    <template #icon><CheckOutlined /></template>保存
                </a-button>
            </div>
        </template>
    </a-drawer>
</template>

<script setup>
import { ref, reactive, computed, watch, nextTick } from 'vue'
import { App } from 'antdv-next'
import { CloseOutlined, CheckOutlined } from '@antdv-next/icons'
import packageSelect from '@/components/select/packageSelect.vue'
import Multilingual from '@/components/multilingual/index.vue'
import { getAllPackages } from '@/api/packages/package.js'
import { getCouponDetail, createCoupon, updateCoupon } from '@/api/operation/coupon.js'
import {
    COUPON_TYPE_OPTIONS,
    discountRateText,
    formatPackagePrice,
    formatRegionalPricing,
    isBlankOrPositiveAmount,
    isBlankOrValidPerUserLimit,
    isExchangeWithoutPackage,
    buildMaxDiscount,
    toFen,
    parseCouponLanguageName,
    pickerToUtcUnix,
    utcUnixToPicker,
    COUPON_PER_USER_LIMIT_MAX,
} from '../helper.js'

const props = defineProps({
    open: { type: Boolean, default: false },
    // null = 新建；非空 = 编辑（列表行，取 couponId）
    record: { type: Object, default: null },
})
const emit = defineEmits(['update:open', 'saved'])

const { message } = App.useApp()

const formRef = ref(null)
const submitting = ref(false)
const packageOptions = ref([])

const form = reactive({
    name: '',
    languageName: {},
    couponType: undefined,
    packageId: undefined,
    validity: undefined,
    perUserLimit: undefined,
    discountRate: undefined,
    maxDiscountCny: undefined,
    maxDiscountUsd: undefined,
    fullAmountCny: undefined,
    reduceAmountCny: undefined,
    fullAmountUsd: undefined,
    reduceAmountUsd: undefined,
})

const isEdit = computed(() => !!props.record?.couponId)
// 判定基准是「本次提交后的券类型」，用 Number() 兼容后端可能回传字符串
const isExchange = computed(() => Number(form.couponType) === 1)
const isDiscount = computed(() => Number(form.couponType) === 2)
const isFullCut = computed(() => Number(form.couponType) === 3)

// ==================== 套餐信息区 ====================
// 优先取 packageSelect 的选项对象（GetPackageListAllInfo 已含 名称/ID/售价）；
// 选项未加载完或套餐已不在列表中时退到库里的名称，避免留白。
const selectedPackage = computed(() => {
    const id = form.packageId
    if (!id) return null
    return packageOptions.value.find((p) => String(p.packageId) === String(id)) || null
})

// 价格行按**定价类型**分别展示（2026-10-14）：套餐有订阅 / 非订阅两套价，
// 此前只渲染订阅售价，非订阅型套餐会被渲染成「¥0.00 / 未配置」。
// 两个类型标记都为 0（免费套餐 / 旧数据 / 选项未加载）时退回原「售价」两行，避免信息整块消失。
const packageItems = computed(() => {
    const p = selectedPackage.value
    const items = [
        { key: 'name', label: '套餐名称', content: p?.name || props.record?.packageName || '-' },
        { key: 'id', label: '套餐ID', content: p?.packageId || form.packageId || '-' },
    ]
    const sub = Number(p?.isSubscription) === 1
    const noSub = Number(p?.isNoSubscription) === 1
    if (sub) {
        // 海外未配置时显示「未配置」（01ReqAnalysis §2 / 页面设计 §8.2-4）；0 同样视为未配置
        items.push({ key: 'subCny', label: '订阅售价（CNY）', content: formatPackagePrice(p?.salePriceCny, 'CNY', true) })
        items.push({ key: 'subUsd', label: '订阅售价（USD）', content: formatPackagePrice(p?.salePriceUsd, 'USD', true) })
        // 区域定价（海外）：默认价 + 国家覆盖，口径同套餐配置列表（2026-10-14）
        items.push({ key: 'subRegional', label: '区域定价（订阅·海外）', content: formatRegionalPricing(p?.regionalPricingSub) })
    }
    if (noSub) {
        items.push({ key: 'noSubCny', label: '非订阅售价（CNY）', content: formatPackagePrice(p?.noSubscriptionPriceCny, 'CNY', true) })
        items.push({ key: 'noSubUsd', label: '非订阅售价（USD）', content: formatPackagePrice(p?.noSubscriptionPriceUsd, 'USD', true) })
        items.push({ key: 'noSubRegional', label: '区域定价（非订阅·海外）', content: formatRegionalPricing(p?.regionalPricingNonSub) })
    }
    if (!sub && !noSub) {
        items.push({ key: 'cny', label: '售价（CNY）', content: formatPackagePrice(p?.salePriceCny, 'CNY') })
        items.push({ key: 'usd', label: '售价（USD）', content: formatPackagePrice(p?.salePriceUsd, 'USD', true) })
        // 定价类型标记缺失（免费套餐 / 旧数据 / 选项未加载）时，仍尽量展示区域定价
        items.push({ key: 'regional', label: '区域定价（海外）', content: formatRegionalPricing(p?.regionalPricingSub || p?.regionalPricingNonSub) })
    }
    return items
})

// 中文默认名与多语言键 1 保持同步：多语言弹窗的「默认展示文案」读的是 form.languageName['1']，
// 不同步会出现「表单里改了名，弹窗预览还是旧名」。后端最终仍以 name 强制覆盖键 1。
watch(() => form.name, (v) => { form.languageName['1'] = (v || '').trim() })

// ==================== 校验规则 ====================
// 券类型专属字段挂在 form-item 上（v-if），未渲染的 form-item 不参与校验，
// 故折扣率 / 国内满减的 required 可静态写。

// a-input-number 的 :min 只防步进，手输 0 / 负数仍会进来，必须由校验函数兜住。
// 留空合法（后端落 NULL = 不限），有值必须 > 0。
function nonNegativeOrBlank(field, text) {
    return () => {
        const v = form[field]
        if (v === null || v === undefined || v === '') return Promise.resolve()
        return isBlankOrPositiveAmount(v) ? Promise.resolve() : Promise.reject(new Error(text))
    }
}

// 满减券海外档「同填同空」。
//
// ⚠️ 必须用 **callback 形式**（而不是返回 Promise）并把 `NaN` 也当空：
// `a-input-number` 在输入过程中可能给出 `NaN`，旧实现按「非空」计数，
// 会出现「两项都填了却仍报缺一项」的误判。
//
// 另外：本校验**依赖另一项**，所以两个字段任一变化时都要**同时重校验这一对**
// （见 `revalidateOverseasPair`）——只校验自己会让先填的那项永远挂着旧错误。
function validateOverseasPair(_rule, _value, callback) {
    const blank = (v) => v === null || v === undefined || v === ''
        || (typeof v === 'number' && !Number.isFinite(v))
    const filled = [form.fullAmountUsd, form.reduceAmountUsd].filter((v) => !blank(v)).length
    if (filled === 0 || filled === 2) callback()
    else callback(new Error('海外满减门槛与减免金额需同时填写或同时留空'))
}

// 海外两项任一变化 → 同时重校验两项（只 `.catch` 吞掉，错误由 form-item 展示）
function revalidateOverseasPair() {
    formRef.value?.validateFields?.(['fullAmountUsd', 'reduceAmountUsd'])?.catch(() => {})
}

// 注：兑换券「必绑套餐」刻意不写成 rules，提交时用 message.warning 拦（页面设计 §4.3）——
// 它依赖券类型这个另一个字段，写进 rules 会在用户还没选类型时就报错。
const rules = computed(() => ({
    name: [{ required: true, message: '请输入卡券名称', trigger: 'blur' }],
    couponType: [{ required: true, message: '请选择券类型', trigger: 'change' }],
    validity: [{ required: true, message: '请选择有效期', trigger: 'change' }],
    perUserLimit: [{
        validator: () => {
            const v = form.perUserLimit
            // 留空合法（= 不限）；有值必须是 1~10000 的整数
            if (v === null || v === undefined || v === '') return Promise.resolve()
            return isBlankOrValidPerUserLimit(v)
                ? Promise.resolve()
                : Promise.reject(new Error(`每人最多可领取张数需为1~${COUPON_PER_USER_LIMIT_MAX}的整数`))
        },
        trigger: 'change',
    }],
    discountRate: [
        { required: true, message: '请输入折扣率', trigger: 'change' },
        { type: 'number', min: 0.01, max: 1, message: '折扣率需大于 0 且不大于 1', trigger: 'change' },
    ],
    maxDiscountCny: [{
        validator: nonNegativeOrBlank('maxDiscountCny', '最高抵扣金额（CNY）必须大于0'),
        trigger: 'change',
    }],
    maxDiscountUsd: [{
        validator: nonNegativeOrBlank('maxDiscountUsd', '最高抵扣金额（USD）必须大于0'),
        trigger: 'change',
    }],
    fullAmountCny: [{ required: true, message: '请输入国内满减门槛', trigger: 'change' }],
    reduceAmountCny: [{ required: true, message: '请输入国内减免金额', trigger: 'change' }],
    fullAmountUsd: [{ validator: validateOverseasPair, trigger: 'change' }],
    reduceAmountUsd: [{ validator: validateOverseasPair, trigger: 'change' }],
}))

// ==================== 券类型切换 ====================
function onCouponTypeChange() {
    // 清空上一个类型的专属字段（与技术方案 §6.2「非当前类型字段置默认值」一致）
    form.discountRate = undefined
    form.maxDiscountCny = undefined
    form.maxDiscountUsd = undefined
    form.fullAmountCny = undefined
    form.reduceAmountCny = undefined
    form.fullAmountUsd = undefined
    form.reduceAmountUsd = undefined
    nextTick(() => formRef.value?.clearValidate?.())
}

// ==================== 打开初始化 ====================
function resetForm() {
    form.name = ''
    form.languageName = {}
    form.couponType = undefined
    form.packageId = undefined
    form.validity = undefined
    form.perUserLimit = undefined
    form.discountRate = undefined
    form.maxDiscountCny = undefined
    form.maxDiscountUsd = undefined
    form.fullAmountCny = undefined
    form.reduceAmountCny = undefined
    form.fullAmountUsd = undefined
    form.reduceAmountUsd = undefined
}

async function loadPackages() {
    try {
        const res = await getAllPackages()
        if (res.code !== 0 && res.code !== 200) return
        const list = res.data?.list || res.data || []
        packageOptions.value = Array.isArray(list) ? list : []
    } catch { /* 套餐列表拉取失败不影响表单填写 */ }
}

async function loadDetail() {
    const res = await getCouponDetail({ couponId: props.record.couponId })
    if (res.code !== 0 && res.code !== 200) return
    const d = res.data || {}
    const type = Number(d.couponType)
    form.name = d.name || ''
    // 名称多语言：存量数据可能为 NULL/脏 JSON → 回退 {'1': 当前中文名}
    form.languageName = parseCouponLanguageName(d.languageName, form.name)
    form.couponType = type
    form.packageId = d.packageId || undefined
    // ⚠️ 编辑回显必须绑 dayjs：直接塞数字时间戳会崩 date.isValid is not a function
    // ⚠️ 且必须走 utcUnixToPicker：回显墙钟要和列表/导出一样是 UTC，
    //    否则运营在抽屉里「看到的时间」与列表不同，改一下保存就会把时刻写偏一个时区。
    form.validity = d.startTime && d.endTime
        ? [utcUnixToPicker(d.startTime), utcUnixToPicker(d.endTime)]
        : undefined
    // 每人最多可领取张数（v2.32）：后端 null = 不限 → 回显留空（不是 0）；
    // 不做「留空填 0」的兜底，否则一保存就把「不限」变成非法值 0。
    form.perUserLimit = d.perUserLimit === null || d.perUserLimit === undefined
        ? undefined
        : Number(d.perUserLimit)
    // 后端金额单位为分，输入框单位为元；null = 该币种不限 → 回显留空
    form.discountRate = type === 2 && d.discountRate ? Number(d.discountRate) : undefined
    form.maxDiscountCny = type === 2 && d.maxDiscountCny != null ? d.maxDiscountCny / 100 : undefined
    form.maxDiscountUsd = type === 2 && d.maxDiscountUsd != null ? d.maxDiscountUsd / 100 : undefined
    form.fullAmountCny = type === 3 && d.fullAmountCny ? d.fullAmountCny / 100 : undefined
    form.reduceAmountCny = type === 3 && d.reduceAmountCny ? d.reduceAmountCny / 100 : undefined
    form.fullAmountUsd = type === 3 && d.fullAmountUsd ? d.fullAmountUsd / 100 : undefined
    form.reduceAmountUsd = type === 3 && d.reduceAmountUsd ? d.reduceAmountUsd / 100 : undefined
    await nextTick()
    formRef.value?.clearValidate?.()
}

// 打开初始化统一走 watch（禁 @after-open-change / 用 @update:open 做初始化）
async function onOpen() {
    resetForm()
    await nextTick()
    formRef.value?.clearValidate?.()
    await loadPackages()
    if (isEdit.value) await loadDetail()
}

watch(() => props.open, (v) => { if (v) onOpen() })

// ==================== 提交 ====================
function buildPayload() {
    const maxDiscount = buildMaxDiscount(isDiscount.value, form.maxDiscountCny, form.maxDiscountUsd)
    // 选择器只到「日」：开始取当日 00:00:00（UTC 墙钟），结束取当日 23:59:59（含结束当天）
    const [startPicker, endPicker] = form.validity || []
    // 每人最多可领取张数（v2.32）：留空 → **不带该键**（后端落 NULL = 不限），不能写成 0
    const perUserLimit = form.perUserLimit === null || form.perUserLimit === undefined || form.perUserLimit === ''
        ? undefined
        : Number(form.perUserLimit)
    return {
        name: form.name?.trim(),
        // 名称多语言（v2.29）：JSON 字符串；空对象由后端补 {'1': name}
        languageName: JSON.stringify(form.languageName || {}),
        couponType: Number(form.couponType),
        packageId: form.packageId || '', // 空串 = 全套餐通用
        // 时间口径为 UTC：选择器里的墙钟即库内 UTC 墙钟（见 helper.js pickerToUtcUnix）
        startTime: pickerToUtcUnix(startPicker),
        endTime: pickerToUtcUnix(endPicker ? endPicker.endOf('day') : undefined),
        perUserLimit,
        discountRate: isDiscount.value ? Number(form.discountRate) : undefined,
        ...maxDiscount,
        fullAmountCny: isFullCut.value ? toFen(form.fullAmountCny) : undefined,
        reduceAmountCny: isFullCut.value ? toFen(form.reduceAmountCny) : undefined,
        fullAmountUsd: isFullCut.value ? toFen(form.fullAmountUsd) : undefined,
        reduceAmountUsd: isFullCut.value ? toFen(form.reduceAmountUsd) : undefined,
    }
}

async function handleSubmit() {
    try {
        await formRef.value?.validate()
    } catch { return }

    // 兑换券必绑套餐（RULE-001 / RULE-004；后端硬约束见技术方案 §6.2.1，错误码 41014）
    // 判定基准 = 本次提交后的券类型，不是库里的原类型。
    // 编辑态若历史数据是「兑换券 + 无套餐」，这里必然触发——这是预期行为（逼着补套餐），
    // 不要为此放宽校验或加「兼容保存」分支。
    if (isExchangeWithoutPackage(form.couponType, form.packageId)) {
        message.warning('兑换券必须绑定套餐')
        return
    }

    const payload = buildPayload()
    if (isEdit.value) payload.couponId = props.record.couponId

    submitting.value = true
    try {
        const res = isEdit.value ? await updateCoupon(payload) : await createCoupon(payload)
        if (res.code !== 0 && res.code !== 200) {
            // 41014：后端二次把关（前端预检只是体验层，后端才是关口）→ 映射为套餐字段的行内错误
            if (res.code === 41014) {
                formRef.value?.setFields?.([{ name: 'packageId', errors: ['兑换券必须绑定套餐'] }])
            }
            message.error(res.msg || '保存失败')
            return
        }
        // 新建/编辑接口无出参，成功判定只看 code
        message.success(isEdit.value ? '卡券已更新' : '卡券创建成功')
        emit('saved')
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
}
.hint-required {
    font-size: 12px;
    color: #ff4d4f;
}
</style>
