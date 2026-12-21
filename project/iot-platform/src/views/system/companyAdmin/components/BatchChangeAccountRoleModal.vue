<script setup>
/**
 * 批量修改账号角色
 *
 * 仅接收同一账号类型的多个账号（由列表勾选阶段收敛），角色候选集按账号类型二选一加载：
 *   - 1-平台内置 → 平台定义角色（POST /role/listCompanySystemRole）
 *   - 2-企业内部 → 企业内角色（GET /role/GetRoleList?companyId=）
 *
 * 提交语义为「覆盖」：所选账号的现有角色统一替换为本次选择的角色集合。
 */
import { ref, computed, watch } from 'vue'
import { App } from 'antdv-next'
import { CloseOutlined, SaveOutlined } from '@antdv-next/icons'
import { batchUpdateSubAccountRole } from '@/api/system/insideAccount.js'
import { getCompanyRoleList, getRoleListByCompany } from '@/api/system/role.js'
import { getMenus } from '@/api/system/menu.js'
import { ACCOUNT_TYPE_MAP } from '@/views/system/companyAdmin/constants.js'
import { buildBatchRolePayload, isSameAccountType } from './batchRole.js'

const { message } = App.useApp()

const open = defineModel('open', { default: false })
const props = defineProps({
    accounts: { type: Array, default: () => [] },
    companyId: { type: [String, Number], default: '' },
    companyName: { type: String, default: '' },
})
const emit = defineEmits(['success'])

const loading = ref(false)
const pageLoading = ref(false)
const roleOptions = ref([])
const roleIds = ref([])
const menuTree = ref([])
const treeLoading = ref(false)

const accountCount = computed(() => props.accounts?.length || 0)
const accountType = computed(() => Number(props.accounts?.[0]?.accountType ?? 2))
const accountTypeLabel = computed(() => ACCOUNT_TYPE_MAP[accountType.value]?.label || '未知类型')
const modalTitle = computed(() => `批量修改角色（${accountCount.value} 个账号）`)

/** 可选角色 = 当前账号类型对应的候选集，此处不做二次过滤。 */
const roleSelectOptions = computed(() =>
    roleOptions.value
        .filter((role) => role && role.id !== undefined && role.id !== null)
        .map((role) => ({ value: role.id, label: role.roleName }))
)

/** 合并菜单预览：本地对已选角色的 menuIds 求并集（禁止按角色逐个请求详情）。 */
const mergedMenuIds = computed(() => {
    const merged = new Set()
    roleIds.value.forEach((id) => {
        const role = roleOptions.value.find((item) => item.id === id)
        if (role?.menuIds?.length) role.menuIds.forEach((menuId) => merged.add(menuId))
    })
    return [...merged]
})

const previewTree = computed(() => filterTree(menuTree.value, new Set(mergedMenuIds.value)))

function filterTree(nodes, ids) {
    if (!Array.isArray(nodes)) return []
    const result = []
    nodes.forEach((node) => {
        const children = filterTree(node.children, ids)
        if (ids.has(node.id) || children.length) {
            result.push({ ...node, children })
        }
    })
    return result
}

// 打开时初始化：统一 watch(open)，不使用弹窗动画回调或 open 的 update 事件做初始化
watch(open, (val) => {
    if (val) handleOpen()
    else resetForm()
})

function resetForm() {
    roleIds.value = []
    roleOptions.value = []
}

async function handleOpen() {
    resetForm()
    // 防御性校验：正常交互下勾选阶段已禁止混选
    const type = accountType.value
    if (props.accounts.some((account) => !isSameAccountType(type, account))) {
        message.warning('请选择相同账号类型的账号进行批量操作')
        open.value = false
        return
    }

    pageLoading.value = true
    try {
        await loadRoleOptions()
        loadMenuTree()
    } finally {
        pageLoading.value = false
    }
}

/** 加载角色候选集：按账号类型二选一，不做合并 */
async function loadRoleOptions() {
    roleOptions.value = []
    if (accountType.value === 1) {
        await loadPlatformRoleOptions()
    } else {
        await loadCompanyRoleOptions()
    }
}

async function loadPlatformRoleOptions() {
    try {
        const res = await getCompanyRoleList({ page: 1, pageSize: 9999, applicableCompanyLevel: 1 })
        if (res?.code !== 0) {
            message.error(res?.msg || '获取平台定义角色失败')
            return
        }
        roleOptions.value = res.data?.list ?? []
    } catch (err) {
        message.error(err?.msg || '获取平台定义角色失败')
    }
}

async function loadCompanyRoleOptions() {
    if (!props.companyId) return
    try {
        const res = await getRoleListByCompany(props.companyId)
        if (Array.isArray(res?.data)) roleOptions.value = res.data
        else if (Array.isArray(res)) roleOptions.value = res
    } catch (err) {
        message.error(err?.msg || '获取企业内角色失败')
    }
}

/** 菜单树用于「合并菜单预览」，只在首次打开时拉取（缓存复用） */
async function loadMenuTree() {
    if (menuTree.value.length) return
    treeLoading.value = true
    try {
        const res = await getMenus()
        if (res?.code === 0 && Array.isArray(res.data)) menuTree.value = res.data
        else message.error(res?.msg || '获取菜单列表失败')
    } catch (err) {
        message.error(err?.msg || '获取菜单列表失败')
    } finally {
        treeLoading.value = false
    }
}

async function handleSubmit() {
    if (!props.accounts?.length) {
        message.warning('请先选择账号')
        return
    }
    if (!roleIds.value.length) {
        message.warning('请至少选择一个角色')
        return
    }

    loading.value = true
    try {
        const res = await batchUpdateSubAccountRole(buildBatchRolePayload(props.accounts, roleIds.value))
        if (res?.code === 0) {
            message.success('角色修改成功')
            open.value = false
            emit('success')
        } else {
            message.error(res?.msg || '角色修改失败')
        }
    } catch (err) {
        message.error(err?.msg || '角色修改失败')
    } finally {
        loading.value = false
    }
}
</script>

<template>
    <a-modal v-model:open="open" :title="modalTitle" :width="560" :mask="{ closable: false }" destroy-on-hidden>
        <a-spin :spinning="pageLoading">
            <a-form layout="vertical" :disabled="loading">
                <a-form-item label="所属企业">
                    <span>{{ companyName || '-' }}</span>
                </a-form-item>

                <a-form-item label="已选账号">
                    <span class="selection-summary">
                        共 {{ accountCount }} 个账号，账号类型：
                        <a-tag :color="ACCOUNT_TYPE_MAP[accountType]?.color || 'default'">{{ accountTypeLabel }}</a-tag>
                    </span>
                    <div class="form-tip">仅支持批量修改相同账号类型的账号；保存后将覆盖所选账号的现有角色</div>
                </a-form-item>

                <a-form-item label="关联角色" required>
                    <a-select v-model:value="roleIds" mode="multiple" placeholder="请选择角色" style="width: 100%"
                        :max-tag-count="3" :options="roleSelectOptions" />
                    <div class="form-tip">至少选择一个角色；候选集随账号类型确定</div>
                </a-form-item>

                <a-form-item label="合并菜单预览">
                    <a-spin :spinning="treeLoading">
                        <div class="tree-box">
                            <a-tree v-if="previewTree.length" :tree-data="previewTree" :checked-keys="mergedMenuIds"
                                check-strictly :selectable="false" default-expand-all
                                :field-names="{ key: 'id', title: 'menuName', children: 'children' }" />
                            <a-empty v-else description="请先选择角色" :styles="{ image: { height: '60px' } }" />
                        </div>
                    </a-spin>
                    <div class="form-tip">所选角色菜单权限的并集（只读预览）</div>
                </a-form-item>
            </a-form>
        </a-spin>

        <template #footer>
            <a-button @click="open = false" :disabled="loading">
                <template #icon><CloseOutlined /></template>取消
            </a-button>
            <a-button type="primary" :loading="loading" @click="handleSubmit">
                <template #icon><SaveOutlined /></template>保存
            </a-button>
        </template>
    </a-modal>
</template>

<style scoped>
.selection-summary {
    display: inline-flex;
    align-items: center;
    gap: 4px;
}

.tree-box {
    width: 100%;
    border: 1px solid #e4e7ed;
    border-radius: 4px;
    padding: 8px 12px;
    max-height: 220px;
    overflow-y: auto;
    min-height: 80px;
}

.form-tip {
    font-size: 12px;
    color: #999;
    margin-top: 4px;
}
</style>
