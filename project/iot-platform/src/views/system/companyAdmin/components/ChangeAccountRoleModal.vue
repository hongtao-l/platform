<script setup>
/**
 * 修改单个账号的关联角色
 *
 * 角色下拉按账号类型二选一：平台内置→平台定义角色，企业内部→企业内角色；切换类型会清空已选。
 * 「账号类型」仅作落库存值与展示。后端不对平台管理员做角色归属校验；企业身份仍按角色归属拒绝。
 */
import { ref, computed, watch } from 'vue'
import { App } from 'antdv-next'
import { CloseOutlined, SaveOutlined } from '@antdv-next/icons'
import { updateSubAccount } from '@/api/system/insideAccount.js'
import { getRoleListByCompany, getCompanyRoleList } from '@/api/system/role.js'
import { getMenus } from '@/api/system/menu.js'
import {
    ACCOUNT_TYPE_MAP,
    ACCOUNT_TYPE_OPTIONS,
} from '@/views/system/companyAdmin/constants.js'

const { message } = App.useApp()

const open = defineModel('open', { default: false })
const props = defineProps({
    account: { type: Object, default: null },
    companyId: { type: [String, Number], default: '' },
    companyName: { type: String, default: '' },
    // 账号类型属于平台侧概念：企业侧不渲染该控件，服务端按「未传保留既有值」处理
    isPlatformAdmin: { type: Boolean, default: false },
})
const emit = defineEmits(['success'])

const loading = ref(false)
const pageLoading = ref(false)
const roleOptions = ref([])
const roleIds = ref([])
const menuTree = ref([])
const treeLoading = ref(false)
const accountType = ref(2)
const originAccountType = ref(2)
const originRoleIds = ref([])

const modalTitle = computed(() => {
    const who = props.account?.name || props.account?.username || ''
    return who ? `修改角色 - ${who}` : '修改角色'
})

/** 可选角色 = 当前账号类型对应的候选集（见 loadRoleOptions 的二选一规则），此处不做二次过滤。 */
const roleSelectOptions = computed(() =>
    roleOptions.value
        .filter((role) => role && role.id !== undefined && role.id !== null)
        .map((role) => ({ value: role.id, label: role.roleName }))
)

/** 合并菜单预览：本地对已选角色的 menuIds 求并集（**禁止**按角色逐个请求详情，N+1 缺陷）。
 *  切换账号类型会清空 roleIds，此处随之归空、预览同步清空。 */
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
    accountType.value = 2
    originAccountType.value = 2
    originRoleIds.value = []
    roleOptions.value = []
}

async function handleOpen() {
    const account = props.account || null
    const type = account?.accountType ?? 2
    resetForm()
    accountType.value = type
    originAccountType.value = type
    roleIds.value = [...(account?.roleIds || [])]
    originRoleIds.value = [...roleIds.value]

    pageLoading.value = true
    try {
        await loadRoleOptions()
        loadMenuTree()
        // 不对已选角色做预清洗：越权防护在后端 validateRoleOwnership（按角色归属拒绝），
        // 前端静默改动会让「看到的选择」与「提交的内容」不一致。
    } finally {
        pageLoading.value = false
    }
}

/**
 * 加载角色候选集：**按账号类型二选一，不做合并**
 *
 *   | 账号类型 | 唯一来源接口 | 后端条件 |
 *   |---------|------------|---------|
 *   | 1-平台内置 | `POST /role/listCompanySystemRole` | company_id='0' AND applicable_company_level=1 AND status=1 AND id!=1 |
 *   | 2-企业内部 | `GET /role/GetRoleList?companyId=` | company_id=<企业> AND role_type=2 |
 *
 * @param {number} [type] 账号类型（默认取弹窗当前值）
 */
async function loadRoleOptions(type = accountType.value) {
    roleOptions.value = []
    if (Number(type) === 1) {
        await loadPlatformRoleOptions()
    } else {
        await loadCompanyRoleOptions()
    }
}

/** 平台定义角色（不受 companyId 限制；pageSize 传 9999 取全量，后端有分页） */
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

/** 企业内角色（按目标企业；无 companyId 时无可加载数据） */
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

/** 账号类型变更：候选集整体更换（平台内置↔企业内部来源不同），
 *  原已选角色必然不在新集合内，故清空并重新加载，避免下拉残留孤儿 ID。 */
async function handleAccountTypeChange(nextType) {
    roleIds.value = []
    await loadRoleOptions(nextType)
}

function sameIdSet(a, b) {
    const left = [...(a || [])].map(String).sort()
    const right = [...(b || [])].map(String).sort()
    return left.length === right.length && left.every((id, index) => id === right[index])
}

async function handleSubmit() {
    if (!props.account?.id) {
        message.warning('账号信息缺失，请关闭后重试')
        return
    }
    const typeChanged = accountType.value !== originAccountType.value
    if (!roleIds.value.length) {
        // 后端要求账号必须至少有一个角色（create/update 均有该校验）
        message.warning('请至少选择一个角色')
        return
    }
    if (!typeChanged && sameIdSet(roleIds.value, originRoleIds.value)) {
        message.info('角色未发生变化，无需保存')
        return
    }

    const payload = { id: props.account.id, roleIds: [...roleIds.value] }
    // 账号类型变化时一并提交（后端原样存值；未提交则保留库中既有值）
    if (typeChanged) payload.accountType = accountType.value

    loading.value = true
    try {
        const res = await updateSubAccount(payload)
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

                <a-form-item v-if="isPlatformAdmin" label="账号类型" required>
                    <a-select v-model:value="accountType" :options="ACCOUNT_TYPE_OPTIONS" style="width: 100%"
                        @change="handleAccountTypeChange" />
                    <div class="form-tip">平台内置只可选平台定义角色，企业内部只可选企业内角色；切换类型会清空已选并重新加载</div>
                </a-form-item>
                <a-form-item v-else label="账号类型">
                    <a-tag color="cyan">{{ ACCOUNT_TYPE_MAP[accountType]?.label || '企业内部' }}</a-tag>
                </a-form-item>

                <a-form-item label="关联角色" required>
                    <a-select v-model:value="roleIds" mode="multiple" placeholder="请选择角色" style="width: 100%"
                        :max-tag-count="3" :options="roleSelectOptions" />
                    <div class="form-tip">至少选择一个角色；候选集随账号类型切换</div>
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
