<template>
    <div class="category-panel">
        <div class="category-panel-header">
            <span class="category-panel-title">服务分类</span>
            <a-button type="primary" size="small" @click="onAdd">
                <template #icon><PlusOutlined /></template>新建分类
            </a-button>
        </div>
        <a-spin :spinning="loading">
            <div class="category-list">
                <div
                    v-for="item in categoryList"
                    :key="item.id"
                    class="category-item"
                    :class="{ active: modelValue === item.id }"
                    @click="selectCategory(item)"
                >
                    <FolderOutlined class="mr-6" />
                    <span class="category-item-name">{{ item.name }}</span>
                    <a-tag v-if="item.isDefault == 1" color="warning" class="ml-4 flex-shrink-0">默认</a-tag>
                    <span class="category-item-count">{{ item.serviceCount }}</span>
                    <div v-if="item.isDefault != 1" class="category-item-actions">
                        <EditOutlined class="action-btn" @click.stop="onEdit(item)" />
                    </div>
                </div>
            </div>
        </a-spin>

        <a-modal
            v-model:open="dialogShow"
            :title="dialogTitle"
            :width="400"
            :mask="{ closable: false }"
            destroy-on-hidden
        >
            <a-form ref="formRef" :model="form" :rules="rules" layout="vertical">
                <a-form-item label="分类名称" name="name">
                    <a-input v-model:value="form.name" placeholder="请输入分类名称" :maxlength="64" />
                </a-form-item>
                <a-form-item label="排序号" name="sort">
                    <a-input-number v-model:value="form.sort" :min="0" :max="9999" placeholder="排序号" style="width: 100%" />
                </a-form-item>
            </a-form>
            <template #footer>
                <a-button @click="dialogShow = false"><template #icon><CloseOutlined /></template>取消</a-button>
                <a-button type="primary" :loading="submitting" @click="onSubmit"><template #icon><CheckOutlined /></template>确定</a-button>
            </template>
        </a-modal>
    </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { App } from 'antdv-next'
import { FolderOutlined, EditOutlined, PlusOutlined, CheckOutlined, CloseOutlined } from '@antdv-next/icons'
import {
    getPackageServiceCategoryList,
    addPackageServiceCategory,
    updatePackageServiceCategory,
} from '@/api/packages/packageService.js'
import { useRoute } from 'vue-router'

const { message } = App.useApp()

const props = defineProps({
    modelValue: { default: null },
})
const emit = defineEmits(['update:modelValue', 'change'])

const route = useRoute()
const loading = ref(false)
const categoryList = ref([])
const dialogShow = ref(false)
const dialogEditData = ref(null)
const submitting = ref(false)
const formRef = ref()

const form = reactive({
    name: '',
    sort: 0,
})

const rules = {
    name: [{ required: true, message: '请输入分类名称', trigger: 'blur' }],
}

const dialogTitle = computed(() => (dialogEditData.value ? '编辑分类' : '新建分类'))

async function loadCategories(keepActive = false) {
    loading.value = true
    try {
        const res = await getPackageServiceCategoryList()
        if (res.code === 0) {
            categoryList.value = res.data?.list || []
            if (!keepActive || !props.modelValue) {
                const preselect =
                    route.query.categoryId
                        ? categoryList.value.find(c => String(c.id) === String(route.query.categoryId))
                        : categoryList.value.find(c => c.isDefault == 1) || categoryList.value[0]
                if (preselect) {
                    emit('update:modelValue', preselect.id)
                    emit('change', preselect.id, preselect)
                }
            }
        }
    } finally {
        loading.value = false
    }
}

function selectCategory(item) {
    emit('update:modelValue', item.id)
    emit('change', item.id, item)
}

function onAdd() {
    dialogEditData.value = null
    form.name = ''
    form.sort = 0
    dialogShow.value = true
}

function onEdit(item) {
    dialogEditData.value = item
    form.name = item.name
    form.sort = item.sort
    dialogShow.value = true
}

async function onSubmit() {
    const valid = await formRef.value.validate().catch(() => false)
    if (!valid) return
    submitting.value = true
    try {
        if (dialogEditData.value) {
            await updatePackageServiceCategory({ id: dialogEditData.value.id, name: form.name, sort: form.sort })
            message.success('编辑成功')
        } else {
            await addPackageServiceCategory({ name: form.name, sort: form.sort })
            message.success('创建成功')
        }
        dialogShow.value = false
        await loadCategories(true)
    } finally {
        submitting.value = false
    }
}

onMounted(() => loadCategories())
defineExpose({ loadCategories })
</script>

<style scoped>
.category-panel {
    width: 240px;
    flex-shrink: 0;
    border-right: 1px solid #e4e7ed;
    padding-right: 12px;
    margin-right: 16px;
}

.category-panel-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding-bottom: 12px;
    border-bottom: 1px solid #f0f0f0;
    margin-bottom: 8px;
}

.category-panel-title {
    font-size: 15px;
    font-weight: 600;
    color: #303133;
}

.category-list {
    min-height: 60px;
}

.category-item {
    display: flex;
    align-items: center;
    padding: 8px 10px;
    border-radius: 4px;
    cursor: pointer;
    transition: background 0.15s;
}

.category-item:hover {
    background: #f5f7fa;
}

.category-item.active {
    background: #ecf5ff;
    color: #409eff;
}

.category-item-name {
    flex: 1;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-size: 14px;
}

.category-item-count {
    font-size: 12px;
    color: #909399;
    margin-left: 6px;
    flex-shrink: 0;
}

.category-item-actions {
    display: none;
    align-items: center;
    gap: 4px;
    flex-shrink: 0;
    margin-left: 6px;
}

.category-item:hover .category-item-actions {
    display: flex;
}

.action-btn {
    cursor: pointer;
    font-size: 14px;
    color: #409eff;
    padding: 2px;
}

.action-btn.danger {
    color: #f56c6c;
}

.action-btn.disabled {
    color: #c0c4cc;
    cursor: not-allowed;
}
</style>
