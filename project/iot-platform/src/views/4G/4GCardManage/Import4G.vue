<template>
    <a-drawer v-model:open="visible" title="导入4G卡" :size="600" :mask="{ closable: false }" destroy-on-hidden>
        <a-form ref="formRef" :model="form" :rules="rules" :label-col="{ flex: '120px' }">
            <a-form-item label="4G卡商:" name="merchantConfigId">
                <a-select v-model:value="form.merchantConfigId" placeholder="请选择" allow-clear show-search style="width: 100%"
                    :options="merchantOptionList" :option-filter-prop="['label', 'value']">
                    <template #optionRender="{ option }">
                        <span>{{ option.data?.label ?? option.label }}</span>
                        <a-tag v-if="Number(option.data?.poolId) > 0" color="blue" class="ml-8">{{ formatPoolTag(option.data?.poolName) }}</a-tag>
                    </template>
                    <template #labelRender="{ value: val }">
                        <template v-if="val">
                            <span>{{ selectedMerchantOption?.label }}</span>
                            <a-tag v-if="selectedMerchantOption?.poolId > 0" color="blue" class="ml-8">{{ formatPoolTag(selectedMerchantOption?.poolName) }}</a-tag>
                        </template>
                    </template>
                </a-select>
            </a-form-item>

            <a-form-item label="运营商:" name="operator">
                <a-select v-model:value="form.operator" placeholder="请选择" allow-clear style="width: 100%"
                    :options="operatorOptions" />
            </a-form-item>

            <a-form-item label="用途:" name="usageType">
                <a-radio-group v-model:value="form.usageType" :options="usageTypeOptions" />
            </a-form-item>

            <!-- 初始流量额度：仅自用且卡商已对接流量池 -->
            <template v-if="showQuotaConfig">
                <a-form-item label="初始流量额度:" name="initialQuotaType">
                    <a-radio-group v-model:value="form.initialQuotaType" :options="quotaTypeOptions" />
                </a-form-item>

                <template v-if="form.initialQuotaType === 2">
                    <a-form-item label="额度(G):" name="initialQuotaGb">
                        <a-input-number v-model:value="form.initialQuotaGb" :min="1" :precision="0"
                            placeholder="请输入初始流量额度" style="width: 100%" />
                    </a-form-item>

                    <a-form-item label="周期循环:" name="quotaCycle">
                        <a-select v-model:value="form.quotaCycle" :options="quotaCycleOptions" style="width: 100%" />
                    </a-form-item>
                </template>
            </template>

            <!-- 自用流量卡 -->
            <template v-if="form.usageType === 1">
                <a-form-item label="上传流量卡:" name="importFile">
                    <div class="flex flex-col">
                        <div class="upload-area">
                            <uploadOnceFile v-model="form.importFile" accept=".xlsx,.xls" splicing-domain />
                            <a-button type="link" size="small" class="ml-16 p-0" @click="handleDownloadTemplate"><template #icon><DownloadOutlined /></template>下载模版</a-button>
                        </div>
                        <div class="form-tip">请下载模版后添加导入，单次最大导入5000张</div>
                    </div>
                </a-form-item>
            </template>

            <!-- 调拨流量卡 -->
            <template v-if="form.usageType === 2">
                <a-form-item label="上传流量卡:" name="importFile">
                    <div class="flex flex-col">
                        <div class="upload-area">
                            <uploadOnceFile v-model="form.importFile" accept=".xlsx,.xls" splicing-domain />
                            <a-button type="link" size="small" class="ml-16 p-0" @click="handleDownloadTemplate"><template #icon><DownloadOutlined /></template>下载模版</a-button>
                        </div>
                        <div class="form-tip">请下载模版后添加导入，单次最大导入5000张</div>
                    </div>
                </a-form-item>

                <a-form-item label="调入企业:" name="transferToCompanyId">
                    <a-input v-model:value="form.transferToCompanyId" placeholder="请输入对方企业ID" allow-clear>
                        <template #addonAfter>
                            <a-button type="link" size="small" :loading="searchLoading" @click="handleSearchEnterprise"><template #icon><SearchOutlined /></template>搜索</a-button>
                        </template>
                    </a-input>
                </a-form-item>

                <a-form-item label="备注信息:">
                    <a-textarea v-model:value="form.remark" :rows="4" placeholder="请输入备注" :maxlength="500" show-count />
                </a-form-item>
            </template>
        </a-form>

        <template #footer>
            <div class="drawer-footer">
                <a-button @click="handleClose"><template #icon><CloseOutlined /></template>取消</a-button>
                <a-button type="primary" :loading="loading" @click="handleSubmit"><template #icon><CheckOutlined /></template>确定</a-button>
            </div>
        </template>
    </a-drawer>
</template>

<script setup>
import { ref, reactive, watch, computed } from 'vue'
import { App } from 'antdv-next'
import { DownloadOutlined, SearchOutlined, CheckOutlined, CloseOutlined } from '@antdv-next/icons'
import uploadOnceFile from '@/components/upload/uploadOnceFile.vue'
import { getCompanyInfo } from '@/api/common.js'
import { import4GCard, getCardMerchantOptions } from '@/api/4G/index.js'
import { buildUsageTypeOptions, buildMerchantOptions, formatPoolTag } from './usageTypeOptions.js'

const visible = defineModel('visible', { type: Boolean, default: false })
const emit = defineEmits(['success'])

const { message, modal } = App.useApp()

const formRef = ref()
const loading = ref(false)
const searchLoading = ref(false)
const companyInfo = ref(null)
const merchantOptions = ref([])

const operatorOptions = [
    { label: '移动', value: 1 },
    { label: '联通', value: 2 },
    { label: '电信', value: 3 },
    { label: '国际卡', value: 6 },
]
const quotaTypeOptions = [
    { label: '无限流量', value: 1 },
    { label: '定义额度', value: 2 },
]
const quotaCycleOptions = [
    { label: '每月重置', value: 1 },
    { label: '一次定义（不重复）', value: 2 },
]

const form = reactive({
    merchantConfigId: '',
    operator: '',
    usageType: 1,
    initialQuotaType: 1,
    initialQuotaGb: undefined,
    quotaCycle: 1,
    importFile: '',
    transferToCompanyId: '',
    remark: ''
})

// 当前选中的卡商
const selectedMerchant = computed(() => merchantOptions.value.find(item => item.id === form.merchantConfigId))
// 卡商是否已对接流量池（带池卡商禁用调拨）
const isPoolBoundMerchant = computed(() => Number(selectedMerchant.value?.poolId) > 0)
const usageTypeOptions = computed(() => buildUsageTypeOptions(isPoolBoundMerchant.value))
// 已对接流量池的卡商 + 自用流量卡时才展示初始流量额度配置
const showQuotaConfig = computed(() => form.usageType === 1 && isPoolBoundMerchant.value)

const rules = {
    merchantConfigId: [
        { required: true, message: '请选择4G卡商', trigger: 'change' }
    ],
    usageType: [
        { required: true, message: '请选择用途', trigger: 'change' }
    ],
    operator: [
        { required: true, message: '请选择运营商', trigger: 'change' }
    ],
    initialQuotaGb: [
        {
            validator: (_, value) => {
                if (!showQuotaConfig.value || form.initialQuotaType !== 2) return Promise.resolve()
                if (!value || Number(value) <= 0) return Promise.reject(new Error('请输入初始流量额度'))
                return Promise.resolve()
            },
            trigger: 'change'
        }
    ],
    importFile: [
        { required: true, message: '请上传流量卡文件', trigger: 'change' }
    ],
    transferToCompanyId: [
        { required: true, message: '请输入对方企业ID', trigger: 'blur' }
    ]
}
// 卡商选项（禁用未验签；带流量池的卡商展示「流量池（名称）」标签）
const merchantOptionList = computed(() => buildMerchantOptions(merchantOptions.value))
const selectedMerchantOption = computed(() =>
    merchantOptionList.value.find(item => item.value === form.merchantConfigId)
)
// 重置初始流量额度配置
const resetQuotaConfig = () => {
    form.initialQuotaType = 1
    form.initialQuotaGb = undefined
    form.quotaCycle = 1
}

// 监听用途变化，重置相关字段
watch(() => form.usageType, (newVal) => {
    resetQuotaConfig()
    if (newVal === 1) {
        form.transferToCompanyId = ''
        form.remark = ''
        companyInfo.value = null
    }
})

// 切换卡商时重置初始流量额度配置；带池卡商禁用调拨，已选调拨则回退为自用
watch(() => form.merchantConfigId, () => {
    resetQuotaConfig()
    if (isPoolBoundMerchant.value && form.usageType === 2) {
        form.usageType = 1
    }
})

// 监听抽屉显示状态，加载卡商选项
watch(visible, async (val) => {
    if (val && merchantOptions.value.length === 0) {
        await loadMerchantOptions()
    }
})

// 加载卡商选项（含连表返回的流量池名称）
const loadMerchantOptions = async () => {
    try {
        const res = await getCardMerchantOptions()
        if (res.code === 0) {
            merchantOptions.value = res.data.list
        }
    } catch (error) {
        console.error('加载卡商选项失败:', error)
    }
}

// 查询企业详情
const handleSearchEnterprise = async () => {
    if (!form.transferToCompanyId) {
        message.warning('请输入企业ID')
        return
    }

    searchLoading.value = true
    try {
        const res = await getCompanyInfo(form.transferToCompanyId)

        if (res.code === 0 && res.data) {
            companyInfo.value = {
                companyId: res.data.companyId,
                companyName: res.data.name,
                contactPerson: res.data.contactPerson || '-',
                contactPhone: res.data.contactPhone || '-'
            }
            message.success('企业信息查询成功')
        } else {
            companyInfo.value = null
        }
    } catch (error) {
        console.error('查询企业详情失败:', error)
        message.error('查询企业详情失败')
        companyInfo.value = null
    } finally {
        searchLoading.value = false
    }
}

// 下载模版
const handleDownloadTemplate = () => {
    window.open('/4G流量卡导入模板.xlsx')
}

// 提交
const handleSubmit = async () => {
    if (!formRef.value) return

    try {
        await formRef.value.validate()
    } catch (e) {
        return
    }

    // 如果是调拨流量卡，需要先查询并确认企业信息
    if (form.usageType === 2) {
        // 如果还没有查询企业信息，先查询
        if (!companyInfo.value) {
            await handleSearchEnterprise()
            if (!companyInfo.value) {
                return
            }
        }

        // 弹窗确认
        await new Promise((resolve) => {
            modal.confirm({
                title: '调拨提醒',
                content: `你正在对《${companyInfo.value.companyName}》进行4G卡调拨操作，确认操作？`,
                okText: '继续',
                cancelText: '取消',
                onOk: async () => {
                    await doImport()
                    resolve()
                },
                onCancel: () => resolve(),
            })
        })
        return
    }

    await doImport()
}

const doImport = async () => {
    loading.value = true
    try {
        const payload = {
            merchantConfigId: form.merchantConfigId,
            operator: form.operator,
            usageType: form.usageType,
            importFile: form.importFile,
            transferToCompanyId: form.transferToCompanyId,
            remark: form.remark
        }
        if (showQuotaConfig.value) {
            payload.initialQuotaType = form.initialQuotaType
            payload.quotaCycle = form.quotaCycle
            if (form.initialQuotaType === 2) {
                payload.initialQuotaGb = Number(form.initialQuotaGb)
            }
        }

        const res = await import4GCard(payload)

        if (res.code === 0) {
            message.success('导入成功')
            emit('success')
            handleClose()
        }
    } catch (error) {
        console.error('导入失败:', error)
        message.error('导入失败')
    } finally {
        loading.value = false
    }
}

// 关闭
const handleClose = () => {
    formRef.value?.resetFields()
    form.importFile = ''
    companyInfo.value = null
    resetQuotaConfig()
    visible.value = false
}
</script>

<style scoped>
.form-tip {
    font-size: 12px;
    color: #909399;
    margin-top: 4px;
}

.upload-area {
    display: flex;
    align-items: center;
}

.drawer-footer {
    display: flex;
    justify-content: flex-end;
    gap: 12px;
}
</style>
