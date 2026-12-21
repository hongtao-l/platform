<script setup>
import { ref, computed, watch } from 'vue'
import { App } from 'antdv-next'
import { CloseOutlined, SaveOutlined } from '@antdv-next/icons'
import { updateSubAccount } from '@/api/system/insideAccount.js'
import { getRoles } from '@/api/system/role.js'
import { getMenus } from '@/api/system/menu.js'
import { useAppStore } from '@/stores/app.js'

const { message } = App.useApp()

const app = useAppStore()

const show = defineModel('show', { default: false })
const props = defineProps({
    accountId: { type: [Number, String], default: null },
    // 账号类型属于平台侧概念：accountType === 1 为平台内置账号，企业侧不得改角色
    accountType: { type: [Number, String], default: 2 },
    currentRoleIds: { type: Array, default: () => [] },
})
const emit = defineEmits(['success'])

/** 平台内置账号（accountType === 1）：只读，禁止提交角色变更 */
const isPlatformBuiltIn = computed(() => Number(props.accountType) === 1)

const submitLoading = ref(false)
const roleOptions = ref([])
const selectedRoleIds = ref([])
const menuTree = ref([])
const treeLoading = ref(false)

// 打开时初始化（文档：禁止用 @after-open-change/@open，统一 watch）
watch(show, (val) => { if (val) handleOpen() })

// 获取可分配的角色列表（接口已附带每个角色的 menuIds）
async function loadRoleOptions() {
    try {
        const res = await getRoles({
            applicableCompanyLevel: app.companyInfo?.level || 0,
        })
        if (res?.code === 0 && Array.isArray(res.data)) {
            roleOptions.value = res.data
        }
    } catch { /* ignore */ }
}

// 合并所选角色的菜单ID，并过滤菜单树回显
async function loadMenuTree() {
    if (!selectedRoleIds.value.length) {
        menuTree.value = []
        return
    }
    treeLoading.value = true
    try {
        // 从角色列表中直接取出各角色 menuIds 并合并去重
        const mergedIds = new Set()
        selectedRoleIds.value.forEach(id => {
            const role = roleOptions.value.find(r => r.id === id)
            if (role?.menuIds?.length) {
                role.menuIds.forEach(mid => mergedIds.add(mid))
            }
        })
        if (!mergedIds.size) {
            menuTree.value = []
            return
        }
        // 获取全量菜单树
        const menuRes = await getMenus()
        if (menuRes?.code === 0 && Array.isArray(menuRes.data)) {
            // 根据合并后的 menuIds 过滤树节点
            menuTree.value = filterTree(menuRes.data, mergedIds)
        }
    } catch { /* ignore */ } finally {
        treeLoading.value = false
    }
}

// 递归过滤树：保留 id 在 mergedIds 中的节点，或子节点中有匹配的父节点
function filterTree(nodes, ids) {
    if (!nodes) return []
    const result = []
    nodes.forEach(node => {
        const filteredChildren = filterTree(node.children, ids)
        if (ids.has(node.id) || filteredChildren.length) {
            result.push({ ...node, children: filteredChildren })
        }
    })
    return result
}

watch(selectedRoleIds, () => {
    loadMenuTree()
})

async function handleOpen() {
    selectedRoleIds.value = [...props.currentRoleIds]
    await loadRoleOptions()
    loadMenuTree()
}

async function handleSave() {
    // 双保险：按钮已 disabled，这里再拦一次，避免发出服务端必然拒绝的请求
    if (isPlatformBuiltIn.value) {
        message.warning('平台内置账号的角色由平台侧维护，企业侧不可修改')
        return
    }
    if (!selectedRoleIds.value.length) {
        message.warning('请至少选择一个角色')
        return
    }
    submitLoading.value = true
    try {
        const res = await updateSubAccount({
            id: props.accountId,
            roleIds: selectedRoleIds.value,
        })
        if (res?.code === 0) {
            message.success('角色修改成功')
            show.value = false
            emit('success')
        } else {
            message.error(res?.msg || '角色修改失败')
        }
    } catch (err) {
        message.error(err?.msg || '角色修改失败')
    } finally {
        submitLoading.value = false
    }
}
</script>

<template>
    <a-modal v-model:open="show" title="修改角色" width="700px" :mask="{ closable: false }" destroy-on-hidden>
        <div v-if="isPlatformBuiltIn" class="builtin-tip">
            该账号为平台内置账号，其角色由平台侧统一维护，企业侧不可修改。
        </div>
        <a-form layout="vertical" :disabled="isPlatformBuiltIn">
            <a-form-item label="选择角色">
                <a-select v-model:value="selectedRoleIds" mode="multiple" placeholder="请选择角色"
                    style="width: 100%" :max-tag-count="3"
                    :options="roleOptions.map(r => ({ value: r.id, label: r.roleName }))" />
            </a-form-item>

            <a-form-item label="合并菜单权限">
                <a-spin :spinning="treeLoading">
                    <div class="tree-box">
                        <a-tree v-if="menuTree.length" :tree-data="menuTree" default-expand-all
                            :field-names="{ key: 'id', title: 'menuName', children: 'children' }" />
                        <a-empty v-else description="请先选择角色" :styles="{ image: { height: '60px' } }" />
                    </div>
                </a-spin>
            </a-form-item>
        </a-form>

        <template #footer>
            <a-button @click="show = false" :disabled="submitLoading"><template #icon><CloseOutlined /></template>取消</a-button>
            <a-button type="primary" :loading="submitLoading" :disabled="isPlatformBuiltIn" @click="handleSave"><template #icon><SaveOutlined /></template>保存</a-button>
        </template>
    </a-modal>
</template>

<style scoped>
.builtin-tip {
    margin-bottom: 12px;
    padding: 8px 12px;
    font-size: 13px;
    color: #d48806;
    background: #fffbe6;
    border: 1px solid #ffe58f;
    border-radius: 4px;
}

.tree-box {
    width: 100%;
    border: 1px solid #e4e7ed;
    border-radius: 4px;
    padding: 12px;
    max-height: 400px;
    overflow-y: auto;
    min-height: 200px;
}
</style>
