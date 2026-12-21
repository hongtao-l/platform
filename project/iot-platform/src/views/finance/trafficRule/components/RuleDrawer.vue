<script setup>
import { CloseOutlined, DeleteOutlined, PlusOutlined, SaveOutlined } from '@antdv-next/icons'
import { computed, reactive, ref, watch } from 'vue'
import { App } from 'antdv-next'
import {
    addTrafficChargeConfig,
    getTrafficChargeConfigDetail,
    updateTrafficChargeConfig,
} from '@/api/finance/traffic.js'
import { getRegionAreaList } from '@/api/common.js'
import { fen2yuanInput, isPositivePrice, overseaCnyTipText, yuan2fen } from '../priceUnit.js'

const { message } = App.useApp()

const props = defineProps({
    // undefined = 新建，有值 = 编辑
    configId: { type: [Number, String], default: undefined },
})

const open = defineModel('open', { default: false })
const emit = defineEmits(['saved'])

const formRef = ref(null)
const submitting = ref(false)
const loadingDetail = ref(false)
const countryOptions = ref([])

// 表单口径：单价一律「元 / 美元」（UI 稿 ¥ 0.80 /G、$ 0.12 /G），提交时 yuan2fen 转「分」
const form = reactive({
    name: '',
    defaultPriceCny: undefined,
    defaultPriceUsd: undefined,
    exchangeRate: undefined,
    countryPrice: [],
})

const isEdit = computed(() => props.configId !== undefined && props.configId !== null && props.configId !== '')

const rules = {
    name: [
        { required: true, message: '请输入规则名称', trigger: 'blur' },
        { max: 64, message: '规则名称不能超过 64 个字符', trigger: 'blur' },
    ],
    defaultPriceCny: [
        { required: true, message: '请输入国内单价', trigger: 'change' },
        { type: 'number', min: 0, message: '国内单价需不小于 0（元/G）', trigger: 'change' },
    ],
    defaultPriceUsd: [
        { required: true, message: '请输入海外默认单价', trigger: 'change' },
        { type: 'number', min: 0, message: '海外默认单价需不小于 0（美元/G）', trigger: 'change' },
    ],
    // 汇率按后端 decimal(10,4) 口径，最多 4 位小数
    exchangeRate: [
        { required: true, message: '请输入汇率', trigger: 'change' },
        { type: 'number', min: 0.0001, message: '汇率需不小于 0.0001', trigger: 'change' },
    ],
}

// 国家精细价单价必须 > 0：填 0 等于把这个国家的流量免费送出去（误填），后端只校验「≥ 0」拦不住
const countryPriceRules = [
    { required: true, message: '请输入单价', trigger: 'change' },
    {
        validator: (_, v) => (isPositivePrice(v)
            ? Promise.resolve()
            : Promise.reject(new Error('国家精细价需大于 0（美元/G）'))),
        trigger: 'change',
    },
]

// 海外默认单价按汇率折算的实时提示（UI 设计 3.1；换算口径见 ../priceUnit.js）
const overseaCnyTip = computed(() => overseaCnyTipText(form.defaultPriceUsd, form.exchangeRate))

// 已被其他行选中的国家在本行置为不可选，避免重复
function countryOptionsFor(index) {
    const used = new Set(
        form.countryPrice
            .filter((item, i) => i !== index)
            .map(item => item.countryCode)
            .filter(Boolean)
    )
    return countryOptions.value.map(option => ({
        ...option,
        // 国内走「国内默认单价」，国家精细价不允许选 CN
        disabled: option.value === 'CN' || used.has(option.value),
    }))
}

async function fetchCountryOptions() {
    if (countryOptions.value.length) return
    try {
        const res = await getRegionAreaList()
        if (res.code === 0) {
            countryOptions.value = (res.data || []).map(item => ({
                label: item.name,
                value: item.code,
            }))
        }
    } catch { /* ignore */ }
}

function resetForm() {
    form.name = ''
    form.defaultPriceCny = undefined
    form.defaultPriceUsd = undefined
    form.exchangeRate = undefined
    form.countryPrice = []
    formRef.value?.clearValidate()
}

async function loadDetail() {
    loadingDetail.value = true
    try {
        const res = await getTrafficChargeConfigDetail(props.configId)
        if (res.code === 0) {
            const data = res.data || {}
            form.name = data.name || ''
            // 后端返回「分」，表单展示「元 / 美元」
            form.defaultPriceCny = fen2yuanInput(data.defaultPriceCny ?? 0)
            form.defaultPriceUsd = fen2yuanInput(data.defaultPriceUsd ?? 0)
            form.exchangeRate = data.exchangeRate === null || data.exchangeRate === undefined || data.exchangeRate === ''
                ? undefined
                : Number(data.exchangeRate)
            form.countryPrice = (data.countryPrice || []).map(item => ({
                countryCode: item.countryCode,
                price: fen2yuanInput(item.price ?? 0),
            }))
        }
    } finally {
        loadingDetail.value = false
    }
}

// 打开抽屉时初始化（禁止只在 onMounted 初始化）
watch(() => open.value, (val) => {
    if (!val) return
    resetForm()
    fetchCountryOptions()
    if (isEdit.value) loadDetail()
})

function addCountryRow() {
    form.countryPrice.push({ countryCode: undefined, price: undefined })
}

function removeCountryRow(index) {
    form.countryPrice.splice(index, 1)
}

async function handleSubmit() {
    try { await formRef.value.validate() } catch { return }

    // 国家不能为空且不能重复（下拉已禁用已选项，提交前再兜底校验）
    const codes = form.countryPrice.map(item => item.countryCode)
    if (codes.some(code => !code)) {
        message.warning('请为每一行国家精细价选择国家')
        return
    }
    if (new Set(codes).size !== codes.length) {
        message.warning('国家精细价存在重复国家，请检查')
        return
    }

    submitting.value = true
    try {
        // 后端契约是「分」：表单的元/美元一律 yuan2fen 换算后提交；currency 固定 USD
        const data = {
            name: form.name,
            defaultPriceCny: yuan2fen(form.defaultPriceCny),
            defaultPriceUsd: yuan2fen(form.defaultPriceUsd),
            exchangeRate: form.exchangeRate,
            countryPrice: form.countryPrice.map(item => ({
                countryCode: item.countryCode,
                price: yuan2fen(item.price),
                currency: 'USD',
            })),
        }
        let res
        if (isEdit.value) {
            data.id = props.configId
            res = await updateTrafficChargeConfig(data)
        } else {
            res = await addTrafficChargeConfig(data)
        }
        if (res.code === 0) {
            message.success(isEdit.value ? '收费配置已更新' : '收费配置已创建')
            open.value = false
            emit('saved')
        }
    } finally {
        submitting.value = false
    }
}
</script>

<template>
    <a-drawer v-model:open="open" :title="isEdit ? '编辑收费配置' : '新建收费配置'" :size="640"
        :mask="{ closable: false }" destroy-on-hidden>
        <a-spin :spinning="loadingDetail">
            <!-- 纵向布局：label 独占一行、字段整宽（对齐 UI 稿） -->
            <a-form ref="formRef" :model="form" :rules="rules" layout="vertical">
                <a-form-item label="规则名称" name="name">
                    <a-input v-model:value="form.name" :maxlength="64" placeholder="如：标准价" />
                </a-form-item>

                <a-form-item label="国内单价（CNY/G）" name="defaultPriceCny">
                    <a-input-number v-model:value="form.defaultPriceCny" :min="0" :precision="2" :controls="false"
                        addon-before="¥" addon-after="/G" class="w-full" />
                    <div class="form-tip">国内设备流量按此单价计费（元/GB）</div>
                </a-form-item>

                <a-form-item label="海外默认单价（USD/G）" name="defaultPriceUsd">
                    <a-input-number v-model:value="form.defaultPriceUsd" :min="0" :precision="2" :controls="false"
                        addon-before="$" addon-after="/G" class="w-full" />
                    <div v-if="overseaCnyTip" class="form-tip nowrap">{{ overseaCnyTip }}</div>
                </a-form-item>

                <a-form-item label="汇率（USD→CNY）" name="exchangeRate">
                    <a-input-number v-model:value="form.exchangeRate" :min="0.0001" :precision="4" :controls="false"
                        addon-before="1 USD =" addon-after="CNY" class="w-full" />
                    <div class="form-tip nowrap">海外流量金额按此汇率折算为 CNY 出账</div>
                </a-form-item>

                <div class="country-section">
                    <div class="country-section__title">国家精细价（可选，覆盖海外默认价）</div>

                    <div v-for="(item, idx) in form.countryPrice" :key="idx" class="country-row">
                        <a-form-item :name="['countryPrice', idx, 'countryCode']"
                            :rules="[{ required: true, message: '请选择国家', trigger: 'change' }]"
                            class="country-row__country">
                            <a-select v-model:value="item.countryCode" show-search allow-clear
                                option-filter-prop="label" placeholder="请选择国家"
                                :options="countryOptionsFor(idx)" class="w-full" />
                        </a-form-item>
                        <a-form-item :name="['countryPrice', idx, 'price']" :rules="countryPriceRules"
                            class="country-row__price">
                            <a-input-number v-model:value="item.price" :min="0.01" :precision="2" :controls="false"
                                addon-before="$" addon-after="/G" class="w-full" />
                        </a-form-item>
                        <a-button type="link" danger class="country-row__del" @click="removeCountryRow(idx)">
                            <template #icon><DeleteOutlined /></template>删除
                        </a-button>
                    </div>

                    <a-button type="dashed" block @click="addCountryRow">
                        <template #icon><PlusOutlined /></template>添加国家精细价
                    </a-button>

                    <div v-if="!form.countryPrice.length" class="form-tip">
                        未配置国家精细价，未覆盖国家将回退使用海外默认单价
                    </div>
                </div>
            </a-form>
        </a-spin>

        <template #footer>
            <div class="flex justify-end gap-8">
                <a-button @click="open = false">
                    <template #icon><CloseOutlined /></template>取消
                </a-button>
                <a-button type="primary" :loading="submitting" @click="handleSubmit">
                    <template #icon><SaveOutlined /></template>保存
                </a-button>
            </div>
        </template>
    </a-drawer>
</template>

<style scoped>
.w-full {
    width: 100%;
}

.form-tip {
    font-size: 12px;
    line-height: 20px;
    color: #8c8c8c;
}

.nowrap {
    white-space: nowrap;
}

/* 国家精细价区块：小标题 + 分隔线 + 动态行（UI 稿） */
.country-section__title {
    padding-bottom: 12px;
    margin-bottom: 20px;
    font-size: 14px;
    font-weight: 600;
    color: #1f2329;
    border-bottom: 1px solid #f0f0f0;
}

.country-row {
    display: flex;
    align-items: flex-start;
    gap: 8px;
    margin-bottom: 12px;
}

.country-row__country {
    flex: 1;
    min-width: 0;
    margin-bottom: 0;
}

.country-row__price {
    flex: 0 0 200px;
    margin-bottom: 0;
}

.country-row__del {
    flex-shrink: 0;
}
</style>
