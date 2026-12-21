<script setup>
import { App } from 'antdv-next'
import { getPackageCategoryTree } from '@/api/packages/packageCategory.js'
import { movePackageCategory } from '@/api/packages/package.js'
import { CheckOutlined, CloseOutlined } from '@antdv-next/icons'

const { message } = App.useApp()

const show = defineModel('show', { default: false })
const props = defineProps({
    /** 已选中的套餐行 */
    packages: { type: Array, default: () => [] },
})
const emit = defineEmits(['success'])

const submitting = ref(false)
const categoryTree = ref([])
const targetCategoryId = ref('')

// 将分类树数据转换为 a-tree-select 需要的 { value, title, children } 结构
const treeSelectData = computed(() => {
    const transform = (list) => (list || []).map(item => ({
        value: item.id,
        title: item.name,
        children: transform(item.children),
    }))
    return transform(categoryTree.value)
})

async function loadCategoryTree() {
    try {
        const res = await getPackageCategoryTree()
        if (res.code === 0) categoryTree.value = res.data.list || []
    } catch { /* ignore */ }
}

watch(show, (val) => {
    if (!val) return
    targetCategoryId.value = ''
    loadCategoryTree()
})

async function handleConfirm() {
    if (!targetCategoryId.value) {
        message.warning('请选择目标分类')
        return
    }
    submitting.value = true
    try {
        const res = await movePackageCategory({
            packageIds: props.packages.map(p => p.packageId || p.id),
            categoryId: targetCategoryId.value,
        })
        if (res.code === 0) {
            message.success('移动成功')
            show.value = false
            emit('success')
        }
    } finally {
        submitting.value = false
    }
}
</script>

<template>
    <a-modal v-model:open="show" title="移动分类" :width="460"
        :mask="{ closable: false }" destroy-on-hidden>
        <div class="mb-16">
            已选择 <span class="font-600">{{ packages.length }}</span> 个套餐，请选择目标分类：
        </div>
        <a-tree-select v-model:value="targetCategoryId" :tree-data="treeSelectData"
            show-search tree-node-filter-prop="title" allow-clear
            placeholder="请选择目标分类" style="width: 100%" />
        <template #footer>
            <a-button @click="show = false"><template #icon><CloseOutlined /></template>取消</a-button>
            <a-button type="primary" :loading="submitting" @click="handleConfirm"><template #icon><CheckOutlined /></template>确定</a-button>
        </template>
    </a-modal>
</template>
