<script setup>
import { ref, computed } from 'vue'
import { App } from 'antdv-next'
import { BankOutlined, CreditCardOutlined, PlusOutlined, EyeOutlined, CheckOutlined, EditOutlined, DeleteOutlined, SettingOutlined } from '@antdv-next/icons'
import { onlinePayList, onlinePayDelete, onlinePaySetDefault } from '@/api/finance/index.js'
import { corporateTransfer } from '@/api/finance/index.js'
import { fmtUnix } from '@/utils/index.js'
import CorporateAccountDialog from './CorporateAccountDialog.vue'
import OnlinePayDrawer from './OnlinePayDrawer.vue'
import OnlinePayDetailDialog from './OnlinePayDetailDialog.vue'

const { message, modal } = App.useApp()

// 对公账户
const corpAccount = ref({})
const corpDialogVisible = ref(false)

async function loadCorpAccount() {
    try {
        const res = await corporateTransfer()
        if (res.code === 0) corpAccount.value = res.data || {}
    } catch { /* ignore */ }
}

// 在线收款账户
const loading = ref(false)
const tableData = ref([])
const page = ref(1)
const pageSize = ref(10)
const total = ref(0)

const channelMap = { 1: '支付宝', 2: '微信' }

async function getList() {
    loading.value = true
    try {
        const res = await onlinePayList({ page: page.value, pageSize: pageSize.value })
        if (res.code === 0) {
            tableData.value = res.data?.list || []
            total.value = res.data?.page?.totalCount || 0
        }
    } finally {
        loading.value = false
    }
}

function handleDelete(row) {
    modal.confirm({
        title: '提示',
        content: '确定删除该收款账户吗？',
        okType: 'danger',
        onOk: async () => {
            const res = await onlinePayDelete({ id: row.id })
            if (res.code === 0) {
                message.success('删除成功')
                getList()
            }
        },
    })
}

function handleSetDefault(row) {
    modal.confirm({
        title: '提示',
        content: '确定将该账户设为默认吗？',
        onOk: async () => {
            const res = await onlinePaySetDefault(row.id)
            if (res.code === 0) {
                message.success('设置成功')
                getList()
            }
        },
    })
}

// 新增/编辑
const payDrawerVisible = ref(false)
const payEditData = ref(null)
function openAdd() { payEditData.value = null; payDrawerVisible.value = true }
function openEdit(row) { payEditData.value = row; payDrawerVisible.value = true }

// 详情
const detailDialogVisible = ref(false)
const detailRow = ref(null)
function openDetail(row) { detailRow.value = row; detailDialogVisible.value = true }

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

const columns = [
    { title: '序号', key: 'index', width: 60, align: 'center' },
    { title: '账户名', key: 'title', width: 180 },
    { title: '收款渠道', key: 'payChannel', width: 100 },
    { title: '账户详情', key: 'detail', width: 80, align: 'center' },
    { title: '更新时间', key: 'updatedAt', width: 160 },
    { title: '操作人', dataIndex: 'operateUser', key: 'operateUser', width: 80 },
    { title: '操作', key: 'action', width: 200, align: 'center' },
]

loadCorpAccount()
getList()
</script>

<template>
    <div>
        <!-- 对公收款账户 -->
        <div class="corp-section mb-24">
            <div class="flex items-center justify-between mb-12">
                <div class="flex items-center gap-6">
                    <BankOutlined :style="{ fontSize: '18px', color: '#409eff' }" />
                    <span class="font-600 text-15">平台对公收款账户</span>
                </div>
                <a-button type="link" @click="corpDialogVisible = true"><template #icon><SettingOutlined /></template>配置</a-button>
            </div>
            <div class="corp-info">
                <a-row :gutter="24">
                    <a-col :span="12">
                        <span class="corp-label">收款户名：</span>
                        <span>{{ corpAccount.accountTitle || '-' }}</span>
                    </a-col>
                    <a-col :span="12">
                        <span class="corp-label">收款银行：</span>
                        <span>{{ corpAccount.bankTitle || '-' }}</span>
                    </a-col>
                </a-row>
                <a-row :gutter="24" class="mt-8">
                    <a-col :span="12">
                        <span class="corp-label">开户行号：</span>
                        <span>{{ corpAccount.bankCode || '-' }}</span>
                    </a-col>
                    <a-col :span="12">
                        <span class="corp-label">银行账号：</span>
                        <span>{{ corpAccount.bankAccount || '-' }}</span>
                    </a-col>
                </a-row>
            </div>
        </div>

        <!-- 在线收款账户列表 -->
        <div class="flex items-center justify-between mb-12">
            <div class="flex items-center gap-6">
                <CreditCardOutlined :style="{ fontSize: '18px', color: '#409eff' }" />
                <span class="font-600 text-15">在线收款账户列表</span>
            </div>
            <a-button type="primary" @click="openAdd">
                <template #icon><PlusOutlined /></template>新增收款账户
            </a-button>
        </div>

        <a-table :data-source="tableData" :loading="loading" bordered :columns="columns" row-key="id"
            :pagination="tablePagination" :scroll="{ x: 900 }" @change="handleTableChange">
            <template #bodyCell="{ column, record, index }">
                <template v-if="column.key === 'index'">
                    {{ (page - 1) * pageSize + index + 1 }}
                </template>
                <template v-else-if="column.key === 'title'">
                    <a-tag v-if="record.isDefault" color="warning" class="mr-4">默认</a-tag>
                    {{ record.title || '-' }}
                </template>
                <template v-else-if="column.key === 'payChannel'">
                    <a-tag :color="record.payChannel === 1 ? 'blue' : 'success'">{{ channelMap[record.payChannel] || '-' }}</a-tag>
                </template>
                <template v-else-if="column.key === 'detail'">
                    <a-button type="link" size="small" class="p-0" @click="openDetail(record)"><template #icon><EyeOutlined /></template>查看</a-button>
                </template>
                <template v-else-if="column.key === 'updatedAt'">
                    {{ fmtUnix(record.updatedAt) }}
                </template>
                <template v-else-if="column.key === 'action'">
                    <a-space :size="8">
                        <a-button v-if="!record.isDefault" type="link" size="small" class="p-0"
                            @click="handleSetDefault(record)"><template #icon><CheckOutlined /></template>设为默认</a-button>
                        <a-button type="link" size="small" class="p-0" @click="openEdit(record)"><template #icon><EditOutlined /></template>编辑</a-button>
                        <a-button type="link" size="small" class="p-0" danger @click="handleDelete(record)"><template #icon><DeleteOutlined /></template>删除</a-button>
                    </a-space>
                </template>
            </template>
        </a-table>

        <CorporateAccountDialog v-model="corpDialogVisible" :data="corpAccount" @success="loadCorpAccount" />
        <OnlinePayDrawer v-model="payDrawerVisible" :edit-data="payEditData" @success="getList" />
        <OnlinePayDetailDialog v-model="detailDialogVisible" :row="detailRow" />
    </div>
</template>

<style scoped>
.corp-section {
    border: 1px solid #e4e7ed;
    border-radius: 8px;
    padding: 16px 20px;
}
.corp-info {
    font-size: 14px;
    color: #303133;
    line-height: 2;
}
.corp-label {
    color: #909399;
}
</style>
