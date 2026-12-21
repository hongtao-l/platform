<script setup>
import { CloseOutlined, SaveOutlined } from '@antdv-next/icons'
import { ref, reactive, computed, nextTick, watch } from 'vue'
import { App } from 'antdv-next'
import { createRole, updateRole, getRoleDetail } from '@/api/system/role.js'
import { getMenus, getMenuTree } from '@/api/system/menu.js'
import { useAppStore } from '@/stores/app.js'
import MenuPermissionPanel from '../components/MenuPermissionPanel.vue'

const { message } = App.useApp()

const appStore = useAppStore()
const formRef = ref()
const loading = ref(false)
const pageLoading = ref(false)

const show = defineModel('show', { default: false })
const props = defineProps({
    editId: { type: [Number, String], default: null },
    applicableCompanyLevel: { type: Number, default: 1 },
})
const emit = defineEmits(['success'])

// 打开时初始化（文档：禁止用 @after-open-change/@open，统一 watch）；关闭时重置表单
watch(show, (val) => { if (val) handleOpen(); else resetForm() })

const isEditMode = computed(() => !!props.editId)
const dialogTitle = computed(() => isEditMode.value ? '编辑角色' : '新增角色')

const form = reactive({
    applicableCompanyLevel: 1,
    companyId: appStore.companyId,
    menuIds: [],
    remark: '',
    roleName: '',
    roleType: 1,
})

// 树勾选状态：受控 v-model，提交时合并 checked + halfChecked
const checkedKeys = ref([])
const halfCheckedKeys = ref([])

const rules = {
    roleName: [{ required: true, message: '请输入角色名称', trigger: 'blur' }],
}

const menuOptions = ref([])

async function loadMenuTree() {
    try {
        const response = await (appStore.superAdminRole ? getMenus() : getMenuTree())
        if (response?.code === 0 && response.data) {
            menuOptions.value = response.data
        }
    } catch { /* ignore */ }
}

async function loadDetail() {
    if (!props.editId) return
    pageLoading.value = true
    try {
        const res = await getRoleDetail(props.editId)
        if (res?.code === 0 && res.data) {
            // 不把 menuIds 赋给 form：由 calcCheckState 按树数据恢复勾选/半选状态，
            // 避免 initial 渲染用全量 ID（含父级）勾选造成闪烁
            const { menuIds, ...rest } = res.data
            Object.assign(form, rest, { menuIds: [] })
            await nextTick()
            // 完整恢复受控状态，保证不修改直接保存时提交数据与后端一致
            const { checkedKeys: ck, halfCheckedKeys: hck } = calcCheckState(menuIds, menuOptions.value)
            checkedKeys.value = ck
            halfCheckedKeys.value = hck
        }
    } catch { /* ignore */ } finally {
        pageLoading.value = false
    }
}

function resetForm() {
    form.applicableCompanyLevel = props.applicableCompanyLevel
    form.companyId = appStore.companyId
    form.menuIds = []
    form.remark = ''
    form.roleName = ''
    form.roleType = 1
    checkedKeys.value = []
    halfCheckedKeys.value = []
}

async function handleOpen() {
    resetForm()
    // 先等菜单树加载完成再回显，避免首次打开时 menuOptions 为空导致 checkedKeys 计算为空（竞态）
    await loadMenuTree()
    if (isEditMode.value) {
        await loadDetail()
    }
}

async function handleSubmit() {
    // 菜单必填：提交时显式校验（避免编辑回显时 form.menuIds 变化误触发表单校验）
    if (!checkedKeys.value.length && !halfCheckedKeys.value.length) {
        message.warning('请配置菜单')
        return
    }
    // 级联模式：全选节点（叶子+全选父级）+ 半选父级 合并提交，保证与回显口径一致
    form.menuIds = [
        ...(checkedKeys.value || []),
        ...(halfCheckedKeys.value || []),
    ]
    await formRef.value?.validate()
    loading.value = true
    try {
        const res = isEditMode.value
            ? await updateRole(form)
            : await createRole(form)
        if (res.code === 0) {
            message.success(isEditMode.value ? '角色修改成功' : '角色创建成功')
            show.value = false
            emit('success')
        }
    } catch { /* ignore */ } finally {
        loading.value = false
    }
}

// 根据后端保存的 menuIds（勾选+半选节点集合）恢复树的受控状态
// 全选父级 → checkedKeys；半选父级 → halfCheckedKeys；叶子勾选 → checkedKeys
function calcCheckState(menuIds, nodes) {
    const saved = new Set(menuIds || [])
    const checked = new Set()
    const halfChecked = new Set()
    const walk = (list) => {
        ;(list || []).forEach(n => {
            const children = n.children || []
            if (children.length) {
                walk(children)
                if (children.every(c => checked.has(c.id))) {
                    // 所有子节点完全勾选 → 父级全选（受控模式下必须显式加入，否则级联不生效）
                    checked.add(n.id)
                } else if (saved.has(n.id)) {
                    // 仅部分子节点勾选，且保存中带该父级 → 半选
                    halfChecked.add(n.id)
                }
            } else {
                if (saved.has(n.id)) checked.add(n.id)
            }
        })
    }
    walk(nodes)
    return { checkedKeys: [...checked], halfCheckedKeys: [...halfChecked] }
}

// tree 勾选事件：受控模式下取 halfCheckedKeys
function handleTreeCheck(keys, e) {
    checkedKeys.value = Array.isArray(keys) ? keys : (keys?.checked || [])
    halfCheckedKeys.value = e?.halfCheckedKeys || []
}
</script>

<template>
    <a-modal v-model:open="show" :title="dialogTitle" width="700px" :mask="{ closable: false }"
        destroy-on-hidden>
        <a-spin :spinning="pageLoading">
            <a-form ref="formRef" :model="form" :rules="rules" layout="vertical" :disabled="loading">
                <a-form-item label="角色名称" name="roleName" required>
                    <a-input v-model:value="form.roleName" placeholder="例如：运营主管" />
                </a-form-item>

                <a-form-item label="备注说明" name="remark">
                    <a-textarea v-model:value="form.remark" :rows="3" placeholder="请输入备注说明" />
                </a-form-item>

                <a-form-item label="配置菜单" name="menuIds" required>
                    <div class="tree-box">
                        <MenuPermissionPanel :tree-data="menuOptions" :checked-keys="checkedKeys"
                            :half-checked-keys="halfCheckedKeys" :show-status="true" :show-identify-tags="true"
                            :disabled="loading" @check="handleTreeCheck" />
                    </div>
                </a-form-item>
            </a-form>
        </a-spin>

        <template #footer>
            <a-button @click="show = false" :disabled="loading"><template #icon><CloseOutlined /></template>取消</a-button>
            <a-button type="primary" @click="handleSubmit" :loading="loading"><template #icon><SaveOutlined /></template>保存</a-button>
        </template>
    </a-modal>
</template>

<style scoped>
.tree-box {
    width: 100%;
    border: 1px solid #e4e7ed;
    border-radius: 4px;
    padding: 12px;
    max-height: 400px;
    overflow-y: auto;
}
</style>
