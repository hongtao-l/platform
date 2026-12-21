<template>
    <!-- 宽度必须由外层 div 控制：
         a-select 由 antdv 内部 Fragment + Trigger slot 渲染，scoped 属性打不到 .ant-select 上，
         直接给 a-select 加类做 scoped 样式不会生效。 -->
    <div v-if="isPlatform" class="platform-company-select">
        <a-select v-model:value="companyId" allow-clear show-search
            :option-filter-prop="['label', 'value']" :placeholder="placeholder" :options="options"
            :loading="loading" @change="handleChange" />
    </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useAppStore } from '@/stores/app.js'
import { getDistributionPlatformStats, getProfitSharePlatformStats } from '@/api/platformCompanyStats.js'

// 需求约定的默认企业
const DEFAULT_COMPANY_ID = 'DrS1623205604012'

const props = defineProps({
    // my/proxy/app/again/expend/income/businessRule/adConfig/adExpend/adIncome
    module: { type: String, required: true },
    // distribution=设备分销接口，profit=分润接口
    type: { type: String, default: 'profit' },
    placeholder: { type: String, default: '请选择企业' },
    // 是否在未选择时自动应用默认企业；多实例共享作用域时由父页面统一应用
    autoDefault: { type: Boolean, default: true },
})

const emit = defineEmits(['loaded', 'change'])
const companyId = defineModel({ type: String, default: '' })

const appStore = useAppStore()
const isPlatform = computed(() => appStore.isPlatform)
const loading = ref(false)
const options = ref([])

async function loadOptions() {
    if (!isPlatform.value) return
    loading.value = true
    try {
        const api = props.type === 'distribution' ? getDistributionPlatformStats : getProfitSharePlatformStats
        const res = await api({ module: props.module })
        if (res.code === 0) {
            const list = res.data?.list || []
            options.value = list.map(item => ({
                value: item.companyId,
                label: `${item.companyName || item.companyId}【${item.companyId}】 —— 存在 ${item.count} 条数据`,
                count: item.count,
            }))
            emit('loaded', list)
            // 默认选中需求指定企业（仅当该企业存在于下拉数据源）
            if (props.autoDefault && !companyId.value && list.some(item => item.companyId === DEFAULT_COMPANY_ID)) {
                companyId.value = DEFAULT_COMPANY_ID
            }
        }
    } finally {
        loading.value = false
    }
}

function handleChange(value) {
    emit('change', value)
}

onMounted(loadOptions)

defineExpose({ loadOptions })
</script>

<style scoped>
.platform-company-select {
    /* 固定宽度：占整个页面 60%，不随内容/选项动态伸缩 */
    width: 60vw;
    flex-shrink: 0;
}

/* a-select 是本组件模板中的子组件，其 .ant-select 根元素拿不到 scoped 属性，
   因此必须用 :deep() 穿透；让它铺满上面的 60vw 容器 */
.platform-company-select :deep(.ant-select) {
    width: 100%;
}
</style>
