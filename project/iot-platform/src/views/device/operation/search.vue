<template>
    <a-form :model="form" ref="formRef" layout="inline">
        <a-form-item v-if="appStore.isPlatform" name="companyId">
            <a-select v-model:value="form.companyId" placeholder="请选择企业" allow-clear show-search
                style="width: 180px;" :options="companyOptions" :option-filter-prop="['label', 'value']" />
        </a-form-item>
        <a-form-item name="idValue">
            <a-space-compact>
                <a-select v-model:value="form.idType" style="width: 100px;" :options="idTypeOptions" />
                <a-input v-model:value="form.idValue" style="width: 200px;" placeholder="License、设备DID" />
            </a-space-compact>
        </a-form-item>
        <a-form-item name="createTime">
            <a-range-picker :placeholder="['发起开始时间', '发起结束时间']" value-format="X" v-model:value="form.createTime" />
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
            <!-- <a-button v-hasPermi="'device:operation:export'" type="success" @click="exportExcel">导出</a-button> -->
        </a-form-item>
    </a-form>
</template>
<script setup>
import { ref, computed, onMounted } from 'vue'
import { SearchOutlined, ReloadOutlined } from '@antdv-next/icons'
import { useAppStore } from '@/stores/app.js'
import { getAllCompanies } from '@/api/company.js'

const appStore = useAppStore()
const companyList = ref([])
const companyOptions = computed(() => companyList.value.map(item => ({ label: item.companyName, value: item.companyId })))
const idTypeOptions = [
    { label: 'License', value: '1' },
    { label: '设备DID', value: '2' },
]
const formRef = ref(null)
const emit = defineEmits(["search", "export"]);
const form = defineModel({ type: Object, default: () => ({
    idType: "1",
    idValue: "",
    companyId: "",
    createTime: [],
}) })

onMounted(async () => {
    if (appStore.isPlatform) {
        const res = await getAllCompanies()
        if (res.code === 0) {
            companyList.value = res.data.list || []
        }
    }
})

function getFormValue() {
    const raw = JSON.parse(JSON.stringify(form.value));
    const params = {}
    if (raw.createTime && raw.createTime.length > 0) {
        params.startTime = raw.createTime[0]
        params.endTime = raw.createTime[1]
    }
    if (raw.idValue) {
        if (raw.idType == 1) {
            params.license = raw.idValue
        } else {
            params.did = raw.idValue
        }
    }
    if (raw.companyId) {
        params.companyId = raw.companyId
    }
    return params
}
const search = () => {
    emit("search", getFormValue())
}
const reset = () => {
    formRef.value.resetFields();
    emit("search", getFormValue())
}
const exportExcel = () => {
    emit("export", getFormValue())
}
</script>

<style lang="scss" scoped></style>
