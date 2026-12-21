<template>
    <a-form :model="form" ref="formRef" layout="inline">
        <a-form-item>
            <a-space-compact>
                <a-select v-model:value="form.idType" style="width: 100px;" :options="idTypeOptions" />
                <a-input v-model:value="form.idValue" style="width: 200px;" placeholder="License、设备DID" />
            </a-space-compact>
        </a-form-item>
        <a-form-item>
            <a-select v-model:value="form.activeStatus" placeholder="激活状态" style="width: 200px;"
                :options="activeStatusOptions" />
        </a-form-item>
        <a-form-item>
            <a-select v-model:value="form.bindStatus" placeholder="绑定状态" style="width: 200px;"
                :options="bindStatusOptions" />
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
            <a-button v-hasPermi="'device:groupManage:export'" class="ml-12" color="green" variant="solid" @click="exportExcel">
                <template #icon><DownloadOutlined /></template>
                全部导出
            </a-button>
        </a-form-item>
    </a-form>
</template>
<script setup>
import { ref } from 'vue'
import { SearchOutlined, ReloadOutlined, DownloadOutlined } from '@antdv-next/icons'
const emit = defineEmits(["search"])
const formRef = ref(null)

const idTypeOptions = [
    { label: "License", value: "1" },
    { label: "设备DID", value: "2" },
]
const activeStatusOptions = [
    { label: "激活", value: 1 },
    { label: "未激活", value: 0 },
]
const bindStatusOptions = [
    { label: "已绑定", value: 1 },
    { label: "未绑定", value: 2 },
]

const form = defineModel({
    default: () => ({
        idType: "1",
        idValue: "",
        productId: "",
        isUserBind: "",
        activeStatus: "",
        bindStatus: "",
    })
})
const search = () => {
    console.log(form.value)
    emit("search", form.value)
}
const reset = () => {
    formRef.value.resetFields()
    emit("search", {
        idType: "1",
        idValue: "",
        productId: "",
        isUserBind: "",
        activeStatus: "",
        bindStatus: "",
    })
}
const exportExcel = () => {
    console.log('导出')
}
</script>

<style lang="scss" scoped></style>
