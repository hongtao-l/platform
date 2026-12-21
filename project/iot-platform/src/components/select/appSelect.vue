<template>
    <a-select :mode="multiple ? 'multiple' : undefined" :disabled="disabled" v-model:value="appId" allow-clear
        show-search :option-filter-prop="['appName', 'appCode']" :field-names="{ label: 'appName', value: 'appCode' }" placeholder="请选择" @change="handleChange" :options="appList" />
</template>

<script setup>
import { ref, watch } from 'vue';
import { useAppStore } from "@/stores/app";
import { getAppListAPI } from "@/api/app";
const app = useAppStore()

const { disabled, multiple = false, companyId = '', disabledIdList = [] } = defineProps(['disabled', 'multiple', 'companyId', "disabledIdList"])

const appId = defineModel()
const emit = defineEmits(['change', 'success'])
const appList = ref([]);

async function getApp(comp) {
    try {
        const result = await getAppListAPI(comp);
        if ((result.code == 0) && result.data && Array.isArray(result.data)) {
            // 标记 disabled 选项
            appList.value = result.data.map(item => ({ ...item, disabled: disabledIdList.includes(item.appCode) }));
            // 发出 success 事件，传入接口成功的数据
            emit('success', result.data);
        }
    } catch (error) {
        console.error('获取App列表失败:', error);
    }
}
function handleChange(appId) {
    if (Array.isArray(appId)) {
        const apps = appList.value.filter(e => appId.includes(e.appCode))
        emit('change', apps)
    } else {
        const app = appList.value.find(e => e.appCode === appId)
        emit('change', { ...app })
    }
}

// 监听 companyId 变化
watch(() => companyId, async (newCompanyId) => {
    const comp = newCompanyId || app.companyId
    await getApp(comp);
}, { immediate: true })
</script>
