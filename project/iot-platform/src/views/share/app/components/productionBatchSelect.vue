<template>
    <a-select v-model:value="selectedId" allow-clear show-search :option-filter-prop="['label', 'value']" :placeholder="placeholder"
        :disabled="disabled" :options="batchOptions" style="width: 100%">
        <template #optionRender="{ option }">
            <span :class="{ 'is-configured': option.data.isConfigProfitShare }">
                {{ option.data.produceOrderName }}（{{ option.data.licenseCount }}台）
            </span>
            <span v-if="option.data.isConfigProfitShare" class="configured-tag"> - 已配置</span>
        </template>
    </a-select>
</template>

<script setup>
import { ref, watch, computed } from 'vue'
import { getProductionBatchList } from '@/api/share/app.js'

const selectedId = defineModel()
const emit = defineEmits(['change'])

const props = defineProps({
    productId: { type: String, default: '' },
    disabled: { type: Boolean, default: false },
    placeholder: { type: String, default: '请选择生产批次' },
    // 平台代企业操作：指定查询哪家企业的生产工单；为空则用登录账号自身企业
    companyId: { type: String, default: '' },
})

const batchList = ref([])

const batchOptions = computed(() =>
    batchList.value.map(item => ({
        value: item.produceOrderId,
        label: `${item.produceOrderName}（${item.licenseCount}台）`,
        produceOrderName: item.produceOrderName,
        licenseCount: item.licenseCount,
        isConfigProfitShare: item.isConfigProfitShare,
    }))
)

async function fetchList() {
    if (!props.productId) {
        batchList.value = []
        return
    }
    try {
        const params = { productId: props.productId }
        if (props.companyId) params.companyId = props.companyId
        const res = await getProductionBatchList(params)
        if (res.code === 0 && Array.isArray(res.data)) {
            batchList.value = res.data
        }
    } catch (e) {
        console.error('获取生产批次失败:', e)
    }
}

watch(() => props.productId, () => {
    selectedId.value = ''
    batchList.value = []
    fetchList()
})

watch(() => props.companyId, () => {
    selectedId.value = ''
    batchList.value = []
    fetchList()
})

watch(selectedId, (val) => {
    const item = batchList.value.find(b => b.produceOrderId === val)
    emit('change', val, item)
})

fetchList()
</script>

<style scoped>
.is-configured {
    color: #c0c4cc;
}

.configured-tag {
    color: #909399;
    font-size: 12px;
    margin-left: 4px;
}
</style>
