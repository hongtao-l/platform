<template>
    <a-select :mode="multiple ? 'multiple' : undefined" :disabled v-model:value="appCode" allow-clear show-search
        :filter-option="handleFilter" :placeholder="placeholder" @change="handleChange"
        :options="appList.map(item => ({ ...item, label: item.appName, value: item.appCode, disabled: disabledIdList.includes(item.appCode) }))" />
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { getAppListByPermission } from '@/api/app/index.js'

const { disabled, multiple = false, disabledIdList = [], placeholder = '请选择' } = defineProps(['disabled', 'multiple', 'disabledIdList', 'placeholder'])

const appCode = defineModel()
const emit = defineEmits(['change', 'success'])
const appList = ref([])

// 模糊搜索：按 appName 或 appCode 匹配（对齐原版 Fzf 的 `appName (appCode)` 搜索行为）
function handleFilter(input, option) {
    if (!input) return true
    const keyword = String(input).trim().toLowerCase()
    const name = String(option?.appName ?? option?.label ?? '').toLowerCase()
    const id = String(option?.appCode ?? '').toLowerCase()
    return name.includes(keyword) || id.includes(keyword)
}

async function getApp() {
    try {
        const result = await getAppListByPermission()
        let list = []
        if (result.code === 0 && Array.isArray(result.data)) {
            list = result.data
        }
        appList.value = list
        emit('success', list)
    } catch (error) {
        console.error('获取投放APP列表失败:', error)
    }
}

// change 事件第二参数即为选中的 option/options（skill：change(value, option)），
// 无需依赖 appList 反查，避免 value 与 appCode 类型不一致（string/number）时 find 匹配失败
function handleChange(value, option) {
    if (Array.isArray(value)) {
        const apps = Array.isArray(option) ? option : (value || []).map(v => appList.value.find(e => e.appCode == v)).filter(Boolean)
        emit('change', apps)
    } else {
        const app = Array.isArray(option) ? option[0] : option
        emit('change', app ? { ...app } : appList.value.find(e => e.appCode == value))
    }
}

onMounted(() => {
    getApp()
})
</script>
