<template>
    <div class="tce">
        <!-- 左栏：可选套餐（按套餐自身的 promo_category 分组，仅用于挑选） -->
        <div class="tce-col">
            <div class="tce-col-title">可选套餐</div>
            <a-input v-model:value="keyword" allow-clear size="small" placeholder="搜索套餐名称 / 套餐ID" />
            <div class="tce-list">
                <div v-for="g in filteredGroups" :key="g.key" class="tce-group">
                    <div class="tce-group-title">
                        {{ g.name }}<span class="muted">（{{ g.items.length }}）</span>
                    </div>
                    <label v-for="p in g.items" :key="p.packageId" class="tce-item">
                        <a-checkbox :checked="checked.includes(String(p.packageId))"
                            @change="(e) => togglePack(p.packageId, e.target.checked)" />
                        <span class="tce-item-name">{{ p.name }}</span>
                        <span class="muted">{{ p.packageId }}</span>
                    </label>
                </div>
                <div v-if="!filteredGroups.length" class="tce-empty muted">没有可选套餐</div>
            </div>
        </div>

        <!-- 中栏：转移 -->
        <div class="tce-mid">
            <a-button type="primary" size="small" :disabled="!checked.length" @click="addToActive">
                加入 →
            </a-button>
            <a-button size="small" :disabled="!checked.length" @click="removeFromAll">← 移出</a-button>
        </div>

        <!-- 右栏：目标分类（策略私有，顺序即 C 端展示顺序） -->
        <div class="tce-col">
            <div class="tce-col-title">
                目标分类
                <a-button type="link" size="small" @click="addCategory">+ 新建分类</a-button>
            </div>
            <div class="tce-list">
                <div v-for="(c, i) in categories" :key="c.name" class="tce-cat"
                    :class="{ active: activeName === c.name }" @click="activeName = c.name">
                    <div class="tce-cat-head">
                        <a-checkbox :checked="selected.includes(c.name)" :title="'本行是否投放该分类'"
                            @change="(e) => toggleSelect(c.name, e.target.checked)" />
                        <a-input :value="c.name" size="small" class="tce-cat-name" :bordered="false"
                            @change="(e) => renameCategory(i, e.target.value)" @click.stop />
                        <span class="muted">（{{ (c.packageIds || []).length }}）</span>
                        <a-space :size="0">
                            <a-button type="link" size="small" :disabled="i === 0" @click.stop="move(i, -1)">
                                ↑
                            </a-button>
                            <a-button type="link" size="small" :disabled="i === categories.length - 1"
                                @click.stop="move(i, 1)">↓</a-button>
                            <a-button type="link" size="small" danger @click.stop="removeCategory(i)">删</a-button>
                        </a-space>
                    </div>
                    <div class="tce-chips">
                        <a-tag v-for="pid in c.packageIds" :key="pid" closable @close="removePack(c, pid)">
                            {{ packName(pid) }}
                        </a-tag>
                        <span v-if="!(c.packageIds || []).length" class="muted">
                            先点左侧套餐，再按「加入 →」
                        </span>
                    </div>
                </div>
                <div v-if="!categories.length" class="tce-empty muted">
                    还没有目标分类。点「+ 新建分类」，再把左侧套餐加进来。
                </div>
            </div>
        </div>
    </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { App } from 'antdv-next'
import { getAvailablePackages } from '@/api/operation/promo.js'

const props = defineProps({
    // 目标分类：[{ name, packageIds: [] }]
    categories: { type: Array, default: () => [] },
    // 本行投放的分类名，顺序即展示顺序
    selected: { type: Array, default: () => [] },
})

const emit = defineEmits(['update:categories', 'update:selected'])

const { message } = App.useApp()

const keyword = ref('')
const checked = ref([])
const activeName = ref('')
const packages = ref([])

// 左栏按套餐自身分类分组（仅挑选用，与目标分类无关）
const groups = computed(() => {
    const map = new Map()
    for (const p of packages.value) {
        const key = p.categoryName || '未分类'
        if (!map.has(key)) map.set(key, { key, name: key, items: [] })
        map.get(key).items.push(p)
    }
    return [...map.values()]
})

const filteredGroups = computed(() => {
    const kw = keyword.value.trim().toLowerCase()
    if (!kw) return groups.value
    return groups.value
        .map((g) => ({
            ...g,
            items: g.items.filter(
                (p) => String(p.name || '').toLowerCase().includes(kw)
                    || String(p.packageId).includes(kw),
            ),
        }))
        .filter((g) => g.items.length)
})

const packMap = computed(() => {
    const m = {}
    for (const p of packages.value) m[String(p.packageId)] = p.name
    return m
})

function packName(pid) {
    return packMap.value[String(pid)] || `套餐#${pid}`
}

function setCategories(list) {
    emit('update:categories', list)
}

function setSelected(list) {
    emit('update:selected', list)
}

function togglePack(pid, on) {
    const id = String(pid)
    if (on) {
        if (!checked.value.includes(id)) checked.value = [...checked.value, id]
    } else {
        checked.value = checked.value.filter((x) => x !== id)
    }
}

function addCategory() {
    const name = nextCategoryName()
    setCategories([...props.categories, { name, packageIds: [] }])
    activeName.value = name
}

function nextCategoryName() {
    const used = new Set(props.categories.map((c) => c.name))
    let i = props.categories.length + 1
    let name = `目标分类 ${i}`
    while (used.has(name)) {
        i += 1
        name = `目标分类 ${i}`
    }
    return name
}

function renameCategory(i, value) {
    const name = String(value || '').trim()
    const old = props.categories[i]
    if (!old) return
    if (!name) {
        message.warning('分类名称不能为空')
        return
    }
    if (props.categories.some((c, idx) => idx !== i && c.name === name)) {
        message.warning(`目标分类「${name}」已存在，策略内名称需唯一`)
        return
    }
    if (name === old.name) return
    const list = props.categories.map((c, idx) => (idx === i ? { ...c, name } : c))
    setCategories(list)
    // 同步本行引用与当前选中态
    setSelected(props.selected.map((n) => (n === old.name ? name : n)))
    if (activeName.value === old.name) activeName.value = name
}

function removeCategory(i) {
    const target = props.categories[i]
    setCategories(props.categories.filter((_, idx) => idx !== i))
    if (target) setSelected(props.selected.filter((n) => n !== target.name))
}

function move(i, delta) {
    const j = i + delta
    if (j < 0 || j >= props.categories.length) return
    const list = [...props.categories]
    const tmp = list[i]
    list[i] = list[j]
    list[j] = tmp
    setCategories(list)
}

function addToActive() {
    if (!props.categories.length) {
        message.warning('请先新建一个目标分类')
        return
    }
    let target = props.categories.find((c) => c.name === activeName.value)
    if (!target) {
        target = props.categories[0]
        activeName.value = target.name
    }
    const list = props.categories.map((c) => {
        if (c.name !== target.name) return c
        const ids = [...(c.packageIds || [])]
        for (const id of checked.value) if (!ids.includes(id)) ids.push(id)
        return { ...c, packageIds: ids }
    })
    setCategories(list)
    if (!props.selected.includes(target.name)) setSelected([...props.selected, target.name])
    checked.value = []
}

function removeFromAll() {
    const drop = new Set(checked.value)
    setCategories(props.categories.map((c) => ({
        ...c,
        packageIds: (c.packageIds || []).filter((pid) => !drop.has(String(pid))),
    })))
    checked.value = []
}

function removePack(cat, pid) {
    setCategories(props.categories.map((c) => (c.name === cat.name
        ? { ...c, packageIds: (c.packageIds || []).filter((x) => String(x) !== String(pid)) }
        : c)))
}

function toggleSelect(name, on) {
    if (on) {
        if (!props.selected.includes(name)) setSelected([...props.selected, name])
    } else {
        setSelected(props.selected.filter((n) => n !== name))
    }
}

onMounted(async () => {
    try {
        const res = await getAvailablePackages({ page: 1, pageSize: 1000 })
        if (res.code === 0) packages.value = res.data?.list || []
    } catch { /* 拉取失败时左栏为空，不阻断编辑 */ }
})
</script>

<style scoped>
.tce {
    display: flex;
    gap: 10px;
    align-items: stretch;
    border: 1px solid #ebeef5;
    border-radius: 4px;
    padding: 8px;
    background: #fafbfc;
}

.tce-col {
    flex: 1;
    min-width: 0;
}

.tce-col-title {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 6px;
    font-weight: 600;
    font-size: 12px;
    color: #303133;
}

.tce-list {
    margin-top: 6px;
    max-height: 260px;
    overflow-y: auto;
    background: #fff;
    border: 1px solid #ebeef5;
    border-radius: 4px;
    padding: 6px;
}

.tce-group + .tce-group {
    margin-top: 8px;
}

.tce-group-title {
    font-size: 12px;
    color: #606266;
    font-weight: 600;
    margin-bottom: 4px;
}

.tce-item {
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 2px 0;
    font-size: 12px;
    cursor: pointer;
}

.tce-item-name {
    flex: 1;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.tce-mid {
    display: flex;
    flex-direction: column;
    justify-content: center;
    gap: 8px;
    width: 76px;
    flex: 0 0 76px;
}

.tce-cat {
    border: 1px solid #ebeef5;
    border-radius: 4px;
    padding: 4px 6px;
    cursor: pointer;
}

.tce-cat.active {
    border-color: #1677ff;
    background: #f0f7ff;
}

.tce-cat + .tce-cat {
    margin-top: 6px;
}

.tce-cat-head {
    display: flex;
    align-items: center;
    gap: 4px;
}

.tce-cat-name {
    flex: 1;
    font-weight: 600;
    font-size: 12px;
    padding: 0;
}

.tce-chips {
    margin-top: 4px;
    display: flex;
    flex-wrap: wrap;
    gap: 4px;
}

.tce-empty {
    padding: 12px;
    text-align: center;
    font-size: 12px;
}

.muted {
    color: #909399;
    font-size: 12px;
}
</style>
