<template>
    <hm-container>
        <a-card variant="borderless" class="mb-24">
            <!-- 搜索区域 -->
            <a-form :model="searchForm" layout="inline" @submit.prevent>
                <a-form-item>
                    <a-input v-model:value="searchForm.merchantName" placeholder="请输入4G卡商" allow-clear style="width: 200px" @press-enter="handleSearch" />
                </a-form-item>
                <a-form-item v-if="appStore.isPlatform">
                    <company-search-select v-model="searchForm.companyId" :options="companyOptions" />
                </a-form-item>
                <a-form-item>
                    <a-space size="small">
                        <a-button type="primary" @click="handleSearch"><template #icon><SearchOutlined /></template>查询</a-button>
                        <a-button @click="handleReset"><template #icon><ReloadOutlined /></template>重置</a-button>
                    </a-space>
                </a-form-item>
            </a-form>
        </a-card>

        <a-card variant="borderless">
            <!-- 卡商管理按钮 -->
            <div class="mb-16">
                <a-button type="primary" @click="handleAddMerchant"><template #icon><PlusOutlined /></template>配置卡商</a-button>
            </div>

            <!-- 表格 -->
            <a-table :data-source="tableData" :columns="columns" bordered row-key="id" :scroll="{ x: 1560 }"
                :pagination="tablePagination" @change="handleTableChange">
                <template #bodyCell="{ column, record, index }">
                    <template v-if="column.key === 'index'">
                        <span>{{ (page - 1) * pageSize + index + 1 }}</span>
                    </template>
                    <template v-else-if="column.key === 'pool'">
                        <template v-if="record.poolId && record.poolName">
                            <div>{{ record.poolName }}</div>
                            <div class="text-gray-400 text-12">{{ record.poolCompanyName || '-' }}</div>
                        </template>
                        <span v-else>-</span>
                    </template>
                    <template v-else-if="column.key === 'packageManageType'">
                        <template v-if="record.poolId">
                            <div><a-tag color="blue">流量池</a-tag></div>
                            <div class="text-gray-500 text-12">平台内部管理</div>
                        </template>
                        <span v-else>卡商后台管理</span>
                    </template>
                    <template v-else-if="column.key === 'sourceCompany'">
                        <div>{{ record.companyName || '-' }}</div>
                        <div v-if="record.companyId && record.companyId !== '0'" class="text-gray-400 text-12">{{ record.companyId }}</div>
                    </template>
                    <template v-else-if="column.key === 'apiDomain'">
                        <a-tooltip :title="record.apiDomain">
                            <span class="table-cell-ellipsis">{{ record.apiDomain }}</span>
                        </a-tooltip>
                    </template>
                    <template v-else-if="column.key === 'purchaseUrl'">
                        <a-tooltip :title="record.purchaseUrl">
                            <span class="table-cell-ellipsis">{{ record.purchaseUrl }}</span>
                        </a-tooltip>
                    </template>
                    <template v-else-if="column.key === 'signConfig'">
                        <a-button type="link" size="small" class="p-0" @click="handleViewConfig(record)"><template #icon><EyeOutlined /></template>查看</a-button>
                    </template>
                    <template v-else-if="column.key === 'signStatus'">
                        <a-tag v-if="record.signStatus === 0" color="default">待验证</a-tag>
                        <a-tag v-else-if="record.signStatus === 1" color="success">通过</a-tag>
                        <a-tag v-else-if="record.signStatus === 2" color="error">未通过</a-tag>
                        <span v-else>—</span>
                    </template>
                    <template v-else-if="column.key === 'lastVerifyTime'">
                        {{ formatterTime(record.lastVerifyTime) }}
                    </template>
                    <template v-else-if="column.key === 'action'">
                        <a-space :size="8">
                            <a-button v-hasPermi="'4g:cardDealerConfig:edit'" type="link" size="small" class="p-0" @click="handleProtocolConfig(record)"><template #icon><EditOutlined /></template>修改配置</a-button>
                            <a-button type="link" size="small" class="p-0" @click="handleModifyKey(record)" :disabled="record.verifyLoading">
                                <template #icon v-if="!record.verifyLoading"><SafetyCertificateOutlined /></template>
                                <template #icon v-else><LoadingOutlined /></template>
                                <span v-if="record.verifyLoading">验证中...</span>
                                <span v-else>验证签名</span>
                            </a-button>
                            <a-button v-hasPermi="'4g:cardDealerConfig:delete'" type="link" size="small" class="p-0" danger @click="handleEdit(record)"><template #icon><DeleteOutlined /></template>删除</a-button>
                        </a-space>
                    </template>
                </template>
            </a-table>
        </a-card>

        <!-- 签名配置对话框 -->
        <a-modal v-model:open="signConfigVisible" title="签名配置" width="500px" destroy-on-hidden>
            <a-spin :spinning="signConfigLoading">
                <div class="sign-config-content">
                    <div class="config-item">
                        <span class="config-label">Key:</span>
                        <span class="config-value">{{ currentSignConfig.appKey }}</span>
                        <a-button type="text" @click="handleCopy(currentSignConfig.appKey)"><template #icon><CopyOutlined /></template></a-button>
                    </div>
                    <div class="config-item">
                        <span class="config-label">Secret:</span>
                        <span class="config-value">{{ currentSignConfig.appSecret }}</span>
                        <a-button type="text" @click="handleCopy(currentSignConfig.appSecret)"><template #icon><CopyOutlined /></template></a-button>
                    </div>
                </div>
            </a-spin>
        </a-modal>

        <!-- 卡商配置抽屉 -->
        <add-card-config v-model="addVisible" :id="editId" @success="handleAddSuccess" />
    </hm-container>
</template>

<script setup>
import { ref, reactive, computed } from 'vue'
import { App } from 'antdv-next'
import { SearchOutlined, ReloadOutlined, PlusOutlined, EyeOutlined, EditOutlined, SafetyCertificateOutlined, LoadingOutlined, DeleteOutlined, CopyOutlined } from '@antdv-next/icons'
import AddCardConfig from './add.vue'
import CompanySearchSelect from './companySearchSelect.vue'
import { getCardMerchantList, getSignConfig, deleteCardMerchant, verifySignature } from '@/api/4G/index.js'
import { getAllCompanies } from '@/api/company.js'
import dayjs from 'dayjs'
import { useClipboard } from '@vueuse/core'
import { useAppStore } from '@/stores/app.js'

const { message, modal, notification } = App.useApp()

const appStore = useAppStore()

const searchForm = reactive({
    merchantName: '',
    companyId: '',
})

const allCompanyList = ref([])

const companyOptions = computed(() => allCompanyList.value.map(item => ({
    value: item.companyId,
    label: item.companyName,
})))

// 加载所有企业列表
const loadAllCompanies = async () => {
    try {
        const res = await getAllCompanies()
        if (res.code === 0 && res.data?.list) {
            allCompanyList.value = res.data.list
        }
    } catch (error) {
        console.error('获取企业列表失败:', error)
    }
}

const signConfigVisible = ref(false)
const signConfigLoading = ref(false)
const currentSignConfig = ref({
    appKey: '',
    appSecret: ''
})

const addVisible = ref(false)
const editId = ref(null)

const tableData = ref([])

const page = ref(1)
const pageSize = ref(10)
const total = ref(0)

// a-table 内置分页（skill：pagination 只做配置，翻页走 a-table @change）
const tablePagination = computed(() => ({
    current: page.value,
    pageSize: pageSize.value,
    total: total.value,
    showSizeChanger: true,
    pageSizeOptions: ['10', '20', '50'],
    showTotal: (t) => `共 ${t} 条`,
}))

// 分页/排序变化回调（skill：@change 首参为 pager 对象）
function handleTableChange(pager) {
    if (pager.current !== page.value) page.value = pager.current
    if (pager.pageSize !== pageSize.value) pageSize.value = pager.pageSize
    getList()
}

const columns = [
    { title: '序号', key: 'index', width: 60, align: 'center' },
    { title: '卡商名称', key: 'merchantName', dataIndex: 'merchantName', width: 140 },
    { title: '所属流量池', key: 'pool', width: 180 },
    { title: '套餐管理方式', key: 'packageManageType', width: 150 },
    ...(appStore.isPlatform ? [{ title: '所属企业', key: 'sourceCompany', width: 180 }] : []),
    { title: '接口域名', key: 'apiDomain', dataIndex: 'apiDomain', width: 150 },
    { title: '购买地址', key: 'purchaseUrl', dataIndex: 'purchaseUrl', width: 150 },
    { title: '签名配置', key: 'signConfig', width: 100, align: 'center' },
    { title: '签名验证', key: 'signStatus', dataIndex: 'signStatus', width: 100, align: 'center' },
    { title: '最后验证时间', key: 'lastVerifyTime', dataIndex: 'lastVerifyTime', width: 180, align: 'center' },
    { title: '操作', key: 'action', width: 240, align: 'center', fixed: 'right' },
]
function formatterTime(time) {
    return time ? dayjs(time * 1000).format('YYYY-MM-DD HH:mm:ss') : '-'
}
// 获取列表数据
const getList = async () => {
    try {
        const res = await getCardMerchantList({
            merchantName: searchForm.merchantName,
            companyId: searchForm.companyId,
            page: page.value,
            pageSize: pageSize.value
        })

        if (res.code === 0) {
            tableData.value = res.data.list.map(item => ({
                ...item,
                verifyLoading: false
            }))
            total.value = res.data.page.totalCount
        }
    } catch (error) {
        console.error('获取列表失败:', error)
        message.error('获取列表失败')
    }
}

// 查询
const handleSearch = () => {
    page.value = 1
    getList()
}

// 重置
const handleReset = () => {
    searchForm.merchantName = ''
    searchForm.companyId = ''
    page.value = 1
    getList()
}

// 卡商管理
const handleAddMerchant = () => {
    editId.value = null
    addVisible.value = true
}

// 配置成功回调
const handleAddSuccess = () => {
    getList()
}

// 查看配置
const handleViewConfig = async (row) => {
    try {
        signConfigVisible.value = true
        signConfigLoading.value = true
        const res = await getSignConfig(row.id)
        if (res.code === 0) {
            currentSignConfig.value = res.data
        }
    } catch (error) {
        console.error('获取签名配置失败:', error)
        message.error('获取签名配置失败')
    } finally {
        signConfigLoading.value = false
    }
}
const { copy: clipboardCopy } = useClipboard()

// 复制功能
const handleCopy = async (text) => {
    try {
        clipboardCopy(text);
        message.success('复制成功')
    } catch (error) {
        console.error('复制失败:', error)
        message.error('复制失败')
    }
}

// 删除
const handleEdit = (row) => {
    modal.confirm({
        title: '删除提醒',
        content: '你正在删除操作，删除不可逆，你确认要继续删除吗？',
        okText: '继续',
        cancelText: '取消',
        okButtonProps: { danger: true },
        onOk: async () => {
            try {
                const res = await deleteCardMerchant(row.id)
                if (res.code === 0) {
                    message.success('删除成功')
                    getList()
                }
            } catch (error) {
                console.error('删除失败:', error)
                message.error('删除失败')
            }
        },
    })
}

// 修改配置
const handleProtocolConfig = (row) => {
    editId.value = row.id
    addVisible.value = true
}

// 验证 签名
const handleModifyKey = async (row) => {
    try {
        row.verifyLoading = true
        const res = await verifySignature(row.id)
        if (res.data.signStatus === 1) {
            message.success('签名验证成功')
        } else {
            notification.error({
                message: '签名验证失败',
                description: `错误信息:${res.data.verifyErrorCode}:${res.data.verifyErrorMsg}`,
                duration: 0
            })
        }
    } catch (error) {
        console.error('验证签名失败', error)
    } finally {
        getList();
        row.verifyLoading = false
    }
}

if (appStore.isPlatform) loadAllCompanies()
getList()
</script>

<style scoped>
.sign-config-content {
    padding: 10px 0;
}

.config-item {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 12px 0;
    border-bottom: 1px solid #f0f0f0;
}

.config-item:last-child {
    border-bottom: none;
}

.config-label {
    min-width: 60px;
    color: #606266;
    font-weight: 500;
}

.config-value {
    flex: 1;
    color: #303133;
    word-break: break-all;
}

.table-cell-ellipsis {
    display: inline-block;
    max-width: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    vertical-align: bottom;
}
</style>
