<template>
    <a-tree-select
        v-model:value="selected"
        :tree-data="treeData"
        :field-names="{ label: 'label', value: 'id', children: 'children' }"
        :multiple="multiple"
        :tree-checkable="multiple"
        :max-tag-count="maxTagCount"
        tree-expand-action="click"
        show-search
        :filter-tree-node="filterNode"
        :disabled="props.disabled"
        :placeholder="props.placeholder || '请选择生效应用'"
        allow-clear
        @change="handleChange"
    />
</template>

<script setup>
import { useAppStore } from "@/stores/app"
import { getAllAppWithPlatforms } from "@/api/app"
import { getAvailableAppList } from "@/api/share/adProfit"
import { getVasOrderAppOptions } from "@/api/order/services.js"
import { platformTypeKV, Ragionkv } from '@/views/applicationService/merchant/enmu.js'

// ⚠️ props 必须**带类型声明**（不能用 `defineProps(['multiple', ...])` 数组语法）：
// Vue 只对**声明了 Boolean 类型**的 prop 做「裸属性 `"" → true`」强转
// （@vue/runtime-core normalizePropsOptions 里按 propType 是否为 Boolean 置 shouldCast，
//    resolvePropValue 仅在 shouldCast 为真时把 "" 转成 true）。
// 数组语法没有类型信息 → 裸属性写法 `<AppPlatformCascader multiple />` 传进来的是 **空字符串**（falsy），
// 于是 `:multiple="multiple"` / `:tree-checkable="multiple"` 双双失效 → 组件静默退化为**单选**
// （表现为「勾选第二个应用，第一个被取消」，2026-09-23 用户联调反馈的真实缺陷）。
// 组件由 el-tree-select 迁移而来：Element Plus 的 props 声明了 Boolean 类型，故迁移前裸属性是生效的。
// ⚠️ toCompanyId / configId / maxTagCount 的默认值必须是 **undefined**（而非 null）：
// 组件用 `props.toCompanyId !== undefined` 区分「广告分润场景（等选完分润企业再加载应用）」，
// 若默认成 null，该判断会为真并错误地走 getAvailableAppList 分支。
const props = defineProps({
    disabled: { type: Boolean, default: false },
    multiple: { type: Boolean, default: false },
    placeholder: { type: String, default: '' },
    companyId: { type: String, default: undefined },
    toCompanyId: { type: [String, Number], default: undefined },
    configId: { type: [String, Number], default: undefined },
    source: { type: String, default: '' },
    maxTagCount: { type: [String, Number], default: undefined },
})
// 默认值：multiple 用 []，单选用 undefined（antdv 单选模式 value 期望标量，空数组会显示异常）
const selected = defineModel({ default: () => undefined })
// identifier 无默认值：未绑定时 props.identifier 为 undefined（内部自维护），绑定时为外部传入值（编辑回显/提交）
const identifier = defineModel('identifier')
const emit = defineEmits(['change'])

const appStore = useAppStore()
const treeData = ref([])

async function loadTree() {
    try {
        let res
        if (props.toCompanyId !== undefined) {
            // 广告分润场景：等待用户选择分润企业后再加载
            if (!props.toCompanyId) {
                treeData.value = []
                return
            }
            res = await getAvailableAppList({
                toCompanyId: props.toCompanyId,
                configId: props.configId,
                // 平台代企业操作：按所选 App 企业取可用应用
                companyId: props.companyId || undefined,
            })
        } else if (props.source === 'orderSearch') {
            // 增值订单搜索栏场景：非平台管理员由后端合并分润配置中的应用
            const comp = props.companyId || appStore.companyId
            res = await getVasOrderAppOptions({ companyId: comp })
        } else {
            const comp = props.companyId || appStore.companyId
            res = await getAllAppWithPlatforms(comp)
        }
        if (res.code !== 0 || !Array.isArray(res.data)) return

        treeData.value = res.data.map(app => {
            const platforms = app.platforms || []
            const hasPlatforms = platforms.length > 0
            return {
                id: 'app-' + app.appCode,
                label: hasPlatforms ? app.appName : `${app.appName}（暂无平台）`,
                disabled: !hasPlatforms,
                // 父节点只可展开不可选中（复刻原版 el-tree-select 单选行为），仅叶子平台节点可选
                selectable: false,
                children: platforms.map(p => ({
                    id: p.id,
                    label: `${app.appName} - ${platformTypeKV[p.platformType] || '未知'} · ${Ragionkv[p.region] || ''}`,
                    identifier: p.appId ?? p.id,
                })),
            }
        })
    } catch { /* ignore */ }
}

// antdv a-tree-select 的 filterTreeNode 返回 boolean（沿用原有模糊匹配逻辑）
function filterNode(input, node) {
    if (!input) return true
    return String(node.label || '').toLowerCase().includes(String(input).toLowerCase())
}

function handleChange(val) {
    // 归一化：antdv tree-select 在 multiple + treeCheckable 下，取消最后一个勾选（点 clear / 反选）时
    // value 可能退化为单个标量而非数组（源码 triggerChange: mergedMultiple ? returnValues : returnValues[0]），
    // 这里强制还原为数组，保证外部 v-model 恒为 string[]（表单 type:'array', min:1 校验依赖此契约）
    const ids = props.multiple ? (Array.isArray(val) ? val : (val ? [val] : [])) : (Array.isArray(val) ? (val.length ? [val[val.length - 1]] : []) : (val ? [val] : []))
    if (props.multiple) selected.value = ids
    const allLeaves = treeData.value.flatMap(app => app.children || [])
    const matched = ids.map(id => {
        const node = allLeaves.find(n => n.id === id)
        return node?.identifier ?? null
    }).filter(Boolean)
    identifier.value = props.multiple ? matched : (matched[0] ?? null)
    emit('change', props.multiple ? ids : (ids[0] ?? null))
}

// 编辑回填：当外部传入identifier时，反向查找tree node id回填selected
// 注意：identifier 由 handleChange 内部维护（父组件不绑 v-model:identifier 时），
// 若 watchEffect 依赖 identifier，用户交互后会立即被本逻辑用旧值覆盖 selected。
// 故仅监听【外部传入的 identifier】回填（props 变更），内部自维护时跳过。
watch([() => props.identifier, () => props.multiple, () => treeData.value], () => {
    if (props.identifier === undefined) return
    if (!treeData.value.length) return
    const ids = Array.isArray(props.identifier) ? props.identifier : (props.identifier ? [props.identifier] : [])
    if (!ids.length) {
        // 外部将 identifier 置空（如搜索栏重置）时，需同步清空内部选中态，
        // 否则 selected 残留导致选择框仍显示旧值
        selected.value = props.multiple ? [] : undefined
        return
    }
    const allLeaves = treeData.value.flatMap(app => app.children || [])
    const matched = ids
        .map(id => allLeaves.find(n => n.identifier === id))
        .filter(Boolean)
        .map(n => n.id)
    if (matched.length) {
        selected.value = props.multiple ? matched : matched[0]
    }
})

loadTree()
watch(() => [props.companyId, props.toCompanyId, props.configId, props.source], () => loadTree())
</script>
