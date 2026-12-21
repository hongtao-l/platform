<template>
    <a-space-compact style="width: 100%">
        <a-select v-model:value="appType" @change="appId = ''" :style="typeSelectStyle" :options="appTypeOptions" />
        <a-select :style="searchStyle" v-if="appType == '1'" :disabled="!!props.disabled" v-model:value="appId" allow-clear show-search
            :option-filter-prop="['appName', 'appCode']" :field-names="{ label: 'appName', value: 'appCode' }" placeholder="可输入应用或应用Id查询" @change="e => emit('change', e)" :options="AppList" />
        <a-input v-else v-model:value="appId" placeholder="请输入应用Id" @change="e => emit('change', e.target?.value ?? '')" :style="searchStyle" />
    </a-space-compact>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { getAppListAPI } from '@/api/app/index.js';
import { useAppStore } from "@/stores/app.js";
const props = defineProps(['disabled', 'type1Label', 'type2Label', 'typeSelectWidth', 'searchWidth', 'companyId'])
// 注意：不能解构 disabled —— 解构会丢失响应式（平台账号切换企业后 disabled 由 true 变 false，解构值会永远停留在初始值）
const { type1Label = '应用', type2Label = '应用Id' } = props
const typeSelectStyle = computed(() => ({ width: `${props.typeSelectWidth ?? 100}px` }))
const searchStyle = computed(() => ({ width: `${props.searchWidth ?? 250}px` }))
const appType = ref('1')
const app = useAppStore()
const appId = defineModel()
const emit = defineEmits(['change'])
const AppList = ref([]);

// 由 label props 动态派生类型下拉 options（skill 推荐 :options 写法）
const appTypeOptions = computed(() => [
    { value: '1', label: type1Label },
    { value: '2', label: type2Label },
])

async function getAppList() {
    const result = await getAppListAPI(props.companyId || (app.isPlatform ? undefined : app.companyId));
    if ((result.code == 0) && result.data && Array.isArray(result.data)) {
        let data = result.data;
        data = data.filter(data => data.appCode !== app.appCode);
        AppList.value = data;
    }
}
getAppList()

// 平台账号切换企业后，重新加载该企业的应用并清空已选应用
watch(() => props.companyId, () => {
    appId.value = ''
    getAppList()
})
</script>
