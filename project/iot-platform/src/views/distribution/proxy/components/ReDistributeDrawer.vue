<script setup>
import { ref, watch, computed, h } from 'vue'
import { App } from 'antdv-next'
import { DownloadOutlined, CheckOutlined, CloseOutlined } from '@antdv-next/icons'
import companyDoubleCascader from '@/components/searchSelect/companyDoubleCascader.vue'
import uploadDragOnceFile from '@/components/upload/uploadDragOnceFile.vue'
import { useAppStore } from '@/stores/app.js'
import { createReDistribution, exportAvailableDevices } from '@/api/distribution/proxy.js'

const { message, modal } = App.useApp()
const appStore = useAppStore()

const props = defineProps({
    /** 上级分销行数据 */
    row: { type: Object, default: null },
    /** 平台管理账号所选企业；企业账号为空 */
    parentCompanyId: { type: String, default: '' },
})

const visible = defineModel({ type: Boolean, default: false })
const emit = defineEmits(['success'])

const drawerTitle = computed(() => {
    const batchNo = props.row?.distributionBatchNo
    return batchNo ? `再分销 - ${batchNo}` : '再分销'
})

const formRef = ref()
const submitting = ref(false)
const form = ref({
    reDistributionType: 1,
    licenseFile: '',
    subCompanyId: '',
    subCompanyType: null,
})

const rules = computed(() => ({
    licenseFile: form.value.reDistributionType === 2
        ? [{ required: true, message: '请上传License文件', trigger: 'change' }]
        : [],
    subCompanyId: [{ required: true, message: '请选择分销下级', trigger: 'change' }],
}))

function resetForm() {
    form.value = {
        reDistributionType: 1,
        licenseFile: '',
        subCompanyId: '',
        subCompanyType: null,
    }
    formRef.value?.clearValidate()
}

// ── 下载可再分销设备 ──
const downloading = ref(false)

async function handleDownloadAvailable() {
    if (!props.row?.id) return
    downloading.value = true
    try {
        const res = await exportAvailableDevices(props.row.id)
        window.open(res.data)
    } catch {
        // handled by request interceptor
    } finally {
        downloading.value = false
    }
}

// ── 提交 ──
async function handleSubmit() {
    await formRef.value.validate()
    submitting.value = true
    try {
        const data = {
            distributionType: 1,
            reDistributionType: form.value.reDistributionType,
            parentCompanyId: props.parentCompanyId || appStore.companyId,
            parentDistributionId: props.row.id,
            subCompanyId: form.value.subCompanyId,
            productId: props.row.productId,
            ...(form.value.reDistributionType === 2 ? { licenseFile: form.value.licenseFile } : {}),
        }
        const res = await createReDistribution(data)
        if (res.code === 0) {
            const { invalidLicenses } = res.data || {}
            const hasInvalid = Array.isArray(invalidLicenses) && invalidLicenses.filter(Boolean).length > 0

            if (hasInvalid) {
                const items = invalidLicenses.filter(Boolean)
                const MAX_SHOW = 10
                const showList = items.slice(0, MAX_SHOW).join('、')
                const suffix = items.length > MAX_SHOW ? '...' : ''

                modal.warning({
                    title: '不可再分销设备',
                    content: h('div', [
                        h('p', { style: { marginBottom: '12px', color: '#606266' } },
                            `存在 ${items.length} 台设备（License）不可再分销。`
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

            message.success('再分销成功')
            emit('success')
            visible.value = false
        }
    } finally {
        submitting.value = false
    }
}

watch(visible, (val) => {
    if (val) resetForm()
})
</script>

<template>
    <a-drawer v-model:open="visible" :title="drawerTitle" :size="720" destroy-on-hidden>
        <template v-if="row">
            <!-- 来源批次信息提示 -->
            <a-alert type="success" :closable="false" class="mb-14">
                <template #title>
                    <span>来源批次：<strong>{{ row.distributionBatchNo || '—' }}</strong>，上级分销设备：<strong>{{
                            row.totalLicenseLimit ?? 0 }}</strong> 台，当前可分销设备：<strong class="color-#52c41a">{{
                                row.availableLicenseCount ?? 0 }}</strong> 台</span>
                </template>
            </a-alert>

            <!-- 下载可再分销设备 -->
            <a-button class="mb-16" @click="handleDownloadAvailable" :loading="downloading">
                <template #icon><DownloadOutlined /></template>下载可再分销设备
            </a-button>

            <a-form ref="formRef" :model="form" :rules="rules" layout="vertical">
                <!-- 分配方式 -->
                <a-form-item label="分配方式">
                    <a-radio-group v-model:value="form.reDistributionType" :options="[
                        { value: 1, label: '当前所有设备' },
                        { value: 2, label: '自定义导入' },
                    ]" />
                </a-form-item>
                <a-alert type="success" :closable="false" class="mb-14" v-if="form.reDistributionType === 1"
                    :title="`当前可分销设备：${row.availableLicenseCount ?? 0} 台`" />
                <!-- 导入再分销设备 -->
                <a-form-item v-if="form.reDistributionType === 2" label="导入再分销设备（License）" name="licenseFile">
                    <div class="w-full">
                        <uploadDragOnceFile v-model="form.licenseFile" accept=".xlsx,.xls"
                            label="点击或拖拽License文件上传" hint="支持 xlsx/xls 格式，单次最多5000条" />
                        <div class="text-12 color-#999 mt-8">
                            仅可选择该批次中尚未再分销的设备，单次最多5000个License。
                        </div>
                    </div>
                </a-form-item>

                <!-- 分销下级 -->
                <a-form-item label="分销下级" name="subCompanyId">
                    <companyDoubleCascader v-model="form.subCompanyId" v-model:company-type="form.subCompanyType"
                        :company-id="props.parentCompanyId || appStore.companyId" placeholder="请选择分销下级" class="w-full" />
                </a-form-item>
            </a-form>
        </template>

        <template #footer>
            <div class="flex justify-end gap-8">
                <a-button @click="visible = false"><template #icon><CloseOutlined /></template>取消</a-button>
                <a-button type="primary" :loading="submitting" @click="handleSubmit"><template #icon><CheckOutlined /></template>确认再分销</a-button>
            </div>
        </template>
    </a-drawer>
</template>
