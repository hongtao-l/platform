<template>
    <a-form layout="inline" @submit.prevent>
        <a-form-item>
            <a-input v-model:value="filters.account" placeholder="请输入登录账号" style="width: 220px" allow-clear />
        </a-form-item>
        <a-form-item>
            <a-select v-model:value="filters.testGroupId" placeholder="请选择工单组" style="width: 220px" allow-clear
                :options="testGroupOptions" />
        </a-form-item>
        <a-form-item>
            <a-button type="primary" @click="handleSearch">
                <template #icon><SearchOutlined /></template>
                查询
            </a-button>
            <a-button class="ml-12" @click="handleReset">
                <template #icon><ReloadOutlined /></template>
                重置
            </a-button>
        </a-form-item>
    </a-form>
</template>

<script setup>
import { ref, computed } from 'vue'
import { SearchOutlined, ReloadOutlined } from '@antdv-next/icons'
import { getGroupListAllAPI } from '@/api/production/group'
import { useRoute } from 'vue-router'

const testGroupList = ref([])
const testGroupOptions = computed(() => testGroupList.value.map(item => ({ label: item.name, value: item.id })))
async function init() {
    const result = await getGroupListAllAPI();
    if (result.code == 0) {
        testGroupList.value = result.data
    }
}
init();
// 定义 emits
const emit = defineEmits(['search'])
const route = useRoute();
// 搜索表单数据
const filters = defineModel({
    default: () => ({
        account: '',
        testGroupId: ''
    })
})

// 方法
const handleSearch = () => {
    emit('search', filters.value)
}

const handleReset = () => {
    filters.value = { account: '', testGroupId: '' }
    emit('search', filters.value)
}
</script>
