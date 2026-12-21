<script setup>
/**
 * 企业内角色 新增 / 编辑 弹窗（平台侧「角色管理」抽屉内使用）
 *
 * 菜单上限（与后端 fail-closed 同口径）：
 *   企业内角色（roleType=2）的菜单只能是「该企业管理员当前菜单」的子集，
 *   上限集合由父组件（RoleManageDrawer）通过 allowedMenuIds 传入，避免重复请求。
 *   集合为空 = 该企业尚未配置管理员菜单，后端会直接拒绝保存 → 整树清空且提交前拦住。
 *   **超限菜单直接不出现在树里（隐藏，不置灰）** —— 见 buildScopedTree。
 *
 * 勾选口径（镜像 insideRole/create.vue）：
 *   提交 = checkedKeys（叶子 + 被完全勾选的父级）+ halfCheckedKeys（半选父级）；
 *   回显时用 calcCheckState 把后端 menuIds 拆回 checked / halfChecked 两个受控集合。
 */
import { ref, reactive, computed, nextTick, watch } from 'vue'
import { App } from 'antdv-next'
import { CloseOutlined, SaveOutlined } from '@antdv-next/icons'
import { createRole, updateRole, getRoleDetail } from '@/api/system/role.js'
import { getMenus } from '@/api/system/menu.js'
import MenuPermissionPanel from '@/views/system/components/MenuPermissionPanel.vue'

const { message } = App.useApp()

const open = defineModel('open', { default: false })
const props = defineProps({
    companyId: { type: [String, Number], default: '' },
    companyName: { type: String, default: '' },
    editId: { type: [Number, String], default: null },
    // 菜单上限集合：由父组件（RoleManageDrawer）传入，避免重复请求
    allowedMenuIds: { type: Array, default: () => [] },
})
const emit = defineEmits(['success'])

const formRef = ref()
const loading = ref(false)
const pageLoading = ref(false)

const isEditMode = computed(() => !!props.editId)
const modalTitle = computed(() => (isEditMode.value ? '编辑企业内角色' : '新增企业内角色'))
const submitText = computed(() => (isEditMode.value ? '确认保存' : '确认创建'))

/** 菜单上限集合：size === 0 表示该企业未配置管理员菜单（后端 fail-closed，保存必被拒） */
const allowed = computed(() => new Set(props.allowedMenuIds || []))
const scopeEmpty = computed(() => allowed.value.size === 0)

const form = reactive({
    id: undefined,
    roleName: '',
    roleType: 2,
    companyId: props.companyId,
    menuIds: [],
    remark: '',
})

const rules = {
    roleName: [
        { required: true, message: '请输入角色名称', trigger: 'blur' },
        { max: 50, message: '角色名称不能超过 50 个字符', trigger: 'blur' },
    ],
}

/** 全量菜单树（平台运营视角固定用 getMenus） */
const menuOptions = ref([])
// 树勾选状态：受控 v-model，提交时合并 checked + halfChecked
const checkedKeys = ref([])
const halfCheckedKeys = ref([])

/**
 * 菜单树按上限裁剪：**超限节点直接删除（隐藏），不置灰**。
 *
 * 保留规则（递归）：
 *   1. 节点自身在上限集合内 → 保留（可选，保持可选性由 a-tree 级联决定）；
 *   2. 节点自身超限、但存在「保留的子节点」→ **保留为结构父级**，
 *      否则其下被允许的子菜单会因为父级缺失而彻底无法访问；
 *   3. 其余（自身超限且子节点全被裁剪）→ 删除。
 *
 * 注意结构父级（规则 2）本身超限，**不可**进入提交集合，
 * 否则后端 ValidateCustomRoleMenuScope 会以「所选菜单超出企业管理员权限范围」拒绝
 * （见 ecosystem-platform/internal/logic/permission/company_menu_scope.go L41-45）。
 * 因此在 calcCheckState 里限制勾选来源、并在 handleSubmit 里做一次交集兜底。
 *
 * 为什么可以这样做：`role_permission` 存的就是当初提交的 menuIds 原样
 * （createRoleLogic.go L105-108），后端校验用的是同一批 id，
 * 故上限集合与菜单树本就同源，裁剪不会误删真实可授权的菜单。
 */
const treeData = computed(() => buildScopedTree(menuOptions.value, allowed.value))

function buildScopedTree(nodes, allowedSet) {
    return (nodes || []).reduce((kept, node) => {
        const children = buildScopedTree(node.children || [], allowedSet)
        // 自身允许，或有被保留的子节点 → 保留
        if (allowedSet.has(node.id) || children.length) {
            // 显式不带 disabled 字段：隐藏即不可见，无需置灰态
            kept.push({ ...node, children })
        }
        return kept
    }, [])
}

// 打开时初始化：统一 watch(open)，不使用弹窗动画回调或 open 的 update 事件做初始化；
// 关闭时重置，避免上一次的编辑态泄漏到下一次新增
watch(open, (val) => {
    if (val) handleOpen()
    else resetForm()
})

async function handleOpen() {
    resetForm()
    // 竞态防御：菜单树必须先于 loadDetail 就绪，否则回显的 checkedKeys 计算为空
    await loadMenuTree()
    if (isEditMode.value) await loadDetail()
}

async function loadMenuTree() {
    try {
        const res = await getMenus()
        if (res?.code === 0 && Array.isArray(res.data)) {
            menuOptions.value = res.data
            // 展开项在 allowedMenuIds 到达后才算得准，统一放到 watch 里处理（两者到达顺序不定）
        } else {
            message.error(res?.msg || '获取菜单列表失败')
        }
    } catch (err) {
        message.error(err?.msg || '获取菜单列表失败')
    }
}

async function loadDetail() {
    pageLoading.value = true
    try {
        const res = await getRoleDetail(props.editId)
        if (res?.code === 0 && res.data) {
            const detail = res.data
            // 只回显本表单可提交的字段；companyId 固定为目标企业，防止被详情返回值覆盖
            form.id = detail.id ?? props.editId
            form.roleName = detail.roleName ?? ''
            form.remark = detail.remark ?? ''
            form.roleType = 2
            form.companyId = props.companyId
            // 不把 menuIds 直接赋给 form：由 calcCheckState 按树数据恢复勾选/半选状态，
            // 避免 initial 渲染用全量 ID（含父级）勾选造成闪烁
            form.menuIds = []
            await nextTick()
            // 完整恢复受控状态，保证不修改直接保存时提交数据与后端一致
            const { checkedKeys: ck, halfCheckedKeys: hck } = calcCheckState(detail.menuIds, treeData.value, allowed.value)
            checkedKeys.value = ck
            halfCheckedKeys.value = hck
        } else {
            message.error(res?.msg || '获取角色详情失败')
        }
    } catch (err) {
        message.error(err?.msg || '获取角色详情失败')
    } finally {
        pageLoading.value = false
    }
}

/** 共享状态全部复位：表单字段 + 树勾选/半选 + 展开项 + 校验态 */
function resetForm() {
    form.id = undefined
    form.roleName = ''
    form.roleType = 2
    form.companyId = props.companyId
    form.menuIds = []
    form.remark = ''
    menuOptions.value = []
    checkedKeys.value = []
    halfCheckedKeys.value = []
    formRef.value?.clearValidate()
}

// 根据后端保存的 menuIds（勾选+半选节点集合）恢复树的受控状态
// 全选父级 → checkedKeys；半选父级 → halfCheckedKeys；叶子勾选 → checkedKeys
//
// ⚠️ 必须限制在「上限集合内」：裁剪掉超限子节点后，一个父级可能因「可见子节点恰好全被勾选」
// 被判为全选而加入 checked，但其自身可能并不在上限集合内（结构父级）。
// 这种「幽灵勾选」一旦进入提交集合就会被后端以越权拒绝，故此处按 allowedSet 过滤。
function calcCheckState(menuIds, nodes, allowedSet) {
    const saved = new Set(menuIds || [])
    const checked = new Set()
    const halfChecked = new Set()
    const walk = (list) => {
        ;(list || []).forEach((node) => {
            const children = node.children || []
            if (children.length) {
                walk(children)
                if (children.every((child) => checked.has(child.id))) {
                    // 所有子节点完全勾选 → 父级全选（受控模式下必须显式加入，否则级联不生效）
                    // 仅当父级自身在允许范围内才可勾选
                    if (allowedSet.has(node.id)) checked.add(node.id)
                } else if (saved.has(node.id) && allowedSet.has(node.id)) {
                    // 仅部分子节点勾选，且保存中带该父级 → 半选
                    halfChecked.add(node.id)
                }
            } else if (saved.has(node.id) && allowedSet.has(node.id)) {
                checked.add(node.id)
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

async function handleSubmit() {
    // 菜单上限未初始化 或 未勾选任何菜单：不发请求（与后端 fail-closed 口径一致）
    if (allowed.value.size === 0 || (!checkedKeys.value.length && !halfCheckedKeys.value.length)) {
        message.warning('请配置菜单')
        return
    }
    try {
        await formRef.value?.validate()
    } catch {
        return
    }
    // 级联模式：全选节点（叶子+全选父级）+ 半选父级 合并提交，保证与回显口径一致
    // 兜底再与上限取交集：结构父级（自身超限、因承载可见子节点而保留）不可提交，
    // 否则后端 ValidateCustomRoleMenuScope 会整单拒绝（company_menu_scope.go L41-45）。
    const submitted = [...(checkedKeys.value || []), ...(halfCheckedKeys.value || [])]
        .filter((id) => allowed.value.has(id))
    if (!submitted.length) {
        message.warning('请配置菜单')
        return
    }
    form.menuIds = submitted
    form.roleType = 2
    form.companyId = props.companyId
    loading.value = true
    try {
        const res = isEditMode.value
            ? await updateRole(form)
            : await createRole(form)
        if (res?.code === 0) {
            message.success(isEditMode.value ? '角色修改成功' : '角色创建成功')
            open.value = false
            emit('success')
        } else {
            message.error(res?.msg || (isEditMode.value ? '角色修改失败' : '角色创建失败'))
        }
    } catch (err) {
        message.error(err?.msg || (isEditMode.value ? '角色修改失败' : '角色创建失败'))
    } finally {
        loading.value = false
    }
}
</script>

<template>
    <a-modal v-model:open="open" :title="modalTitle" :width="560" :mask="{ closable: false }" destroy-on-hidden>
        <a-alert v-if="scopeEmpty" type="warning" show-icon class="mb-16"
            title="该企业尚未配置管理员菜单，无法保存企业内角色"
            description="请先为企业管理员分配平台定义角色，恢复菜单上限后再回来配置企业内角色。" />

        <a-spin :spinning="pageLoading">
            <a-form ref="formRef" :model="form" :rules="rules" layout="vertical" :disabled="loading">
                <a-form-item label="角色名称" name="roleName" required>
                    <a-input v-model:value="form.roleName" placeholder="例如：运营主管" :maxlength="50" show-count />
                </a-form-item>

                <a-form-item label="备注说明" name="remark">
                    <a-textarea v-model:value="form.remark" :rows="3" placeholder="请输入备注说明（可选）" />
                </a-form-item>

                <a-form-item label="配置菜单" name="menuIds" required>
                    <div class="tree-box">
                        <MenuPermissionPanel :tree-data="treeData" :checked-keys="checkedKeys"
                            :half-checked-keys="halfCheckedKeys" :disabled="loading" @check="handleTreeCheck" />
                    </div>
                    <div class="form-tip">菜单上限为该企业管理员当前菜单，超出部分灰显不可勾选</div>
                </a-form-item>
            </a-form>
        </a-spin>

        <template #footer>
            <a-button @click="open = false" :disabled="loading">
                <template #icon><CloseOutlined /></template>取消
            </a-button>
            <a-button type="primary" :loading="loading" @click="handleSubmit">
                <template #icon><SaveOutlined /></template>{{ submitText }}
            </a-button>
        </template>
    </a-modal>
</template>

<style scoped>
.tree-box {
    width: 100%;
    border: 1px solid #e4e7ed;
    border-radius: 4px;
    padding: 8px 12px;
    max-height: 260px;
    overflow-y: auto;
    min-height: 120px;
}

.form-tip {
    font-size: 12px;
    color: #999;
    margin-top: 4px;
}
</style>
