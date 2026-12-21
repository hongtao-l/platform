<script setup>
import { ref, watch, computed, h } from 'vue'
import { App } from 'antdv-next'
import { DownloadOutlined, CheckOutlined, CloseOutlined } from '@antdv-next/icons'
import productSelect from '@/components/select/productSelect.vue'
import companyDoubleCascader from '@/components/select/companyDoubleCascader.vue'
import uploadDragOnceFile from '@/components/upload/uploadDragOnceFile.vue'
import ProduceOrderSelect from './ProduceOrderSelect.vue'
import { createDistribution } from '@/api/distribution/my.js'
import { useAppStore } from '@/stores/app.js'

const { message, modal } = App.useApp()
const appStore = useAppStore()

const visible = defineModel({ type: Boolean, default: false })
const props = defineProps({
    // 平台管理账号所选企业；企业账号为空（后端强制上下文企业）
    parentCompanyId: { type: String, default: '' },
    // 平台管理账号所选企业名称（仅展示用）
    parentCompanyName: { type: String, default: '' },
})
const emit = defineEmits(['success'])

const isPlatform = computed(() => appStore.isPlatform)
const effectiveParentCompanyId = computed(() => props.parentCompanyId || appStore.companyId)

// ── 表单 ──
const formRef = ref()
const submitting = ref(false)
const form = ref({
    distributionType: 2,
    productId: '',
    produceOrderId: '',
    licenseFile: '',
    subCompanyId: '',
    subCompanyType: null,
})

const rules = {
    productId: [{ required: true, message: '请选择产品', trigger: 'change' }],
    produceOrderId: [{ required: true, message: '请选择生产批次', trigger: 'change' }],
    licenseFile: [{ required: true, message: '请上传License文件', trigger: 'change' }],
    subCompanyId: [{ required: true, message: '请选择分销下级', trigger: 'change' }],
}

// ── 选中的产品信息 ──
const selectedProduct = ref(null)

function handleProductChange(value, product) {
    selectedProduct.value = product || null
    form.value.produceOrderId = ''
    selectedOrder.value = null
}

// ── 选中的工单信息 ──
const selectedOrder = ref(null)

function handleOrderChange(val, order) {
    selectedOrder.value = JSON.parse(JSON.stringify(order))
}

// ── 分销方式切换时清空 ──
watch(() => form.value.distributionType, () => {
    form.value.productId = ''
    form.value.produceOrderId = ''
    form.value.licenseFile = ''
    selectedProduct.value = null
    selectedOrder.value = null
})

// ── 下载导入模板 ──
function downloadTemplate() {
    window.open('/license模版.xlsx')
}

// ── 重置 ──
function resetForm() {
    form.value = {
        distributionType: 2,
        productId: '',
        produceOrderId: '',
        licenseFile: '',
        subCompanyId: '',
        subCompanyType: null,
    }
    selectedProduct.value = null
    selectedOrder.value = null
    formRef.value?.clearValidate()
}

// ── 提交 ──
async function handleSubmit() {
    await formRef.value.validate()
    submitting.value = true
    try {
        const data = {
            distributionType: form.value.distributionType,
            parentCompanyId: effectiveParentCompanyId.value,
            subCompanyId: form.value.subCompanyId,
            productId: form.value.productId,
        }
        if (form.value.distributionType === 2) {
            data.produceOrderId = form.value.produceOrderId
        }
        if (form.value.distributionType === 1) {
            data.licenseFile = form.value.licenseFile
        }
        const res = await createDistribution(data)
        if (res.code === 0) {
            const { duplicateLicenses, invalidLicenses, transferredLicenses } = res.data || {}
            const hasDuplicate = Array.isArray(duplicateLicenses) && duplicateLicenses.filter(Boolean).length > 0
            const hasInvalid = Array.isArray(invalidLicenses) && invalidLicenses.filter(Boolean).length > 0
            const hasTransferred = Array.isArray(transferredLicenses) && transferredLicenses.filter(Boolean).length > 0

            if (hasTransferred) {
                const items = transferredLicenses.filter(Boolean)
                const MAX_SHOW = 10
                const showList = items.slice(0, MAX_SHOW).join('、')
                const suffix = items.length > MAX_SHOW ? '...' : ''

                modal.warning({
                    title: '导入报错',
                    content: h('div', [
                        h('p', { style: { marginBottom: '12px', color: '#606266' } },
                            `导入设备中存在 ${items.length} 台设备已被转移到其他企业，无法创建分销。`
                        ),
                        h('div', {
                            style: {
                                background: '#fef0f0',
                                border: '1px solid #fde2e2',
                                borderRadius: '6px',
                                padding: '12px 16px',
                                color: '#f56c6c',
                                fontSize: '13px',
                                lineHeight: '1.8',
                                wordBreak: 'break-all',
                                maxHeight: '160px',
                                overflowY: 'auto',
                            }
                        }, `${showList}${suffix}`),
                    ]),
                    okText: '我知道了',
                    closable: true,
                    maskClosable: true,
                })
                return
            }

            if (hasDuplicate) {
                const items = duplicateLicenses.filter(Boolean)
                const MAX_SHOW = 10
                const showList = items.slice(0, MAX_SHOW).join('、')
                const suffix = items.length > MAX_SHOW ? '...' : ''

                modal.warning({
                    title: '已分销设备',
                    content: h('div', [
                        h('p', { style: { marginBottom: '12px', color: '#606266' } },
                            `导入的设备中有 ${items.length} 台已被分销，无法重复分销。`
                        ),
                        h('div', {
                            style: {
                                background: '#fef0f0',
                                border: '1px solid #fde2e2',
                                borderRadius: '6px',
                                padding: '12px 16px',
                                color: '#f56c6c',
                                fontSize: '13px',
                                lineHeight: '1.8',
                                wordBreak: 'break-all',
                                maxHeight: '160px',
                                overflowY: 'auto',
                            }
                        }, `${showList}${suffix}`),
                    ]),
                    okText: '我知道了',
                    closable: true,
                    maskClosable: true,
                })
                return
            }

            if (hasInvalid) {
                const items = invalidLicenses.filter(Boolean)
                const MAX_SHOW = 10
                const showList = items.slice(0, MAX_SHOW).join('、')
                const suffix = items.length > MAX_SHOW ? '...' : ''

                modal.warning({
                    title: '非产品下设备',
                    content: h('div', [
                        h('p', { style: { marginBottom: '12px', color: '#606266' } },
                            `导入的设备中有 ${items.length} 台不属于已选产品，请检查后重新上传。`
                        ),
                        h('div', {
                            style: {
                                background: '#fef0f0',
                                border: '1px solid #fde2e2',
                                borderRadius: '6px',
                                padding: '12px 16px',
                                color: '#f56c6c',
                                fontSize: '13px',
                                lineHeight: '1.8',
                                wordBreak: 'break-all',
                                maxHeight: '160px',
                                overflowY: 'auto',
                            }
                        }, `${showList}${suffix}`),
                    ]),
                    okText: '我知道了',
                    closable: true,
                    maskClosable: true,
                })
                return
            }

            message.success('分销创建成功')
            emit('success')
            visible.value = false
        }
    } finally {
        submitting.value = false
    }
}

// 打开时重置
watch(visible, (val) => {
    if (val) resetForm()
})
</script>

<template>
    <a-drawer v-model:open="visible" title="发起设备分销" :size="800" destroy-on-hidden>
        <a-form ref="formRef" :model="form" :rules="rules" layout="vertical" class="pr-20">
            <!-- 分销方式 -->
            <a-form-item label="分销方式">
                <a-radio-group v-model:value="form.distributionType" option-type="button" :options="[
                    { value: 2, label: '按生产批次' },
                    { value: 1, label: '指定设备' },
                ]" />
            </a-form-item>

            <!-- 平台账号：设备企业（只读展示，不可修改） -->
            <a-form-item v-if="isPlatform" label="设备企业">
                <div class="flex items-center gap-8">
                    <span class="font-600 color-#303133">{{ parentCompanyName || '—' }}</span>
                    <span class="text-12 color-#999">企业ID: {{ effectiveParentCompanyId || '—' }}</span>
                </div>
            </a-form-item>

            <!-- 选择产品（两种模式共用，产品范围跟随当前企业） -->
            <a-form-item label="选择产品" name="productId">
                <productSelect v-model="form.productId" :company-id="effectiveParentCompanyId"
                    @change="handleProductChange" />
                <div v-show="selectedProduct" class="text-12 color-#999 mt-4">
                    产品ID: {{ selectedProduct?.productId }}
                </div>
            </a-form-item>

            <!-- ═══ 按生产批次模式 ═══ -->
            <template v-if="form.distributionType === 2">
                <!-- 选择生产批次 -->
                <a-form-item label="选择生产批次" name="produceOrderId">
                    <ProduceOrderSelect v-model="form.produceOrderId" :product-id="form.productId"
                        :company-id="effectiveParentCompanyId" @change="handleOrderChange" />
                    <div v-show="selectedOrder" class="mt-4">
                        <div class="text-12 color-#999">
                            工单ID: {{ selectedOrder?.produceOrderId }}
                        </div>
                        <a-alert v-if="selectedOrder?.licenseCount != null" type="success" :closable="false" class="mt-8"
                            :title="`该生产批次包含设备：${selectedOrder?.licenseCount} 台`" />
                    </div>
                </a-form-item>
            </template>

            <!-- ═══ 指定设备模式 ═══ -->
            <template v-if="form.distributionType === 1">
                <a-form-item label="导入分销设备（License）" name="licenseFile">
                    <div class="w-full">
                        <uploadDragOnceFile v-model="form.licenseFile" accept=".xlsx,.xls" label="点击或拖拽License文件上传"
                            hint="支持 xlsx/xls 格式，单次最多5000条" />
                        <div class="mt-8">
                            <a-button type="link" size="small" style="padding-left: 0" @click="downloadTemplate">
                                <template #icon>
                                    <DownloadOutlined />
                                </template>下载导入模板
                            </a-button>
                            <div class="text-12 color-#999 mt-4">
                                一个License只能分销给一个企业，已分销的将无法再分销。单次最多导入5000个License。
                            </div>
                        </div>
                    </div>
                </a-form-item>
            </template>

            <!-- 分销下级 -->
            <a-form-item label="分销下级" name="subCompanyId">
                <companyDoubleCascader v-model="form.subCompanyId" v-model:company-type="form.subCompanyType"
                    :company-id="effectiveParentCompanyId" placeholder="请选择分销下级" class="w-full" />
            </a-form-item>
        </a-form>

        <template #footer>
            <div class="flex justify-end gap-8">
                <a-button @click="visible = false"><template #icon><CloseOutlined /></template>取消</a-button>
                <a-button type="primary" :loading="submitting" @click="handleSubmit"><template #icon><CheckOutlined /></template>确认分销</a-button>
            </div>
        </template>
    </a-drawer>
</template>
