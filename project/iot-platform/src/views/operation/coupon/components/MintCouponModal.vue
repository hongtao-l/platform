<template>
    <a-modal
        :open="open"
        title="制券"
        :width="640"
        destroy-on-hidden
        :mask="{ closable: false }"
        @update:open="(v) => emit('update:open', v)"
    >
        <a-alert type="info" show-icon :closable="false" class="mb-16">
            <template #title>
                <div>制券仅生成券码池（状态「未发放」），不绑定任何目标。</div>
                <div>生成的券码即可被用户凭码核销，也可通过「发放」定向预绑目标。可多次制券累加，不支持减少。</div>
            </template>
        </a-alert>

        <!-- 卡券规则全部信息：打开时按 couponId 重新拉一次 `/coupon/detail`（列表行不含券规格字段） -->
        <a-descriptions :column="2" size="small" bordered :items="infoItems" />

        <a-form ref="formRef" :model="form" :rules="rules" layout="vertical" class="mt-16">
            <!-- 适用域节点：**制券时选定**（2026-10-13 起域节点落在券码上，不再是卡券规则的字段）。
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

            <a-form-item name="count" label="制券数量">
                <a-input-number
                    v-model:value="form.count"
                    :min="1"
                    :max="COUPON_MINT_MAX"
                    :precision="0"
                    :step="1"
                    class="w-full"
                    placeholder="请输入制券数量"
                />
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
                    :disabled="submitting"
                    @click="handleSubmit"
                >
                    <template #icon><CheckOutlined /></template>确认制券
                </a-button>
            </div>
        </template>
    </a-modal>
</template>

<script setup>
import { ref, reactive, computed, watch, nextTick } from 'vue'
import { App } from 'antdv-next'
import { CloseOutlined, CheckOutlined } from '@antdv-next/icons'
import { mintCoupon, getCouponDetail } from '@/api/operation/coupon.js'
import { getRegionList } from '@/api/common.js'
import {
    COUPON_MINT_MAX,
    COUPON_TYPE_MAP,
    COUPON_STATUS_MAP,
    formatCouponSpec,
    formatTime,
    packageDisplay,
} from '../helper.js'

const props = defineProps({
    open: { type: Boolean, default: false },
    // record：couponId / name / mintedCount / issuedCount
    record: { type: Object, default: null },
})
const emit = defineEmits(['update:open', 'minted'])

const { message } = App.useApp()

const formRef = ref(null)
const submitting = ref(false)
const form = reactive({ count: undefined, regionId: undefined })

// 卡券规则全量信息：列表行只有「名称/计数」等基础字段，**不含券规格**（折扣率/上限/满减档），
// 故打开时按 couponId 重新拉一次详情。拉取失败时回退到列表行（只显示拿得到的字段），
// 不阻塞制券本身 —— 制券只需要 couponId 与数量。
const regionOptions = ref([])
const regionLoading = ref(false)

const detail = ref(null)
const infoSource = computed(() => detail.value || props.record || {})

const infoItems = computed(() => {
    const d = infoSource.value
    const pkg = packageDisplay(d)
    return [
        { key: 'name', label: '卡券名称', content: d.name || '-' },
        { key: 'couponId', label: '卡券ID', content: d.couponId || '-' },
        {
            key: 'couponType',
            label: '券类型',
            content: d.couponTypeName || COUPON_TYPE_MAP[Number(d.couponType)] || '-',
        },
        {
            key: 'package',
            label: '绑定套餐',
            content: pkg.isEmpty ? '所有套餐' : (pkg.id ? `${pkg.name}（${pkg.id}）` : pkg.name),
        },
        {
            key: 'status',
            label: '状态',
            content: d.statusName || COUPON_STATUS_MAP[Number(d.status)] || '-',
        },
        // 券规格（折扣率 / 最高抵扣 / 满减档）与有效期文案较长，各占整行
        { key: 'spec', label: '券规格', content: formatCouponSpec(d), span: 2 },
        {
            key: 'validity',
            label: '有效期',
            content: d.startTime && d.endTime
                ? `${formatTime(d.startTime)} ~ ${formatTime(d.endTime)}`
                : '-',
            span: 2,
        },
        { key: 'minted', label: '已制券', content: `${d.mintedCount ?? 0} 张` },
        { key: 'issued', label: '已发放', content: `${d.issuedCount ?? 0} 张` },
        { key: 'redeemed', label: '已核销', content: `${d.redeemedCount ?? 0} 张` },
    ]
})

const rules = {
    // 适用域节点必填（后端同样硬校验，见技术方案 §6.3）
    regionId: [{ required: true, message: '请选择适用域节点', trigger: 'change' }],
    count: [
        { required: true, message: '请输入制券数量', trigger: 'change' },
        {
            validator: () => {
                const n = Number(form.count)
                if (!Number.isFinite(n) || n < 1) return Promise.reject(new Error('制券数量需为大于 0 的整数'))
                if (n > COUPON_MINT_MAX) {
                    return Promise.reject(new Error(`单次制券不超过${COUPON_MINT_MAX}张`))
                }
                return Promise.resolve()
            },
            trigger: 'change',
        },
    ],
}

// 拉卡券详情用于展示「规则全部信息」。失败即保持 null，由 infoItems 回退到列表行。
async function loadDetail() {
    detail.value = null
    const couponId = props.record?.couponId
    if (!couponId) return
    try {
        const res = await getCouponDetail({ couponId })
        if (res.code !== 0 && res.code !== 200) return
        detail.value = res.data || null
    } catch {
        // 静默回退：制券本身不依赖这些展示字段
    }
}

// 适用域节点选项（platform 域，companyId=0）。
//
// ⚠️ 与套餐接口的返回形状**不同**：/common/regionNode 返回的是**裸数组**
// `[{region, name, domain}]`，没有 `{ list }` 包装 —— 照抄套餐那套会拿到空选项且**不报错**。
// value 取 `region`（= region.code，后端按 code 校验并落库），label 取 `name`。
async function loadRegions() {
    regionLoading.value = true
    try {
        const res = await getRegionList(0)
        if (res.code !== 0 && res.code !== 200) return
        const list = Array.isArray(res.data) ? res.data : (res.data?.list || [])
        regionOptions.value = list.map((r) => ({ value: r.region, label: r.name }))
    } catch {
        // 拉取失败只让下拉为空，不阻塞制券；提交时后端仍会硬拦
    } finally {
        regionLoading.value = false
    }
}

async function onOpen() {
    form.count = undefined
    form.regionId = undefined
    await nextTick()
    formRef.value?.clearValidate?.()
    await loadRegions()
    await loadDetail()
}

watch(() => props.open, (v) => { if (v) onOpen() })

async function handleSubmit() {
    try {
        await formRef.value?.validate()
    } catch { return }

    submitting.value = true
    try {
        const res = await mintCoupon({
            couponId: props.record.couponId,
            count: Number(form.count),
            regionId: Number(form.regionId),
        })
        if (res.code !== 0 && res.code !== 200) {
            message.error(res.msg || '制券失败')
            return
        }
        const n = res.data?.mintedCount ?? 0
        // ⚠️ mintedCount 是实际生成数，券码碰撞时可能小于请求数（后端「如实返回、不重试不补足」）。
        // 必须处理这个分支，否则会出现「提示成功但券码少了几张」的静默不一致。
        if (n < Number(form.count)) {
            message.warning(`已生成 ${n} 张券码（请求 ${form.count} 张，存在券码重复）`)
        } else {
            message.success(`已生成 ${n} 张券码`)
        }
        emit('minted')
        emit('update:open', false)
    } finally {
        submitting.value = false
    }
}
</script>
