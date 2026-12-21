<template>
    <a-card>
        <a-select class="w-350" placeholder="请选择节点" v-model:value="region" :options="regionOptions" @change="search" />
        <a-alert type="info" class="mb-24 mt-24" show-icon>
            <template #title>
                为了方便你对设备的管理，建议你使用设备分组来批量管理设备。设备数随着分组条件更新时间间隔为30分钟，可能存在延迟！
            </template>
        </a-alert>
        <a-form :model="form" ref="formRef" layout="inline">

            <a-form-item name="name">
                <a-input v-model:value="form.name" placeholder="请输入分组名称"></a-input>
            </a-form-item>
            <a-form-item name="code">
                <a-input v-model:value="form.code" placeholder="请输入分组编码"></a-input>
            </a-form-item>

            <a-form-item>
                <a-button type="primary" @click="search"><template #icon><SearchOutlined /></template>搜索</a-button>
                <a-button class="ml-12" @click="reset"><template #icon><ReloadOutlined /></template>重置</a-button>
            </a-form-item>
        </a-form>
    </a-card>
</template>
<script setup>
import { getRegionList } from '@/api/common';
import { useAppStore } from '@/stores/app';
import { SearchOutlined, ReloadOutlined } from '@antdv-next/icons';
import { computed, ref } from 'vue';
const app = useAppStore();
const regionList = ref([]);

const regionOptions = computed(() => regionList.value.map(item => ({ label: item.name, value: item.region })))

const formRef = ref(null)
// const regionKey = ref("1");
const region = defineModel('region');
// watch(regionKey, (newVal) => {
//     console.log(newVal, 'newVal', regionList.value.find(e => e.region === newVal))
//     region.value = regionList.value.find(e => e.region === newVal);
// }, { immediate: true });
const emit = defineEmits(["search"]);
const form = defineModel({
    default: () => ({
        name: "",
        code: "",
    })
})
const search = () => {
    emit("search", form.value)
}
const reset = () => {
    formRef.value.resetFields()
    emit("search", {})
}
async function init() {
    const result = await getRegionList(app.companyId);
    if (result.code === 0) {
        regionList.value = result.data;
    }
}

init();
defineExpose({
    search,
    getRegion(id) {
        return regionList.value.find(e => e.region === id)
    }
})

</script>

<style lang="scss" scoped></style>
