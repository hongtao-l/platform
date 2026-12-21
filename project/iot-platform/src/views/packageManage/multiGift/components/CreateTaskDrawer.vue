<template>
    <a-drawer v-model:open="open" :size="720" placement="right" :mask="{ closable: false }" destroy-on-hidden
        :styles="{ footer: { display: 'flex', justifyContent: 'flex-end', gap: '8px' } }" @close="handleClose">
        <template #title>
            <span class="text-16 font-600">多设备套餐开通</span>
        </template>

        <a-alert type="warning" show-icon :closable="false" class="mb-16"
            title="创建任务将生成 1 个 0 元支付订单，后续每台设备开通成功时扣除对应套餐底价，请确保用户归属企业余额充足。" />

        <a-form layout="vertical" :model="form">
            <a-form-item label="用户UID" required>
                <a-input v-model:value="form.identity" placeholder="请输入用户UID" allow-clear
                    @press-enter="handleValidateUser" />
            </a-form-item>

            <a-form-item>
                <a-button type="primary" :loading="validating" @click="handleValidateUser">
                    <template #icon><SafetyCertificateOutlined /></template>校验用户
                </a-button>
                <div v-if="userResult" class="mt-12">
                    <a-alert v-if="userResult.valid" type="success" show-icon :closable="false">
                        <template #title>
                            UID：{{ userResult.uid || '-' }}｜账号：{{ userResult.account || '-' }}｜区域：{{
                                REGION[userResult.region] || '未知' }}
                        </template>
                        <template #description>
                            <span v-if="userResult.companyName || userResult.companyId">
                                UID归属企业：{{ userResult.companyName || '-' }}（{{ userResult.companyId }}）
                            </span>
                        </template>
                    </a-alert>
                    <a-alert v-else type="error" show-icon :closable="false"
                        :title="userResult.reason || '用户校验未通过'" />
                </div>
            </a-form-item>

            <a-form-item v-if="isPlatform" label="套餐来源" required>
                <a-radio-group v-model:value="form.packageSource">
                    <a-radio :value="1">平台套餐</a-radio>
                    <a-radio :value="2">企业套餐</a-radio>
                </a-radio-group>
            </a-form-item>

            <a-form-item v-if="needCompany" label="套餐企业" required>
                <CompanySelect v-model="form.packageCompanyId" :include-self="false" />
                <div class="text-gray-400 text-12 mt-4">平台自身不可作为套餐企业</div>
            </a-form-item>

            <a-form-item label="多设备套餐" required>
                <a-select v-model:value="form.packageId" show-search allow-clear style="width: 100%"
                    :loading="packagesLoading" :disabled="needCompany && !form.packageCompanyId"
                    :placeholder="needCompany && !form.packageCompanyId ? '请先选择套餐企业' : '请选择多设备套餐'"
                    :options="packageOptions" :filter-option="filterPackage" option-filter-prop="label"
                    :not-found-content="packageEmptyText" />
            </a-form-item>

            <a-card v-if="selectedPackage" variant="borderless" class="mb-16 package-card">
                <a-descriptions :column="2" size="small">
                    <a-descriptions-item label="应用方向">设备</a-descriptions-item>
                    <a-descriptions-item label="可绑定设备数">{{ selectedPackage.deviceNum }} 台</a-descriptions-item>
                    <a-descriptions-item label="服务类型">{{ selectedPackage.serviceName || '-' }}</a-descriptions-item>
                    <a-descriptions-item label="服务时长">
                        {{ selectedPackage.serviceDuration }}{{ DURATION_UNIT[selectedPackage.serviceDurationUnit] || '' }}
                    </a-descriptions-item>
                    <a-descriptions-item label="单台底价">
                        ¥{{ formatCents(selectedPackage.basePriceCny) }} / ${{ formatCents(selectedPackage.basePriceUsd) }}
                    </a-descriptions-item>
                    <a-descriptions-item label="任务上限">{{ selectedPackage.deviceNum }} 台</a-descriptions-item>
                </a-descriptions>
            </a-card>

            <a-form-item label="备注">
                <a-textarea v-model:value="form.remark" :rows="4" :maxlength="200" show-count
                    placeholder="请输入备注，最多200字" />
            </a-form-item>
        </a-form>

        <template #footer>
            <a-button @click="handleClose">
                <template #icon><CloseOutlined /></template>取消
            </a-button>
            <a-button type="primary" :loading="submitting" :disabled="!canSubmit" @click="handleSubmit">
                <template #icon><CheckOutlined /></template>确认创建
            </a-button>
        </template>
    </a-drawer>
</template>

<script setup>
import { computed, reactive, ref, watch } from 'vue'
import { App } from 'antdv-next'
import { CloseOutlined, CheckOutlined, SafetyCertificateOutlined } from '@antdv-next/icons'
import CompanySelect from '@/components/searchSelect/companySelect.vue'
import { useAppStore } from '@/stores/app.js'
import { validateMultiGiftUser, getMultiGiftPackages, addMultiGiftTask } from '@/api/packages/multiGift.js'
import { REGION, DURATION_UNIT, formatCents } from './statusMaps.js'

const { message } = App.useApp()
const open = defineModel('open', { default: false })
const emit = defineEmits(['success'])

const appStore = useAppStore()
const isPlatform = computed(() => appStore.isPlatform)

const validating = ref(false)
const submitting = ref(false)
const packagesLoading = ref(false)
const userResult = ref(null)
const packageOptions = ref([])

const form = reactive({
    identity: '',
    packageSource: 1,
    packageCompanyId: '',
    packageId: '',
    remark: '',
})

// 平台视角选择「企业套餐」时才需要选择套餐企业；平台套餐固定 company_id=0
const needCompany = computed(() => isPlatform.value && form.packageSource === 2)

const packageEmptyText = computed(() => {
    if (needCompany.value && !form.packageCompanyId) return ''
    if (isPlatform.value && form.packageSource === 1) return '平台暂未配置支持多设备的套餐'
    return '该企业暂未配置支持多设备的套餐'
})

const selectedPackage = computed(() =>
    packageOptions.value.find((item) => item.value === form.packageId) || null
)

const canSubmit = computed(() => {
    if (!userResult.value?.valid) return false
    if (needCompany.value && (!form.packageCompanyId || form.packageCompanyId === '0')) return false
    if (!form.packageId) return false
    return true
})

function filterPackage(input, option) {
    return (option.label || '').toLowerCase().includes((input || '').toLowerCase())
}

watch(open, (visible) => {
    if (visible) init()
})

watch(() => form.identity, () => {
    userResult.value = null
})

let initializing = false

watch(() => form.packageSource, () => {
    if (initializing) return
    resetPackages()
    if (!isPlatform.value) return
    if (form.packageSource === 2) {
        if (form.packageCompanyId) loadPackages()
    } else {
        loadPackages()
    }
}, { flush: 'sync' })

watch(() => form.packageCompanyId, () => {
    if (initializing || !needCompany.value) return
    resetPackages()
    if (form.packageCompanyId) loadPackages()
}, { flush: 'sync' })

function resetPackages() {
    form.packageId = ''
    packageOptions.value = []
}

function init() {
    initializing = true
    form.identity = ''
    form.packageSource = isPlatform.value ? 1 : 2
    form.packageCompanyId = isPlatform.value ? '' : (appStore.companyId || '')
    form.packageId = ''
    form.remark = ''
    userResult.value = null
    packageOptions.value = []
    initializing = false
    loadPackages()
}

async function loadPackages() {
    if (needCompany.value && !form.packageCompanyId) return
    packagesLoading.value = true
    try {
        const params = {}
        if (isPlatform.value) params.packageSource = form.packageSource
        if (needCompany.value) params.companyId = form.packageCompanyId
        const res = await getMultiGiftPackages(params)
        if (res.code === 0) {
            packageOptions.value = (res.data?.list || []).map((item) => ({
                value: item.packageId,
                label: `${item.name} —— 可绑定 ${item.deviceNum} 台设备`,
                ...item,
            }))
        }
    } catch {
        /* 拦截器已提示 */
    } finally {
        packagesLoading.value = false
    }
}

function identityPayload() {
    return {
        identityType: 1,
        identity: form.identity.trim(),
        countryCode: '',
    }
}

function validateIdentityInput() {
    const { identity } = identityPayload()
    if (!identity) {
        message.warning('请输入用户UID')
        return false
    }
    return true
}

async function handleValidateUser() {
    if (!validateIdentityInput()) return
    validating.value = true
    try {
        const payload = identityPayload()
        const res = await validateMultiGiftUser({
            ...payload,
            companyId: isPlatform.value ? undefined : appStore.companyId,
        })
        if (res.code === 0) {
            userResult.value = res.data || {}
            if (!userResult.value.valid) {
                message.error(userResult.value.reason || '用户校验未通过')
            }
        }
    } catch {
        /* 拦截器已提示 */
    } finally {
        validating.value = false
    }
}

async function handleSubmit() {
    if (!validateIdentityInput()) return
    if (!userResult.value?.valid) {
        message.warning('请先校验用户')
        return
    }
    if (needCompany.value && (!form.packageCompanyId || form.packageCompanyId === '0')) {
        message.warning('请选择套餐企业')
        return
    }
    if (!form.packageId) {
        message.warning('请选择多设备套餐')
        return
    }

    submitting.value = true
    try {
        const payload = identityPayload()
        const res = await addMultiGiftTask({
            ...payload,
            uid: userResult.value.uid,
            account: userResult.value.account,
            zone: userResult.value.zone,
            packageSource: isPlatform.value ? form.packageSource : undefined,
            packageCompanyId: needCompany.value ? form.packageCompanyId : undefined,
            packageId: form.packageId,
            remark: form.remark,
        })
        if (res.code === 0) {
            message.success('任务创建成功，已生成 0 元支付订单')
            open.value = false
            emit('success')
        }
    } catch {
        /* 拦截器已提示 */
    } finally {
        submitting.value = false
    }
}

function handleClose() {
    open.value = false
}
</script>

<style scoped>
.package-card {
    background: #f7f8fa;
}

.package-card :deep(.ant-descriptions-item-label) {
    color: #8c8c8c;
}
</style>
