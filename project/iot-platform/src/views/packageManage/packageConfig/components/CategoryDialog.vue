<script setup>
import { App } from 'antdv-next'
import uploadOnceImage from '@/components/upload/uploadOnceImage.vue'
import { CloseOutlined, SaveOutlined } from '@antdv-next/icons'
import {
    getPackageCategoryTree,
    addPackageCategory,
    updatePackageCategory,
} from '@/api/packages/packageCategory.js'

const { message } = App.useApp()

const show = defineModel('show', { default: false })
const props = defineProps({
    parentId: { type: [String, Number], default: '' },
    /** 编辑时传入，有 id 则为编辑模式 */
    editData: { type: Object, default: null },
})
const emit = defineEmits(['success'])

const formRef = ref()
const submitting = ref(false)
const categoryTree = ref([])

const form = reactive({
    id: '',
    parentId: undefined,
    name: '',
    icon: '',
    sort: 1,
})

const rules = {
    name: [{ required: true, message: '请输入分类名称', trigger: 'blur' }],
    sort: [{ required: true, message: '请输入排序值', trigger: 'blur' }],
}

const dialogTitle = computed(() => form.id ? '编辑分类' : '添加分类')

// 将分类树数据转换为 a-tree-select 需要的 { value, title, children } 结构
const treeSelectData = computed(() => {
    const transform = (list) => (list || []).map(item => ({
        value: item.id,
        title: item.name,
        children: transform(item.children),
    }))
    return transform(categoryTree.value)
})

// 加载分类树（用于父级选择）
async function loadTree() {
    try {
        const res = await getPackageCategoryTree()
        if (res.code === 0) {
            categoryTree.value = res.data.list || []
        }
    } catch { /* ignore */ }
}

// 弹窗打开时初始化
watch(show, (val) => {
    if (!val) return
    loadTree()
    if (props.editData?.id) {
        Object.assign(form, {
            id: props.editData.id,
            parentId: props.editData.parentId || undefined,
            name: props.editData.name || '',
            icon: props.editData.icon || '',
            sort: props.editData.sort ?? 1,
        })
    } else {
        form.id = ''
        form.parentId = props.parentId || undefined
        form.name = ''
        form.icon = ''
        form.sort = 1
    }
})

// 提交
async function handleSubmit() {
    await formRef.value?.validate()
    submitting.value = true
    try {
        const fn = form.id ? updatePackageCategory : addPackageCategory
        const res = await fn({ ...toRaw(form) })
        if (res.code === 0) {
            message.success(form.id ? '编辑成功' : '添加成功')
            show.value = false
            emit('success')
        }
    } finally {
        submitting.value = false
    }
}
</script>

<template>
    <a-modal v-model:open="show" :title="dialogTitle" :width="520"
        :mask="{ closable: false }" destroy-on-hidden>
        <a-form ref="formRef" :model="form" :rules="rules" layout="vertical">
            <a-form-item label="父级分类" name="parentId">
                <a-tree-select v-model:value="form.parentId" :tree-data="treeSelectData"
                    show-search tree-node-filter-prop="title" allow-clear
                    placeholder="请选择父级分类" style="width: 100%" />
                <div class="text-gray-400 text-12 mt-4">若不选择则作为一级分类</div>
            </a-form-item>

            <a-form-item label="分类名称" name="name">
                <a-input v-model:value="form.name" placeholder="例如：云存储套餐" :maxlength="20"
                    show-count />
            </a-form-item>

            <a-row :gutter="24">
                <a-col :span="12">
                    <a-form-item label="分类图标" name="icon">
                        <div class="flex flex-col">
                            <uploadOnceImage v-model="form.icon" size="100" />
                            <div class="text-gray-400 text-12">建议尺寸 80*80</div>
                        </div>
                    </a-form-item>
                </a-col>
                <a-col :span="12">
                    <a-form-item label="排序值" name="sort">
                        <a-input-number v-model:value="form.sort" :min="1" :max="9999"
                            style="width: 100%" />
                        <div class="text-gray-400 text-12 mt-4">数字越小越靠前展示</div>
                    </a-form-item>
                </a-col>
            </a-row>
        </a-form>

        <template #footer>
            <a-button @click="show = false"><template #icon><CloseOutlined /></template>取消</a-button>
            <a-button type="primary" :loading="submitting" @click="handleSubmit"><template #icon><SaveOutlined /></template>保存</a-button>
        </template>
    </a-modal>
</template>
