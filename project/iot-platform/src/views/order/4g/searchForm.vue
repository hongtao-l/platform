<script setup>
import CompanySelect from '@/components/searchSelect/companySelect.vue'
import { SearchOutlined, ReloadOutlined, UploadOutlined } from '@antdv-next/icons'

const formModel = defineModel({ required: true })
const emit = defineEmits(['search', 'reset', 'export'])

const formRef = ref()

// enterpriseSelect 独立状态
const deviceCompanyId = ref('')
const cardCompanyId = ref('')

// 内部表单状态（payTime/refundTime 存 dayjs 对象，提交时转秒时间戳）
const form = reactive({
    orderId: '',
    packageId: '',
    iccid: '',
    status: undefined,
    userId: '',
    license: '',
    payTime: [],
    refundTime: [],
})

const statusOptions = [
    { value: 1, label: '已支付' },
    { value: 2, label: '已全额退款' },
    { value: 3, label: '已部分退款' },
    { value: 4, label: '已作废' },
]

const syncToModel = () => {
    const raw = toRaw(form)
    Object.assign(formModel.value, raw, {
        deviceCompanyId: deviceCompanyId.value,
        cardCompanyId: cardCompanyId.value,
        payTime: raw.payTime?.length ? raw.payTime.map(d => d.unix()) : [],
        refundTime: raw.refundTime?.length ? raw.refundTime.map(d => d.unix()) : [],
    })
}

const handleSearch = () => {
    syncToModel()
    emit('search')
}

const handleReset = () => {
    formRef.value?.resetFields()
    deviceCompanyId.value = ''
    cardCompanyId.value = ''
    syncToModel()
    emit('reset')
}
</script>

<template>
    <a-form ref="formRef" :model="form">
        <!-- 第1行 -->
        <a-row :gutter="12">
            <a-col :span="6">
                <a-form-item name="orderId">
                    <a-input v-model:value="form.orderId" placeholder="请输入订单编号" allow-clear class="w-full" />
                </a-form-item>
            </a-col>
            <a-col :span="6">
                <a-form-item name="packageId">
                    <a-input v-model:value="form.packageId" placeholder="请输入套餐ID" allow-clear class="w-full" />
                </a-form-item>
            </a-col>
            <a-col :span="6">
                <a-form-item name="iccid">
                    <a-input v-model:value="form.iccid" placeholder="请输入ICCID" allow-clear class="w-full" />
                </a-form-item>
            </a-col>
            <a-col :span="6">
                <a-form-item name="status">
                    <a-select v-model:value="form.status" placeholder="订单状态" allow-clear class="w-full" :options="statusOptions" />
                </a-form-item>
            </a-col>
        </a-row>

        <!-- 第2行 -->
        <a-row :gutter="12">
            <a-col :span="6">
                <a-form-item name="userId">
                    <a-input v-model:value="form.userId" placeholder="请输入用户ID" allow-clear class="w-full" />
                </a-form-item>
            </a-col>
            <a-col :span="6">
                <a-form-item name="license">
                    <a-input v-model:value="form.license" placeholder="请输入License" allow-clear class="w-full" />
                </a-form-item>
            </a-col>
            <a-col :span="6">
                <a-form-item>
                    <CompanySelect
                        v-model="deviceCompanyId"
                        type1-label="设备企业" type2-label="企业ID"
                        placeholder="可输入设备企业名称或ID"
                        class="w-full"
                    />
                </a-form-item>
            </a-col>
            <a-col :span="6">
                <a-form-item>
                    <CompanySelect
                        v-model="cardCompanyId"
                        type1-label="4G卡企业" type2-label="企业ID"
                        placeholder="可输入4G卡企业名称或ID"
                        class="w-full"
                    />
                </a-form-item>
            </a-col>
        </a-row>

        <!-- 第3行 -->
        <a-row :gutter="12">
            <a-col :span="8">
                <a-form-item name="payTime">
                    <a-range-picker
                        v-model:value="form.payTime"
                        format="YYYY-MM-DD"
                        :placeholder="['支付时间开始', '支付时间结束']"
                        class="w-full"
                    />
                </a-form-item>
            </a-col>
            <a-col :span="8">
                <a-form-item name="refundTime">
                    <a-range-picker
                        v-model:value="form.refundTime"
                        format="YYYY-MM-DD"
                        :placeholder="['退款时间开始', '退款时间结束']"
                        class="w-full"
                    />
                </a-form-item>
            </a-col>
            <a-col :span="8" class="flex justify-end items-center gap-8">
                <a-button type="primary" @click="handleSearch">
                    <template #icon><SearchOutlined /></template>查询
                </a-button>
                <a-button @click="handleReset">
                    <template #icon><ReloadOutlined /></template>重置
                </a-button>
                <a-button type="primary" ghost @click="emit('export')">
                    <template #icon><UploadOutlined /></template>导出
                </a-button>
            </a-col>
        </a-row>
    </a-form>
</template>
