<script setup>
import { computed, reactive, ref, watch } from 'vue'
import { App } from 'antdv-next'
import { CloseOutlined, SaveOutlined } from '@antdv-next/icons'
import { saveCategory } from '@/api/flowPool/package.js'

const { message } = App.useApp()

const show = defineModel('show', { default: false })
const props = defineProps({
    companyId: { type: String, default: '0' },
    parentId: { type: [String, Number], default: 0 },
    /** 一级分类列表，用于选择父级（仅支持两级） */
    rootCategories: { type: Array, default: () => [] },
    /** 编辑时传入 */
    editData: { type: Object, default: null },
})
const emit = defineEmits(['success'])

const formRef = ref()
const submitting = ref(false)

const form = reactive({
    id: 0,
    parentId: 0,
    name: '',
    sort: 1,
    status: 1,
})

const rules = {
    name: [{ required: true, message: '请输入分类名称', trigger: 'blur' }],
    sort: [{ required: true, message: '请输入排序值', trigger: 'change' }],
}

const dialogTitle = computed(() => (form.id ? '编辑分类' : '添加分类'))

const parentOptions = computed(() => {
    return (props.rootCategories || [])
        .filter((item) => item.id !== form.id)
        .map((item) => ({ label: item.name, value: item.id }))
})

watch(show, (val) => {
    if (!val) return
    if (props.editData?.id) {
        Object.assign(form, {
            id: props.editData.id,
            parentId: props.editData.parentId || 0,
            name: props.editData.name || '',
            sort: props.editData.sort ?? 1,
            status: props.editData.status || 1,
        })
    } else {
        form.id = 0
        form.parentId = Number(props.parentId) || 0
        form.name = ''
        form.sort = 1
        form.status = 1
    }
})

async function handleSubmit() {
    try {
        await formRef.value?.validate()
    } catch {
        return
    }
    submitting.value = true
    try {
        const res = await saveCategory({
            id: form.id || undefined,
            companyId: props.companyId,
            parentId: form.parentId || 0,
            name: form.name.trim(),
            sort: Number(form.sort) || 1,
            status: form.status,
        })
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
    <a-modal v-model:open="show" :title="dialogTitle" :width="480" destroy-on-hidden :mask="{ closable: false }">
        <a-form ref="formRef" :model="form" :rules="rules" layout="vertical">
            <a-form-item label="父级分类" name="parentId">
                <a-select v-model:value="form.parentId" :options="parentOptions" allow-clear placeholder="不选则为一级分类" />
                <div class="text-gray-400 text-12 mt-4">套餐分类最多两级</div>
            </a-form-item>
            <a-form-item label="分类名称" name="name">
                <a-input v-model:value="form.name" placeholder="请输入分类名称" :maxlength="20" show-count />
            </a-form-item>
            <a-form-item label="排序" name="sort">
                <a-input-number v-model:value="form.sort" :min="1" :max="9999" style="width: 100%" />
                <div class="text-gray-400 text-12 mt-4">数字越小越靠前</div>
            </a-form-item>
        </a-form>
        <template #footer>
            <a-button @click="show = false">
                <template #icon><CloseOutlined /></template>取消
            </a-button>
            <a-button type="primary" :loading="submitting" @click="handleSubmit">
                <template #icon><SaveOutlined /></template>保存
            </a-button>
        </template>
    </a-modal>
</template>
