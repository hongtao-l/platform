<template>
    <a-form :model="form" ref="formRef" layout="inline">
        <a-form-item name="idValue">
            <a-space-compact>
                <a-select v-model:value="form.idType" style="width: 100px;" :options="idTypeOptions" />
                <a-input v-model:value="form.idValue" style="width: 200px;" placeholder="License、设备DID" />
            </a-space-compact>
        </a-form-item>
        <a-form-item name="productId">
            <productSelect v-model="form.productId" />
        </a-form-item>
        <a-form-item name="status">
            <a-select placeholder="请选择处理进度" v-model:value="form.status" style="width: 200px;" :options="statusOptions" />
        </a-form-item>
        <a-form-item>
            <a-button type="primary" @click="search">
                <template #icon><SearchOutlined /></template>
                搜索
            </a-button>
            <a-button class="ml-12" @click="reset">
                <template #icon><ReloadOutlined /></template>
                重置
            </a-button>
        </a-form-item>
    </a-form>
</template>
<script setup>
import productSelect from '@/components/searchSelect/productSelect.vue'
import { SearchOutlined, ReloadOutlined } from '@antdv-next/icons'
import { ref } from 'vue'
const idTypeOptions = [
    { label: 'License', value: '1' },
    { label: '设备DID', value: '2' },
]
const statusOptions = [
    { label: '处理中', value: '1' },
    { label: '失败', value: '2' },
    { label: '已完成', value: '3' },
]
const formRef = ref(null)
const emit = defineEmits(["search"])
const form = ref({
    idType: "1",
    idValue: "",
    productId: "",
    status: "",
    createTime: [],
})
function getFormValue() {
    const params = JSON.parse(JSON.stringify(form.value));
    if (params.createTime && params.createTime.length > 0) {
        params.startTime = params.createTime[0]
        params.endTime = params.createTime[1]
    }
    if (params.idType == 1) {
        params.license = params.idValue;
    } else {
        params.did = params.idValue;
    }
    delete params.idValue;
    delete params.idType;
    delete params.idValue;
    delete params.createTime;
    return params
}
const search = () => {
    emit("search", getFormValue())
}
const reset = () => {
    formRef.value.resetFields()
    search()
}

</script>

<style lang="scss" scoped></style>
