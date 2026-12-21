<template>
    <a-space-compact style="width: 100%">

        <a-select :style="typeSelectStyle" v-model:value="searchType" @change="packageId = ''" :options="typeOptions" />
        <a-select :style="searchStyle" v-if="searchType === '1'" v-model:value="packageId" allow-clear show-search
            :option-filter-prop="['name', 'packageId']" :field-names="{ label: 'name', value: 'packageId' }" placeholder="可输入套餐名称或套餐ID查询" :disabled="disabled" :options="packageList" />
        <a-input placeholder="请输入套餐ID" v-else v-model:value="packageId" :disabled="disabled" :style="searchStyle" />

    </a-space-compact>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { getAllPackages } from '@/api/packages/package.js'

const packageId = defineModel()
const props = defineProps({
    companyId: { type: String, default: '' },
    disabled: { type: Boolean, default: false },
    applicationDirection: { type: Number, default: 0 }, // 0=不区分, 1=设备, 2=用户
    packages: { type: Array, default: null }, // 预加载的套餐列表 [{packageId, name}]
    typeSelectWidth: { type: Number, default: 110 }, // 左侧类型下拉宽度
    searchWidth: { type: Number, default: 250 }, // 右侧搜索框宽度
})
const typeSelectStyle = computed(() => ({ width: `${props.typeSelectWidth}px` }))
const searchStyle = computed(() => ({ width: `${props.searchWidth}px` }))
const packageList = ref([])
const typeList = [
    { value: '1', label: '套餐名称' },
    { value: '2', label: '套餐ID' },
]
let sourceList = []
let loadingSeq = 0 // 加载序号，用于忽略过时的异步响应
const searchType = ref('1')

// 由数据派生 select options（skill 推荐 :options 写法）
const typeOptions = computed(() => typeList.map(item => ({ value: item.value, label: item.label })))

async function loadPackages() {
    const seq = ++loadingSeq
    try {
        const res = await getAllPackages(props.companyId)
        // 忽略过时的响应（比如企业已切换但旧请求才返回）
        if (seq !== loadingSeq) return
        if (res.code === 0) {
            const list = res.data?.list || res.data || []
            sourceList = list
            filterByDirection()
        }
    } catch { /* ignore */ }
}

// 根据 applicationDirection 过滤套餐列表
function filterByDirection() {
    let filtered = sourceList
    const direction = Number(props.applicationDirection)
    if (direction && direction > 0) {
        filtered = sourceList.filter(item => Number(item.applicationDirection) === direction)
    }
    packageList.value = filtered
    // 如果当前选中的套餐不在过滤后的列表中，清空选择
    if (packageId.value && !filtered.some(item => item.packageId === packageId.value)) {
        packageId.value = ''
    }
}

// 监听 packages prop：如果外部提供了预加载列表，直接使用；否则从 API 加载
watch(() => props.packages, (val) => {
    if (val && val.length > 0) {
        sourceList = val
        filterByDirection()
    }
}, { immediate: true })

// 监听 companyId 变化，重新加载套餐列表（仅在未提供 packages 时）
watch(() => props.companyId, () => {
    // 企业变化时立即清空已选套餐
    packageId.value = ''
    // 当外部未提供 packages 时，从 API 加载；否则由 packages watcher 管理源数据
    if (!props.packages) {
        sourceList = []
        packageList.value = []
        if (props.companyId) {
            loadPackages()
        }
    }
}, { immediate: true })

// 监听 applicationDirection 变化，重新过滤套餐列表
watch(() => props.applicationDirection, () => {
    filterByDirection()
}, { immediate: true })
</script>
