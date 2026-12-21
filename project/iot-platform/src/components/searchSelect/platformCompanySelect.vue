<template>
    <!-- 平台账号专用企业作用域下拉：默认选中汇云，企业账号不渲染；右侧 X 快速清空 -->
    <div v-if="isPlatform" class="platform-company-select">
        <a-select v-model:value="companyId" allow-clear show-search
            :option-filter-prop="['label', 'value']" :placeholder="placeholder" :options="options"
            :loading="loading" @change="handleChange" />
        <a-button v-if="companyId" type="text" size="small" class="clear-btn" title="清空企业"
            @click="clearCompany">
            <template #icon><CloseOutlined /></template>
        </a-button>
    </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { CloseOutlined } from '@antdv-next/icons'
import { getAllCompanies } from '@/api/company.js'
import { useAppStore } from '@/stores/app.js'

// 需求约定的默认企业：汇云
const DEFAULT_COMPANY_ID = 'DrS1623205604012'

const props = defineProps({
    placeholder: { type: String, default: '请选择企业' },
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
        const res = await getAllCompanies()
        if (res.code === 0) {
            const list = res.data?.list || res.data || []
            options.value = list.map(item => ({
                value: item.companyId,
                label: `${item.companyName || item.name || item.companyId}【${item.companyId}】`,
            }))
            emit('loaded', list)
            if (props.autoDefault && !companyId.value && options.value.some(item => item.value === DEFAULT_COMPANY_ID)) {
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

function clearCompany() {
    companyId.value = ''
    emit('change', '')
}

onMounted(loadOptions)

defineExpose({ loadOptions })
</script>

<style scoped>
.platform-company-select {
    display: flex;
    align-items: center;
    gap: 4px;
    width: 60vw;
    flex-shrink: 0;
}

.platform-company-select :deep(.ant-select) {
    flex: 1;
    min-width: 0;
}

.clear-btn {
    flex-shrink: 0;
    color: #909399;
}

.clear-btn:hover {
    color: #f56c6c;
}
</style>
