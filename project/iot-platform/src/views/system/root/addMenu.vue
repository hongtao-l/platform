<script setup>
import { ref, reactive, watch } from 'vue'
import { App } from 'antdv-next'
import { CheckOutlined, CloseOutlined } from '@antdv-next/icons'
import { createMenu, getMenus, getMenu, updateMenu } from '@/api/system/menu.js'

const { message } = App.useApp()

const props = defineProps({
    menuId: { type: [Number, String], default: null },
    parentId: { type: [Number, String], default: 0 }
})
const emit = defineEmits(['success'])
const visible = defineModel({ type: Boolean })

const formRef = ref()
const loading = ref(false)
const isEdit = ref(false)
const dialogTitle = ref('新增菜单')
const menuTreeData = ref([])

const defaultForm = () => ({
    menuName: '',
    icon: '',
    parentId: 0,
    path: '',
    perms: '',
    orderNum: 0,
    status: 1,
    menuType: 2,
    remark: '',
    isVisible: 0,
    url: '',
    identifyTags: [],
})

const form = reactive(defaultForm())

const rules = {
    menuName: [{ required: true, message: '请输入菜单名称', trigger: 'blur' }],
    url: [{ required: true, message: '请输入URL地址', trigger: 'blur' }],
    remark: [{
        validator: (_, value) => {
            if (form.menuType === 2 && !String(value || '').trim()) {
                return Promise.reject(new Error('请输入菜单说明'))
            }
            return Promise.resolve()
        },
        trigger: 'blur'
    }]
}

// 菜单类型 options（a-radio-group 用 :options + option-type）
const menuTypeOptions = [
    { value: 1, label: '目录' },
    { value: 2, label: '菜单' },
    { value: 3, label: '按钮/操作' },
    { value: 4, label: 'URL' },
]
const isVisibleOptions = [
    { value: 1, label: '是' },
    { value: 0, label: '否' },
]
const statusOptions = [
    { value: 1, label: '启用' },
    { value: 0, label: '停用' },
]

function handleMenuTypeChange() {
    form.identifyTags = []
    formRef.value?.clearValidate('remark')
}

watch(visible, async (val) => {
    if (!val) return
    // 重置表单
    Object.assign(form, defaultForm())
    formRef.value?.clearValidate()

    // 加载菜单树（tree-select 通过 fieldNames 直接映射 menuName/id/children）
    try {
        const res = await getMenus()
        if (res.code === 0 && Array.isArray(res.data)) {
            menuTreeData.value = [{ menuName: '主菜单', id: 0, children: res.data }]
        }
    } catch (e) { console.error('获取菜单树失败:', e) }

    if (props.menuId) {
        isEdit.value = true
        dialogTitle.value = '编辑菜单'
        await loadDetail(props.menuId)
    } else {
        isEdit.value = false
        dialogTitle.value = '新增菜单'
        form.parentId = Number(props.parentId) || 0
    }
})

async function loadDetail(id) {
    try {
        const res = await getMenu(id)
        if (res.code === 0 && res.data) {
            const d = res.data
            Object.assign(form, {
                id: parseInt(id),
                menuName: d.menuName || '',
                icon: d.icon || '',
                parentId: d.parentId || 0,
                path: d.path || '',
                perms: d.perms || '',
                orderNum: d.orderNum || 0,
                status: d.status ?? 1,
                menuType: d.menuType || 2,
                remark: d.remark || '',
                isVisible: d.isVisible ?? 0,
                identifyTags: d.identifyTags || [],
                url: d.url || ''
            })
        }
    } catch (e) {
        message.error('获取菜单详情失败')
    }
}

async function handleSubmit() {
    if (!formRef.value) return
    await formRef.value.validate()
    // 兜底：仅类型=菜单允许辨识标签，非菜单类型强制清空避免残留导致后端校验失败
    if (form.menuType !== 2) form.identifyTags = []
    loading.value = true
    try {
        const res = isEdit.value ? await updateMenu(form) : await createMenu(form)
        if (res.code === 0 || res.data) {
            message.success(isEdit.value ? '菜单编辑成功' : '菜单添加成功')
            visible.value = false
            emit('success')
        }
    } catch (e) {
        console.error('操作菜单错误:', e)
    } finally {
        loading.value = false
    }
}
</script>

<template>
    <a-modal v-model:open="visible" :title="dialogTitle" width="600px" :mask="{ closable: false }" destroy-on-hidden>
        <a-form ref="formRef" :model="form" :rules="rules" :label-col="{ span: 5 }">
            <a-form-item label="菜单名称" name="menuName">
                <a-input v-model:value="form.menuName" placeholder="请输入" />
            </a-form-item>
            <a-form-item label="菜单图标">
                <a-input v-model:value="form.icon" placeholder="请输入图标名称" />
            </a-form-item>
            <a-form-item label="上级菜单">
                <a-tree-select v-model:value="form.parentId" :tree-data="menuTreeData"
                    :field-names="{ label: 'menuName', value: 'id', children: 'children' }"
                    placeholder="不选择默认为顶级菜单" allow-clear style="width: 100%" />
            </a-form-item>
            <a-form-item label="权限标识">
                <a-input v-model:value="form.perms" placeholder="请输入" />
                <div class="form-tip">用于同步本地组件，设置即需校验。如：'system:user:list'</div>
            </a-form-item>
            <a-form-item label="菜单类型" name="menuType">
                <a-radio-group v-model:value="form.menuType" :options="menuTypeOptions" option-type="button"
                    @change="handleMenuTypeChange" />
            </a-form-item>
            <a-form-item v-if="form.menuType === 4" label="URL地址" name="url">
                <a-input v-model:value="form.url" placeholder="请输入完整URL地址，如：https://example.com" />
                <div class="form-tip">外部链接地址，点击菜单时将在新窗口打开该URL。</div>
            </a-form-item>
            <a-form-item v-if="form.menuType === 2" label="辨识标签" name="identifyTags">
                <div class="flex flex-col">
                    <a-checkbox-group v-model:value="form.identifyTags"
                        :options="[{ value: 1, label: '平台' }, { value: 2, label: '企业' }]" />
                    <div class="form-tip">标识菜单归属，可多选或留空</div>
                </div>
            </a-form-item>
            <a-form-item label="排序">
                <a-input-number v-model:value="form.orderNum" placeholder="请输入" style="width: 100%" />
                <div class="form-tip">按从小到大顺序展示。默认为空，排序相同(包含空)按创建时间排序。</div>
            </a-form-item>
            <a-form-item label="菜单说明" name="remark">
                <a-textarea v-model:value="form.remark" :rows="3" placeholder="请输入菜单说明" />
            </a-form-item>
            <a-form-item label="是否隐藏" name="isVisible">
                <a-radio-group v-model:value="form.isVisible" :options="isVisibleOptions" />
            </a-form-item>
            <a-form-item label="菜单状态" name="status">
                <a-radio-group v-model:value="form.status" :options="statusOptions" />
            </a-form-item>
        </a-form>
        <template #footer>
            <a-button @click="visible = false" :disabled="loading"><template #icon><CloseOutlined /></template>取消</a-button>
            <a-button type="primary" @click="handleSubmit" :loading="loading"><template #icon>
                    <CheckOutlined />
                </template>提交</a-button>
        </template>
    </a-modal>
</template>

<style scoped>
.form-tip {
    font-size: 12px;
    color: #909399;
    line-height: 1.5;
    margin-top: 4px;
}
</style>
