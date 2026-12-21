<script setup>
import { ref, computed } from 'vue'
import { DeleteOutlined, PlusOutlined } from '@antdv-next/icons'
import { groupOptions } from '../constants.js'
import TargetCategoryEditor from './TargetCategoryEditor.vue'

const props = defineProps({
    // 投放单元可选项：区域（domestic/overseas）+ 策略勾选的国家
    units: { type: Array, default: () => [] },
    // 用户分群：value 为分群编码
    segments: { type: Array, default: () => [] },
    // 套餐组合：value 为组合ID
    combos: { type: Array, default: () => [] },
    // 活动地址库：value 为地址ID
    addresses: { type: Array, default: () => [] },
    showAddress: { type: Boolean, default: false },
    // 只允许套餐组合（活动位）：隐藏自选套餐入口
    comboOnly: { type: Boolean, default: false },
    // 兜底模式：只维护「单元 → 内容」，无分群维度
    fallbackMode: { type: Boolean, default: false },
    disabled: { type: Boolean, default: false },
})

const rules = defineModel('rules', { default: () => [] })
// 策略私有目标分类（原型 ⑲）：[{ name, packageIds }]
const categories = defineModel('categories', { default: () => [] })

const catVisible = ref(false)
const catIndex = ref(-1)
const catSelected = ref([])

// 活动位只投放套餐组合，comboOnly 下隐藏「自选套餐」入口；商城位仍保留两种方式
const contentModeOptions = computed(() => props.comboOnly
    ? [{ label: '套餐组合', value: 1 }]
    : [
        { label: '套餐组合', value: 1 },
        { label: '自选套餐', value: 2 },
    ])

const columns = computed(() => {
    const cols = [
        { key: 'unit', title: '投放单元', width: 130 },
        { key: 'segment', title: '用户分群', width: 180 },
        { key: 'contentMode', title: '内容方式', width: 180 },
        { key: 'content', title: '内容', width: 220 },
    ]
    if (props.showAddress) cols.push({ key: 'address', title: '落地页', width: 200 })
    cols.push({ key: 'sortOrder', title: '排序', width: 100 })
    cols.push({ key: 'action', title: '操作', width: 90 })
    return cols
})

// 表格最小宽度取列宽合计：活动位（含落地页）1100、商城位 900，宽抽屉里不再出现无谓横向滚动
const scrollX = computed(() => columns.value.reduce((sum, c) => sum + (c.width || 0), 0))

// 落地页地址必须含当前行投放单元的 H5，未配置的置灰（原型 ⑬）；按分类分组（原型 ⑭）
function addressOptionsFor(unit) {
    const rows = (props.addresses || []).map((a) => {
        const ok = !unit || !a.units || a.units.includes(unit)
        return ok ? a : { ...a, label: `${a.label}（未配置该单元）`, disabled: true }
    })
    return groupOptions(rows)
}

function addRow() {
    // 兜底模式按单元配置：默认落到第一个还没配过的单元，避免同一单元重复
    const used = new Set(rules.value.map((r) => r.unit))
    const nextUnit = props.fallbackMode ? props.units.find((u) => !used.has(u.value)) : null
    rules.value.push({
        unit: (nextUnit || props.units[0])?.value || 'domestic',
        segmentId: '',
        fallback: props.fallbackMode ? 1 : 0,
        contentMode: 1,
        comboId: undefined,
        packageIds: [],
        categoryNames: [],
        addressId: undefined,
        sortOrder: rules.value.length + 1,
    })
}

function removeRow(index) {
    rules.value.splice(index, 1)
}

// 打开双栏编排：左可选套餐 → 右自定义目标分类（原型 ⑲）
function openCategory(index) {
    if (props.disabled) return
    catIndex.value = index
    catSelected.value = [...(rules.value[index].categoryNames || [])]
    catVisible.value = true
}

function onCategoryOk() {
    if (catIndex.value < 0) {
        catVisible.value = false
        return
    }
    const row = rules.value[catIndex.value]
    row.categoryNames = [...catSelected.value]
    // 平铺 packageIds 由所选分类的套餐并集推导，后端仍按 packageIds 存投放内容
    const nameSet = new Set(row.categoryNames)
    const ids = []
    for (const c of categories.value || []) {
        if (!nameSet.has(c.name)) continue
        for (const pid of c.packageIds || []) {
            const id = String(pid)
            if (!ids.includes(id)) ids.push(id)
        }
    }
    row.packageIds = ids
    if (!props.comboOnly && ids.length > 0) row.contentMode = 2
    catVisible.value = false
}

// 组合变化时清空自选套餐，反之亦然
function onContentModeChange(row) {
    if (row.contentMode === 1) {
        row.packageIds = []
        row.categoryNames = []
    } else {
        row.comboId = undefined
    }
}

// 内容列概要：分类数与套餐数
function fmtCategoryBrief(row) {
    const names = row.categoryNames || []
    const n = (row.packageIds || []).length
    if (!names.length) return '编排投放内容'
    return `${names.length} 个分类 / ${n} 个套餐`
}

defineExpose({ addRow })
</script>

<template>
    <div>
        <a-table :data-source="rules" :columns="columns" bordered size="small"
            :row-key="(record, index) => index" :pagination="false" :scroll="{ x: scrollX }">
            <template #bodyCell="{ column, record, index }">
                <template v-if="column.key === 'unit'">
                    <a-select v-model:value="record.unit" :options="units" :disabled="disabled"
                        style="width: 110px" placeholder="投放单元" />
                </template>
                <template v-else-if="column.key === 'segment'">
                    <a-select v-if="!fallbackMode" v-model:value="record.segmentId" :options="segments"
                        :disabled="disabled" allow-clear show-search option-filter-prop="label"
                        style="width: 160px" placeholder="选择用户分群" />
                    <span v-else class="muted">兜底（全部分群）</span>
                </template>
                <template v-else-if="column.key === 'contentMode'">
                    <span v-if="comboOnly" class="muted">套餐组合</span>
                    <a-radio-group v-else v-model:value="record.contentMode" :disabled="disabled"
                        :options="contentModeOptions" size="small"
                        @change="() => onContentModeChange(record)" />
                </template>
                <template v-else-if="column.key === 'content'">
                    <a-select v-if="comboOnly || record.contentMode === 1" v-model:value="record.comboId"
                        :options="combos" :disabled="disabled" allow-clear show-search option-filter-prop="label"
                        style="width: 200px" placeholder="选择套餐组合" />
                    <div v-else>
                        <a-button size="small" :disabled="disabled" @click="openCategory(index)">
                            {{ fmtCategoryBrief(record) }}
                        </a-button>
                        <div v-if="(record.categoryNames || []).length" class="cat-brief">
                            <a-tag v-for="n in record.categoryNames" :key="n" color="blue">{{ n }}</a-tag>
                        </div>
                    </div>
                </template>
                <template v-else-if="column.key === 'address'">
                    <a-select v-model:value="record.addressId" :options="addressOptionsFor(record.unit)"
                        :disabled="disabled" allow-clear show-search option-filter-prop="label" style="width: 180px"
                        placeholder="选择落地页地址" />
                </template>
                <template v-else-if="column.key === 'sortOrder'">
                    <a-input-number v-model:value="record.sortOrder" :min="0" :disabled="disabled"
                        style="width: 80px" />
                </template>
                <template v-else-if="column.key === 'action'">
                    <a-button type="link" danger size="small" :disabled="disabled"
                        @click="removeRow(index)">
                        <template #icon><DeleteOutlined /></template>删除
                    </a-button>
                </template>
            </template>
        </a-table>

        <div style="margin-top: 8px">
            <a-button type="dashed" size="small" :disabled="disabled" @click="addRow">
                <template #icon><PlusOutlined /></template>{{ fallbackMode ? '添加单元内容' : '添加规则' }}
            </a-button>
            <span class="muted" style="margin-left: 12px">
                {{ fallbackMode
                    ? '每个投放单元只能配置一条兜底内容，覆盖该单元下所有未命中分群的用户'
                    : '同一策略内每个「分群×单元」只能配置一条，且需覆盖所有投放单元' }}
            </span>
        </div>

        <a-modal v-model:open="catVisible" title="投放内容编排（目标分类）" :width="1040" @ok="onCategoryOk">
            <div class="cat-tip">
                左栏挑套餐，中栏加入右栏自定义的目标分类；勾选分类表示本行投放该类，分类顺序即 C 端展示顺序。
                目标分类只服务本策略的投放编排，不影响套餐自身的分类。
            </div>
            <TargetCategoryEditor v-model:categories="categories" v-model:selected="catSelected" />
        </a-modal>
    </div>
</template>

<style scoped>
.muted {
    color: #909399;
    font-size: 12px;
}

.cat-brief {
    margin-top: 4px;
    display: flex;
    flex-wrap: wrap;
    gap: 4px;
}

.cat-tip {
    margin-bottom: 8px;
    padding: 6px 10px;
    border-radius: 4px;
    background: #f4f8ff;
    color: #4a5a75;
    font-size: 12px;
    line-height: 1.6;
}
</style>
