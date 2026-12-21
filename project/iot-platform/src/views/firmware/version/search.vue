<template>
    <a-form :model="form" ref="formRef" layout="inline">
        <a-form-item name="firmwareName">
            <a-input v-model:value="form.firmwareName" placeholder="固件名称" allow-clear></a-input>
        </a-form-item>
        <a-form-item name="firmwareVersion">
            <a-input v-model:value="form.firmwareVersion" placeholder="固件版本" allow-clear></a-input>
        </a-form-item>
        <a-form-item name="firmwareTypeList">
            <a-select v-model:value="form.firmwareTypeList" placeholder="固件类型" allow-clear mode="multiple"
                :options="typeOptions" style="width: 200px;" />
        </a-form-item>
        <a-form-item name="createTime">
            <a-range-picker v-model:value="form.createTime" value-format="X" format="YYYY-MM-DD"
                :placeholder="['开始时间', '结束时间']" />
        </a-form-item>
        <a-form-item>
            <a-space>
                <a-button type="primary" @click="search">
                    <template #icon><SearchOutlined /></template>
                    查询
                </a-button>
                <a-button @click="reset">
                    <template #icon><ReloadOutlined /></template>
                    重置
                </a-button>
            </a-space>
        </a-form-item>
    </a-form>
</template>
<script setup>
import { ref } from 'vue'
import { SearchOutlined, ReloadOutlined } from '@antdv-next/icons'

const formRef = ref(null)
const emit = defineEmits(["search"])

const typeOptions = [
    { label: '生产固件', value: 1 },
    { label: '升级固件', value: 2 },
]

const form = ref({
    firmwareName: "",
    firmwareVersion: "",
    firmwareTypeList: [],
    createTime: [],
})

const search = () => {
    const params = { ...form.value }
    if (params.createTime && params.createTime.length === 2) {
        params.startTime = parseInt(params.createTime[0])
        params.endTime = parseInt(params.createTime[1])
    }
    delete params.createTime
    emit("search", params)
}

const reset = () => {
    formRef.value.resetFields()
    search()
}
</script>

<style lang="scss" scoped></style>
