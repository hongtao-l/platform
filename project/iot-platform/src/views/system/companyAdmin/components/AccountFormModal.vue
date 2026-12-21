<script setup>
/**
 * 账号新增弹窗（**仅新增，不含编辑**）
 *
 * 账号的可维护项由列表内分项入口承担：修改角色 / 状态开关 / 企业可见开关 / 重置密码。
 */
import { ref, reactive, computed, watch } from 'vue'
import { App } from 'antdv-next'
import { CloseOutlined, SettingOutlined } from '@antdv-next/icons'
import { createSubAccount } from '@/api/system/insideAccount.js'
import { getRoleListByCompany, getCompanyRoleList } from '@/api/system/role.js'
import { getMenus } from '@/api/system/menu.js'
import {
    ACCOUNT_TYPE_OPTIONS,
    ACCOUNT_TYPE_MAP,
    COMPANY_VISIBLE_MAP,
    defaultCompanyVisible,
    buildCreateAccountPayload,
} from '@/views/system/companyAdmin/constants.js'

const { message } = App.useApp()

const open = defineModel('open', { default: false })
const props = defineProps({
    companyId: { type: [String, Number], default: '' },
    companyName: { type: String, default: '' },
    /** 目标企业的管理员（主账号）用户ID：作为 parent_id 下发（后端必填）；0 表示该企业暂无管理员 */
    adminUserId: { type: Number, default: 0 },
    isPlatformAdmin: { type: Boolean, default: false },
})
const emit = defineEmits(['success'])

const formRef = ref()
const loading = ref(false)
const roleOptions = ref([])
const menuTree = ref([])
const treeLoading = ref(false)

const form = reactive({
    username: '',
    password: '',
    name: '',
    phone: '',
    email: '',
    remark: '',
    status: 1,
    accountType: 2,
    companyVisible: 1,
    roleIds: [],
})

const companyVisibleOptions = computed(() =>
    Object.keys(COMPANY_VISIBLE_MAP).map((key) => ({
        value: Number(key),
        label: COMPANY_VISIBLE_MAP[key].label,
    }))
)

/** 可选角色 = 当前账号类型对应的候选集（见 loadRoleOptions 的二选一规则），此处不做二次过滤。 */
const roleSelectOptions = computed(() =>
    roleOptions.value
        .filter((role) => role && role.id !== undefined && role.id !== null)
        .map((role) => ({ value: role.id, label: role.roleName }))
)

/** 「账号类型」为表单字段：仅落库存值与展示，切换时只影响企业可见默认值与角色候选集。 */

/** 合并菜单预览：本地对已选角色的 menuIds 求并集（**禁止**按角色逐个请求详情，N+1 缺陷） */
const mergedMenuIds = computed(() => {
    const merged = new Set()
    form.roleIds.forEach((id) => {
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

function validatePassword(rule, value) {
    if (!value) return Promise.resolve()
    if (String(value).length < 6) return Promise.reject('密码长度不能少于6位')
    return Promise.resolve()
}

function validatePhone(rule, value) {
    if (!value) return Promise.resolve()
    return /^1[3-9]\d{9}$/.test(String(value)) ? Promise.resolve() : Promise.reject('手机号格式不正确')
}

function validateEmail(rule, value) {
    if (!value) return Promise.resolve()
    return /^[\w.-]+@[\w-]+(\.[\w-]+)+$/.test(String(value)) ? Promise.resolve() : Promise.reject('邮箱格式不正确')
}

const rules = computed(() => ({
    username: [
        { required: true, message: '请输入登录账号', trigger: 'blur' },
        { min: 6, max: 18, message: '登录账号长度需为 6-18 位', trigger: 'blur' },
    ],
    // 姓名必填（**后端硬约束**）：CreateSubAccountReq.Name 在 api/account.api 中
    // 未标记 optional，go-zero 的 mapping 层对「未标记 optional 且请求体缺失该键」
    // 直接报错 field "name" is not set（unmarshaler.go L966-969 → L1198）。
    name: [{ required: true, message: '请输入姓名', trigger: 'blur' }],
    password: [
        { required: true, message: '请输入登录密码', trigger: 'blur' },
        { min: 6, message: '密码长度不能少于6位', trigger: 'blur' },
    ],
    phone: [{ validator: validatePhone, trigger: 'blur' }],
    email: [{ validator: validateEmail, trigger: 'blur' }],
    roleIds: [{ required: true, type: 'array', message: '请至少选择一个角色', trigger: 'change' }],
}))

/** 表单默认值 */
function createDefaults() {
    return {
        username: '',
        password: '',
        name: '',
        phone: '',
        email: '',
        remark: '',
        status: 1,
        accountType: 2,
        companyVisible: defaultCompanyVisible(2),
        roleIds: [],
    }
}

function resetForm() {
    Object.assign(form, createDefaults())
    formRef.value?.clearValidate()
}

// 打开时初始化：统一 watch(open)，不使用弹窗动画回调或 open 的 update 事件做初始化
watch(open, (val) => {
    if (val) handleOpen()
    else resetForm()
})

async function handleOpen() {
    resetForm()
    await loadRoleOptions()
    loadMenuTree()
}

/**
 * 加载角色候选集：**按账号类型二选一，不做合并**
 *
 *   | 账号类型 | 唯一来源接口 | 后端条件 |
 *   |---------|------------|---------|
 *   | 1-平台内置 | `POST /role/listCompanySystemRole` | company_id='0' AND applicable_company_level=1 AND status=1 AND id!=1 |
 *   | 2-企业内部 | `GET /role/GetRoleList?companyId=` | company_id=<企业> AND role_type=2 |
 *
 * @param {number} [type] 账号类型（默认取表单当前值）
 */
async function loadRoleOptions(type = form.accountType) {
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

/** 账号类型变更：切换角色候选集（平台内置↔企业内部来源不同），并带出「企业可见」默认值。
 *  候选集整体更换后，原已选角色必然不在新集合内，故一并清空，避免下拉残留孤儿 ID。 */
function handleAccountTypeChange(accountType) {
    form.roleIds = []
    form.companyVisible = defaultCompanyVisible(accountType)
    loadRoleOptions(accountType)
}

function buildCreatePayload() {
    // 抽到 constants.js 便于单测（见该函数注释：name / parent_id 必须恒下发）
    return buildCreateAccountPayload(form, {
        companyId: props.companyId,
        parentId: props.adminUserId,
        isPlatformAdmin: props.isPlatformAdmin,
    })
}

async function handleSubmit() {
    try {
        await formRef.value?.validate()
    } catch {
        return
    }
    if (!form.roleIds.length) {
        message.warning('请至少选择一个角色')
        return
    }
    // parent_id 后端必填：目标企业若无管理员（主账号）则无法建号
    if (!props.adminUserId) {
        message.warning('该企业暂无管理员账号，无法创建子账号')
        return
    }
    loading.value = true
    try {
        const res = await createSubAccount(buildCreatePayload())
        if (res?.code === 0) {
            message.success('账号创建成功')
            open.value = false
            emit('success')
        } else {
            message.error(res?.msg || '账号创建失败')
        }
    } catch (err) {
        message.error(err?.msg || '账号创建失败')
    } finally {
        loading.value = false
    }
}
</script>

<template>
    <a-modal v-model:open="open" title="新增账号" :width="560" :mask="{ closable: false }" destroy-on-hidden>
        <a-form ref="formRef" :model="form" :rules="rules" layout="vertical" :disabled="loading">
            <a-form-item label="登录账号" name="username" required>
                <a-input v-model:value="form.username" placeholder="6-18位，非中文" :maxlength="18" />
            </a-form-item>

            <a-form-item label="登录密码" name="password" required>
                <a-input-password v-model:value="form.password" placeholder="请输入登录密码" />
            </a-form-item>

            <a-form-item label="姓名" name="name" required>
                <a-input v-model:value="form.name" placeholder="请输入姓名" />
            </a-form-item>

            <a-form-item label="手机号" name="phone">
                <a-input v-model:value="form.phone" placeholder="请输入手机号（可选）" />
            </a-form-item>

            <a-form-item label="邮箱" name="email">
                <a-input v-model:value="form.email" placeholder="请输入邮箱（可选）" />
            </a-form-item>

            <a-form-item label="状态" name="status">
                <a-switch v-model:checked="form.status" :checked-value="1" :un-checked-value="0"
                    checked-children="启用" un-checked-children="禁用" />
            </a-form-item>

            <!-- 账号类型：企业侧不下发该字段，服务端按「未传兜底 2-企业内部」落库，故不渲染可改控件 -->
            <a-form-item v-if="isPlatformAdmin" label="账号类型" name="accountType">
                <a-select v-model:value="form.accountType" :options="ACCOUNT_TYPE_OPTIONS" style="width: 100%"
                    @change="handleAccountTypeChange" />
                <div class="form-tip">平台内置只可选平台定义角色，企业内部只可选企业内角色；切换类型会清空已选并重新加载</div>
            </a-form-item>
            <a-form-item v-else label="账号类型">
                <a-tag color="cyan">企业内部</a-tag>
                <span class="form-tip">企业侧不设置该字段，按默认值落库为企业内部</span>
            </a-form-item>

            <!-- 企业可见：平台侧独有概念 -->
            <a-form-item v-if="isPlatformAdmin" label="企业可见" name="companyVisible">
                <a-select v-model:value="form.companyVisible" :options="companyVisibleOptions" style="width: 100%" />
                <div class="form-tip">企业侧列表仅展示「可见」的账号</div>
            </a-form-item>

            <a-form-item label="关联角色" name="roleIds" required>
                <a-select v-model:value="form.roleIds" mode="multiple" placeholder="请选择角色" style="width: 100%"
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

            <a-form-item label="备注" name="remark">
                <a-textarea v-model:value="form.remark" :rows="3" placeholder="请输入备注（可选）" />
            </a-form-item>
        </a-form>

        <template #footer>
            <a-button @click="open = false" :disabled="loading">
                <template #icon><CloseOutlined /></template>取消
            </a-button>
            <a-button type="primary" :loading="loading" @click="handleSubmit">
                <template #icon><SettingOutlined /></template>确认创建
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
