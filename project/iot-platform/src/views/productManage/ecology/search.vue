<template>
    <a-card variant="borderless">
        <a-form :model="form" ref="formRef" :label-col="{ flex: '100px' }">
            <a-form-item name="productName">
                <a-input clearable v-model:value="form.productName"
                    :placeholder="form.checkProductName == '2' ? '请选择' : '请输入'" style="width: 300px;">
                    <template #addon-before>
                        <a-select v-model:value="form.checkProductName" style="width: 120px;"
                            :options="[{ label: '产品名称', value: '1' }, { label: '产品Id', value: '2' }]" />
                    </template>
                </a-input>
            </a-form-item>
            <a-form-item name="enterpriseName">
                <a-input clearable v-model:value="form.enterpriseName"
                    :placeholder="form.checkcompanyId == '2' ? '请选择' : '请输入'" style="width: 300px;">
                    <template #addon-before>
                        <a-select v-model:value="form.checkcompanyId" style="width: 120px;"
                            :options="[{ label: '申请企业', value: '1' }, { label: '企业Id', value: '2' }]" />
                    </template>
                </a-input>
            </a-form-item>
            <a-form-item name="auditStatus" label="审核状态">
                <a-select v-model:value="form.auditStatus" style="width: 150px;" allow-clear
                    :options="[{ label: '待审核', value: '1' }, { label: '审核通过', value: '2' }, { label: '审核驳回', value: '3' }]" />
            </a-form-item>
            <a-form-item>
                <a-button type="primary" @click="search"><template #icon><SearchOutlined /></template>搜索</a-button>
                <a-button @click="reset"><template #icon><ReloadOutlined /></template>重置</a-button>
            </a-form-item>
        </a-form>
    </a-card>
</template>
<script setup>
import { ReloadOutlined, SearchOutlined } from '@antdv-next/icons'

import { ref } from 'vue'
const emit = defineEmits(["search"])
const formRef = ref(null)
const form = ref({
    productName: "",
    checkProductName: "1",
    checkcompanyId: "1",
    enterpriseName: "",
    auditStatus: "",
})
const search = () => {
    const params = {
        ...form.value,
        ecoStatus: 3
    }
    if (params.checkProductName == "2") {
        params.productId = params.productName
        delete params.productName
    }
    if (params.checkcompanyId == "2") {
        params.companyId = params.enterpriseName
        delete params.enterpriseName
    }
    emit("search", params)
}
const reset = () => {
    formRef.value.resetFields()
}
</script>

<style lang="scss" scoped></style>
