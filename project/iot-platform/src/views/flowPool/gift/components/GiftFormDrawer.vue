<script setup>
import { computed, nextTick, reactive, ref, watch } from 'vue'
import { App } from 'antdv-next'
import { CloseOutlined, CheckOutlined } from '@antdv-next/icons'
import { useAppStore } from '@/stores/app.js'
import { getMerchantOptions } from '@/api/flowPool/package.js'
import { createGift, getGiftCompanies, getGiftPackageOptions } from '@/api/flowPool/gift.js'
import { PACKAGE_TYPE, VALIDITY_UNIT } from '../../constants.js'

const visible = defineModel('open', { default: false })
const emit = defineEmits(['success'])

const { message } = App.useApp()
const appStore = useAppStore()
const isPlatform = computed(() => appStore.isPlatform)

const formRef = ref()
const submitting = ref(false)

const companyMode = ref('platform')
const companies = ref([])
const selectedCompanyId = ref(undefined)

const merchants = ref([])
const packages = ref([])

const form = reactive({
    iccid: '',
    merchantConfigId: undefined,
    categoryId: undefined,
    status: 1,
    packageId: undefined,
    reason: '',
})

const rules = {
    iccid: [{ required: true, message: '请输入 ICCID', trigger: 'blur' }],
    merchantConfigId: [{ required: true, message: '请选择卡商', trigger: 'change' }],
    categoryId: [{ required: true, message: '请选择套餐分类', trigger: 'change' }],
    packageId: [{ required: true, message: '请选择套餐', trigger: 'change' }],
    reason: [{ required: true, message: '请填写赠送原因', trigger: 'blur' }],
}

const targetCompanyId = computed(() => {
    if (!isPlatform.value) return appStore.companyId
    return companyMode.value === 'enterprise' ? selectedCompanyId.value : '0'
})

const enterpriseOptions = computed(() =>
    companies.value
        .filter((item) => !item.isPlatform)
        .map((item) => ({
            label: `${item.companyName}（${item.companyId}）`,
            value: item.companyId,
        })),
)

const enterpriseId = computed(() => {
    if (companyMode.value !== 'enterprise' || !selectedCompanyId.value) return ''
    return selectedCompanyId.value
})

const merchantOptions = computed(() =>
    merchants.value.map((item) => ({
        label: item.poolName ? `${item.merchantName}（${item.poolName}）` : item.merchantName,
        value: item.id,
    })),
)

const categoryOptions = computed(() => {
    const map = new Map()
    for (const item of packages.value) {
        const id = Number(item.categoryId) || 0
        if (!map.has(id)) {
            map.set(id, { label: item.categoryName || '未分类', value: id })
        }
    }
    return Array.from(map.values())
})

const statusOptions = [
    { label: '已上架', value: 1 },
    { label: '已下架', value: 2 },
]

const filteredPackages = computed(() => {
    if (form.categoryId === undefined || form.categoryId === null) return []
    const categoryId = Number(form.categoryId)
    const status = Number(form.status)
    return packages.value.filter(
        (item) => (Number(item.categoryId) || 0) === categoryId && Number(item.status) === status,
    )
})

const packageOptions = computed(() =>
    filteredPackages.value.map((item) => {
        const unit = VALIDITY_UNIT[item.validityUnit] || ''
        const validity = `${item.validityValue}${unit}`
        let label
        if (Number(item.packageType) === 2) {
            label = `${item.packageName}（${PACKAGE_TYPE[2]}·有效期 ${validity}）`
        } else {
            label = `${item.packageName}（${item.quotaGb}G·有效期 ${validity}）`
        }
        if (Number(item.status) === 2) label += '（已下架）'
        return { label, value: item.id }
    }),
)

function resetForm() {
    form.iccid = ''
    form.merchantConfigId = undefined
    form.categoryId = undefined
    form.status = 1
    form.packageId = undefined
    form.reason = ''
    merchants.value = []
    packages.value = []
}

async function loadCompanies() {
    if (!isPlatform.value) return
    const res = await getGiftCompanies()
    if (res.code === 0) {
        companies.value = res.data?.list || []
    }
}

async function loadMerchants() {
    const companyId = targetCompanyId.value
    form.merchantConfigId = undefined
    form.categoryId = undefined
    form.packageId = undefined
    merchants.value = []
    packages.value = []
    if (companyId === undefined || companyId === null || companyId === '') return
    const res = await getMerchantOptions({ companyId })
    if (res.code !== 0) return
    merchants.value = res.data?.list || []
    if (merchants.value.length) {
        form.merchantConfigId = merchants.value[0].id
        await loadPackages()
    }
}

async function loadPackages() {
    form.categoryId = undefined
    form.packageId = undefined
    packages.value = []
    if (!form.merchantConfigId) return
    const res = await getGiftPackageOptions({
        companyId: targetCompanyId.value,
        merchantConfigId: form.merchantConfigId,
    })
    if (res.code !== 0) return
    packages.value = res.data?.list || []
}

function handleMerchantChange() {
    loadPackages()
}

function handleCategoryChange() {
    form.packageId = undefined
}

function handleStatusChange() {
    form.packageId = undefined
}

async function onOpen() {
    resetForm()
    companyMode.value = 'platform'
    selectedCompanyId.value = undefined
    nextTick(() => formRef.value?.clearValidate?.())
    if (isPlatform.value) {
        await loadCompanies()
        const firstEnterprise = companies.value.find((item) => !item.isPlatform)
        selectedCompanyId.value = firstEnterprise?.companyId
    }
    await loadMerchants()
}

watch(visible, (val) => {
    if (val) onOpen()
})

watch(selectedCompanyId, () => {
    if (companyMode.value !== 'enterprise') return
    loadMerchants()
})

async function handleSubmit() {
    if (isPlatform.value && companyMode.value === 'enterprise' && !selectedCompanyId.value) {
        message.error('请选择 4G 卡企业')
        return
    }
    try {
        await formRef.value?.validate()
    } catch {
        return
    }
    submitting.value = true
    try {
        const res = await createGift({
            companyId: isPlatform.value ? targetCompanyId.value : undefined,
            iccid: form.iccid,
            merchantConfigId: form.merchantConfigId,
            packageId: form.packageId,
            reason: form.reason,
        })
        if (res.code === 0) {
            message.success('赠送成功')
            visible.value = false
            emit('success')
        }
    } finally {
        submitting.value = false
    }
}
</script>

<template>
    <a-drawer v-model:open="visible" title="赠送套餐" :size="560" destroy-on-hidden>
        <a-form ref="formRef" :model="form" :rules="rules" layout="vertical">
            <template v-if="isPlatform">
                <a-form-item label="4G卡企业">
                    <a-radio-group v-model:value="companyMode" @change="loadMerchants">
                        <a-radio value="platform">平台</a-radio>
                        <a-radio value="enterprise">企业</a-radio>
                    </a-radio-group>
                </a-form-item>
                <a-form-item v-if="companyMode === 'enterprise'" label="选择企业">
                    <a-select v-model:value="selectedCompanyId" :options="enterpriseOptions" show-search
                        option-filter-prop="label" placeholder="请选择企业（可搜索企业名称/ID）"
                        :style="{ width: '100%' }" />
                    <div v-if="enterpriseId" class="company-id">企业 ID：{{ enterpriseId }}</div>
                </a-form-item>
            </template>

            <a-form-item label="ICCID" name="iccid">
                <a-input v-model:value="form.iccid" placeholder="请输入 ICCID" allow-clear />
            </a-form-item>

            <a-form-item label="选择卡商" name="merchantConfigId">
                <a-select v-model:value="form.merchantConfigId" :options="merchantOptions"
                    placeholder="请选择卡商" :style="{ width: '100%' }" @change="handleMerchantChange" />
            </a-form-item>

            <a-form-item label="套餐分类" name="categoryId">
                <a-select v-model:value="form.categoryId" :options="categoryOptions" placeholder="请选择套餐分类"
                    :style="{ width: '100%' }" @change="handleCategoryChange" />
            </a-form-item>

            <a-form-item label="上架状态">
                <a-select v-model:value="form.status" :options="statusOptions" :style="{ width: '100%' }"
                    @change="handleStatusChange" />
            </a-form-item>

            <a-form-item label="选择套餐" name="packageId">
                <a-select v-model:value="form.packageId" :options="packageOptions" show-search
                    option-filter-prop="label"
                    :placeholder="form.categoryId === undefined ? '请先选择套餐分类' : '请选择套餐'"
                    :disabled="form.categoryId === undefined" :style="{ width: '100%' }" />
            </a-form-item>

            <a-form-item label="赠送原因" name="reason">
                <a-textarea v-model:value="form.reason" :rows="3" :maxlength="500" show-count
                    placeholder="请填写赠送原因" />
            </a-form-item>
        </a-form>

        <template #footer>
            <div class="flex justify-end">
                <a-button @click="visible = false">
                    <template #icon><CloseOutlined /></template>取消
                </a-button>
                <a-button type="primary" class="ml-8" :loading="submitting" @click="handleSubmit">
                    <template #icon><CheckOutlined /></template>确定赠送
                </a-button>
            </div>
        </template>
    </a-drawer>
</template>

<style scoped>
.company-id {
    margin-top: 6px;
    font-size: 12px;
    color: #909399;
}

.ml-8 {
    margin-left: 8px;
}
</style>
