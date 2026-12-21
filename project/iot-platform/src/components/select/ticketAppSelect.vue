<template>
    <a-tree-select
        :value="selectValue"
        :tree-data="treeData"
        show-search
        tree-node-filter-prop="title"
        allow-clear
        :placeholder="placeholder || '请选择所属App'"
        :disabled="disabled"
        tree-default-expand-all
        @change="handleChange"
    />
</template>

<script setup>
import { ref, watch, computed } from 'vue'
import { App } from 'antdv-next'
import { useAppStore } from '@/stores/app'
import { getAllAppWithPlatforms } from '@/api/app'
import { platformTypeKV, Ragionkv } from '@/views/applicationService/merchant/enmu.js'

const { message } = App.useApp()

// 工单专用 App 树形选择：
// - 一级 = 应用名称（仅分组，不可选中）
// - 二级 = 应用名-系统-区域（如：牵心Pro-iOS-全球），选中二级
// - v-model = 系统平台ID（platformId），v-model:display-name = 完整展示名
const props = defineProps({
    placeholder: String,
    companyId: String,
    disabled: Boolean,
})
const selected = defineModel({ type: [Number, String] })
const displayName = defineModel('display-name', { type: String, default: '' })

// tree-select 单模要求 value 非 undefined/数组，undefined 归一化为 null 传入（避免 [undefined] 警告）
const selectValue = computed(() => selected.value ?? null)

const appStore = useAppStore()
const treeData = ref([])

async function loadTree() {
    try {
        const comp = props.companyId || appStore.companyId
        const res = await getAllAppWithPlatforms(comp)
        if (res.code !== 0 || !Array.isArray(res.data)) return

        treeData.value = res.data
            .filter(app => app.appCode) // 过滤无 appId 的应用，避免出现重复的 app-undefined 节点
            .map(app => {
            const platforms = app.platforms || []
            const hasPlatforms = platforms.length > 0
            return {
                value: 'app-' + app.appCode,
                title: hasPlatforms ? app.appName : `${app.appName}（暂无平台）`,
                disabled: true,
                children: platforms.map(p => ({
                    value: p.id,
                    title: `${app.appName}-${platformTypeKV[p.platformType] || '未知'}-${Ragionkv[p.region] || ''}`,
                    displayName: `${app.appName}-${platformTypeKV[p.platformType] || '未知'}-${Ragionkv[p.region] || ''}`,
                })),
            }
        })
    } catch { /* ignore */ }
}

function handleChange(val) {
    if (!val || String(val).startsWith('app-')) {
        // 选了一级节点（应用）：回退清空并提示
        selected.value = undefined
        displayName.value = ''
        if (val) message.warning('请选择具体系统版本-区域')
        return
    }
    // 合法叶子节点：回写 selected（单向 :value 需手动更新），并查找二级节点展示名
    selected.value = val
    const allLeaves = treeData.value.flatMap(app => app.children || [])
    const node = allLeaves.find(n => n.value === val)
    displayName.value = node?.displayName ?? ''
}

watch(() => props.companyId, () => loadTree())
loadTree()
</script>
