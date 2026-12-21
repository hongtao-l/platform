<template>
    <div class="flex items-center">
        <a-select :style="typeSelectStyle" v-model:value="productType" @change="handleProductTypeChange"
            :options="productTypeOptions" />
        <a-select :loading="loading" :style="searchStyle" v-if="productType === '1'" v-model:value="productId"
            allow-clear show-search :option-filter-prop="['label', 'value']" :options="displayOptions"
            placeholder="可输入产品名称或产品Id查询" />
        <a-input :style="searchStyle" placeholder="请输入产品Id" v-else v-model:value="productId" />
    </div>
</template>

<script setup>
import { getDistributionProducts } from '@/api/distribution/proxy.js'
import { useAppStore } from '@/stores/app.js'
import { ref, computed, watch } from 'vue';

const loading = ref(true);
const productId = defineModel();
const props = defineProps(['disabled', 'type1Label', 'type2Label', 'typeSelectWidth', 'searchWidth', 'companyId']);
const { type1Label = '产品名称', type2Label = '产品Id' } = props;
const typeSelectStyle = computed(() => ({ width: `${props.typeSelectWidth ?? 110}px` }))
const searchStyle = computed(() => ({ width: `${props.searchWidth ?? 250}px` }))
const productType = ref('1');

// 切换查询类型时清空已选值（模板内联赋值会因解包失效，统一走函数）
function handleProductTypeChange() {
    productId.value = '';
}

// 由 label props 动态派生类型下拉 options（skill 推荐 :options 写法）
const productTypeOptions = computed(() => [
    { value: '1', label: type1Label },
    { value: '2', label: type2Label },
])

const displayOptions = ref([]);

function toOptions(list) {
    return list.map(item => ({ value: item.productId, label: item.productName }));
}

async function getProductList() {
    const appStore = useAppStore()
    // 平台账号：按顶部所选企业取产品；企业账号：使用登录企业
    loading.value = true
    try {
        const result = await getDistributionProducts(props.companyId || appStore.companyId);
        if (result.code == 0 && result.data && Array.isArray(result.data)) {
            displayOptions.value = toOptions(result.data);
        }
    } finally {
        loading.value = false;
    }
}

watch(() => props.companyId, () => {
    productId.value = '';
    displayOptions.value = [];
    getProductList();
})

getProductList();
</script>
