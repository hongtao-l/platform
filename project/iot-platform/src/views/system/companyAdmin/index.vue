<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { App } from 'antdv-next'
import { SearchOutlined, ReloadOutlined, TeamOutlined, UserOutlined } from '@antdv-next/icons'
import CompanySelect from '@/components/searchSelect/companySelect.vue'
import RoleManageDrawer from './components/RoleManageDrawer.vue'
import AccountManageDrawer from './components/AccountManageDrawer.vue'
import { getCompanyAccountOverviewList } from '@/api/system/companyAdmin.js'
import { getLevelRole } from '@/api/system/role.js'
import { useAppStore } from '@/stores/app.js'

const { message, modal } = App.useApp()
const route = useRoute()
const appStore = useAppStore()

/** 当前登录账号是否平台管理员（平台账号 + accountLevel=1），账号管理抽屉据此放开平台账号操作 */
const isPlatformAdmin = computed(() => Boolean(appStore.superAdminRole))

/**
 * 筛选条件：企业（CompanySelect）/ 企业角色（平台定义角色）
 *
 * 企业筛选用公共组件 `CompanySelect`：其内部自带「企业名称 / 企业Id」两个维度的切换
 * （`type1Label`/`type2Label` 默认值即这两项），因此本页不再自造维度下拉。
 * `CompanySelect` 的 `v-model` 恒定输出 **companyId**（见组件内 `defineModel()` + 两个分支
 * 都以 companyId 为值），故只写 `companyId` 一个字段、后端走 `company_id = ?` 精确匹配。
 */
const searchForm = reactive({
    companyId: '',
    roleId: undefined,
})

const roleOptions = ref([])
const tableData = ref([])
const loading = ref(false)
const page = ref(1)
const pageSize = ref(10)
const total = ref(0)

/** 角色管理抽屉 */
const roleDrawerOpen = ref(false)
const roleDrawerCompanyId = ref('')
const roleDrawerCompanyName = ref('')

/** 账号管理抽屉 */
const accountDrawerOpen = ref(false)
const accountDrawerCompanyId = ref('')
const accountDrawerCompanyName = ref('')
/** 该企业的管理员（主账号）用户ID：创建子账号时作为 parent_id 下发（后端必填） */
const accountDrawerAdminUserId = ref(0)

const columns = [
    { title: '企业信息', key: 'companyInfo', width: 240 },
    { title: '企业角色', key: 'roles', width: 240 },
    { title: '账号数', key: 'accountCount', dataIndex: 'accountCount', width: 100 },
    { title: '角色数', key: 'roleCount', dataIndex: 'roleCount', width: 100 },
    { title: '操作', key: 'action', width: 240, align: 'center', fixed: 'right' },
]

/**
 * 平台定义角色下拉（角色筛选项）
 *
 * 数据源：role.company_id = '0' AND role.applicable_company_level = 1（一级企业）AND status = 启用，
 * 即「平台定义角色」。使用不分页接口，避免用分页接口硬凑。
 *
 * 从「企业角色 → 关联企业」跳转时，携带的 roleId 可能不属于一级角色而不在本列表中，
 * 此时用路由带的 roleName 补一条选项，保证下拉能回显所选角色名称。
 */
async function loadRoleOptions() {
    try {
        const res = await getLevelRole(1, '0')
        // /role/getRolesByCompanyLevel 返回裸数组（RoleItem[]）
        const list = Array.isArray(res?.data) ? [...res.data] : Array.isArray(res) ? [...res] : []
        const queryRoleId = Number(route.query.roleId) || 0
        if (queryRoleId && !list.some((r) => Number(r.id) === queryRoleId)) {
            list.unshift({
                id: queryRoleId,
                roleName: String(route.query.roleName || `角色 ${queryRoleId}`),
            })
        }
        roleOptions.value = list
    } catch (error) {
        console.error('加载平台定义角色列表失败:', error)
        roleOptions.value = []
        message.error('加载平台定义角色列表失败')
    }
}

async function getList() {
    loading.value = true
    try {
        const params = {
            page: page.value,
            pageSize: pageSize.value,
            companyId: searchForm.companyId || undefined,
            roleId: searchForm.roleId || undefined,
        }
        const res = await getCompanyAccountOverviewList(params)
        tableData.value = res.data?.list ?? []
        total.value = res.data?.page?.totalCount ?? 0
    } catch (error) {
        console.error('加载企业账号概览列表失败:', error)
        tableData.value = []
        total.value = 0
        message.error('加载企业账号概览列表失败')
    } finally {
        loading.value = false
    }
}

function handleSearch() {
    page.value = 1
    getList()
}

function handleReset() {
    searchForm.companyId = ''
    searchForm.roleId = undefined
    page.value = 1
    getList()
}

/** 角色管理：按企业维度打开企业内角色抽屉 */
function handleRoleManage(row) {
    roleDrawerCompanyId.value = row.companyId
    roleDrawerCompanyName.value = row.name || ''
    roleDrawerOpen.value = true
}

/** 账号管理：按企业维度打开该企业账号抽屉 */
function handleAccountManage(row) {
    accountDrawerCompanyId.value = row.companyId
    accountDrawerCompanyName.value = row.name || ''
    accountDrawerAdminUserId.value = Number(row.adminUserId) || 0
    accountDrawerOpen.value = true
}

// a-table 内置分页
const tablePagination = computed(() => ({
    current: page.value,
    pageSize: pageSize.value,
    total: total.value,
    showSizeChanger: true,
    pageSizeOptions: ['10', '20', '50', '100'],
    showTotal: (t) => `共 ${t} 条`,
}))

function handleTableChange(pager) {
    page.value = pager.current
    pageSize.value = pager.pageSize
    getList()
}

onMounted(() => {
    // 接收路由传参，自动带入企业/角色筛选
    if (route.query.companyId) {
        searchForm.companyId = String(route.query.companyId)
    }
    if (route.query.roleId) {
        searchForm.roleId = Number(route.query.roleId)
    }
    loadRoleOptions()
    getList()
})
</script>

<template>
    <hmContainer>
        <a-card variant="borderless">
            <!-- 副标题 + 口径说明横幅：解释「企业可见」的默认行为，避免运营误判 -->
            <div class="page-sub-title"></div>
            <a-alert type="info" show-icon class="mb-16"
            title="平台监管全平台企业账号与角色"
                description="账号「企业可见」控制其是否出现在企业侧「内部账号」列表：平台内置账号默认对企业侧隐藏，企业内部账号默认可见，可逐账号覆盖。" />

            <!-- 搜索区域 -->
            <a-form :model="searchForm" layout="inline" class="mb-16" @submit.prevent>
                <a-form-item name="companyId">
                    <!--
                        公共组件，自带「企业名称 / 企业Id」维度切换（默认第一项即「企业名称」）。
                        不额外再配维度下拉，避免出现两套语义重复的切换控件。
                        选中即时查询（与全仓其他页面用法一致），故无需回车处理。
                    -->
                    <CompanySelect v-model="searchForm.companyId" :search-width="240" @change="handleSearch" />
                </a-form-item>

                <a-form-item name="roleId">
                    <a-select v-model:value="searchForm.roleId" placeholder="选择企业角色" allow-clear style="width: 200px"
                        :options="roleOptions.map(r => ({ value: r.id, label: r.roleName }))" />
                </a-form-item>

                <a-form-item>
                    <a-button type="primary" @click="handleSearch"><template #icon><SearchOutlined /></template>查询</a-button>
                    <a-button class="ml-8" @click="handleReset"><template #icon><ReloadOutlined /></template>重置</a-button>
                </a-form-item>
            </a-form>

            <!-- 企业维度表格 -->
            <a-table bordered :data-source="tableData" :columns="columns" :loading="loading" row-key="companyId"
                :pagination="tablePagination" :scroll="{ x: 920 }" @change="handleTableChange">
                <template #bodyCell="{ column, record }">
                    <template v-if="column.key === 'companyInfo'">
                        <div>{{ record.name }}</div>
                        <div class="sub-text">ID: {{ record.companyId }}</div>
                    </template>
                    <template v-else-if="column.key === 'roles'">
                        <template v-if="record.roleNames?.length">
                            <a-space :size="4" wrap>
                                <a-tag v-for="(roleName, index) in record.roleNames" :key="`${record.companyId}-${index}`">{{ roleName }}</a-tag>
                            </a-space>
                        </template>
                        <span v-else>-</span>
                    </template>
                    <template v-else-if="column.key === 'action'">
                        <a-space :size="8">
                            <a-button type="link" size="small" class="p-0" @click="handleRoleManage(record)"><template #icon><TeamOutlined /></template>管理角色</a-button>
                            <a-button type="link" size="small" class="p-0" @click="handleAccountManage(record)"><template #icon><UserOutlined /></template>管理账号</a-button>
                        </a-space>
                    </template>
                </template>
            </a-table>
        </a-card>

        <RoleManageDrawer v-model:open="roleDrawerOpen" :company-id="roleDrawerCompanyId"
            :company-name="roleDrawerCompanyName" @updated="getList" />

        <AccountManageDrawer v-model:open="accountDrawerOpen" :company-id="accountDrawerCompanyId"
            :company-name="accountDrawerCompanyName" :admin-user-id="accountDrawerAdminUserId"
            :is-platform-admin="isPlatformAdmin" @updated="getList" />
    </hmContainer>
</template>

<style scoped>

.sub-text {
    font-size: 12px;
    color: #909399;
    margin-top: 2px;
}
</style>
