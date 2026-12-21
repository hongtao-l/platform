<template>
    <hm-container>
        <!-- 查询表单 -->
        <a-card hoverable>
            <a-form :model="searchForm" ref="searchFormRef" layout="inline" :label-col="{ flex: '100px' }" class="search-form">
                <a-form-item name="phone">
                    <a-input v-model:value="searchForm.phone" placeholder="请输入注册手机号" allow-clear style="width: 250px;" />
                </a-form-item>
                <a-form-item name="registerDateRange">
                    <a-range-picker v-model:value="searchForm.registerDateRange" :placeholder="['注册开始日期', '注册结束日期']"
                        style="width: 360px;" />
                </a-form-item>

                <a-form-item name="account">
                    <a-input v-model:value="searchForm.account" placeholder="请输入账号" allow-clear style="width: 250px;" />
                </a-form-item>
                <a-form-item>
                    <a-space size="small">
                        <a-button type="primary" @click="handleSearch">
                            <template #icon><SearchOutlined /></template>查询
                        </a-button>
                        <a-button @click="handleReset">
                            <template #icon><ReloadOutlined /></template>重置
                        </a-button>
                    </a-space>
                </a-form-item>
            </a-form>
        </a-card>

        <!-- 表格 -->
        <a-card class="mt-12" hoverable>
            <a-table :data-source="tableData" :columns="columns" :loading="loading" style="width: 100%" bordered
                :scroll="{ x: 1200 }"
                :pagination="tablePagination" @change="handleTableChange">
                <template #bodyCell="{ column, record, index }">
                    <template v-if="column.key === 'index'">
                        {{ (page - 1) * pageSize + index + 1 }}
                    </template>
                    <template v-else-if="column.key === 'roleNames'">
                        <a-tag v-for="item in record.roleNames" :key="item">{{ item }}</a-tag>
                    </template>
                    <template v-else-if="column.key === 'companyId'">
                        {{ record.companyId || '-' }}
                    </template>
                    <template v-else-if="column.key === 'createdAt'">
                        {{ formatDateTime(record.createdAt) }}
                    </template>
                </template>
            </a-table>
        </a-card>
    </hm-container>
</template>

<script setup>
import { ref } from 'vue'
import dayjs from 'dayjs'
import { App } from 'antdv-next'
import { SearchOutlined, ReloadOutlined } from '@antdv-next/icons'
import { getUserList } from '@/api/user.js'
import HmContainer from '@/layouts/hmContainer.vue'
import { formatDateTime } from '@/utils/index.js'

const { message } = App.useApp()

// 搜索表单
const searchFormRef = ref(null)
const searchForm = ref({
    phone: '',
    registerDateRange: [],
    accountType: '',
    account: '',
    companyId: ''
})

// 表格数据
const loading = ref(false)
const tableData = ref([])

// 表格列定义
const columns = [
    { title: '序号', key: 'index', width: 80 },
    { title: '账号', dataIndex: 'username', key: 'username', width: 120 },
    { title: '注册手机号', dataIndex: 'phone', key: 'phone', width: 130 },
    { title: '所属角色', key: 'roleNames', width: 120 },
    { title: '邮箱', dataIndex: 'email', key: 'email', width: 150 },
    { title: '公司ID', key: 'companyId', width: 100 },
    { title: '创建时间', key: 'createdAt', width: 180 },
    { title: '状态', dataIndex: 'status', key: 'status', width: 100 },
]

// 分页
const page = ref(1)
const pageSize = ref(10)
const total = ref(0)

// 选中的行
const selectedRows = ref([])


// 获取列表数据
const getList = async (params = {}) => {
    try {
        loading.value = true
        const res = await getUserList({
            page: page.value,
            pageSize: pageSize.value,
            ...params
        })

        if (res && res.data) {
            // 直接使用接口返回的数据，不做字段映射
            tableData.value = res.data.list
            total.value = res.data.page.totalCount
        }
    } catch (error) {
        console.error('获取列表失败:', error)
        message.error('获取列表失败')
    } finally {
        loading.value = false
    }
}

// a-table 内置分页（skill：pagination 只做配置，翻页走 a-table @change）
const tablePagination = computed(() => ({
    current: page.value,
    pageSize: pageSize.value,
    total: total.value,
    showSizeChanger: true,
    showQuickJumper: true,
    showTotal: (t) => `共 ${t} 条`,
}))

const handleTableChange = (pager) => {
    if (pager.current !== page.value) page.value = pager.current
    if (pager.pageSize !== pageSize.value) pageSize.value = pager.pageSize
    getList()
}

// 查询
const handleSearch = () => {
    page.value = 1
    const params = { ...searchForm.value }

    // 处理日期范围，拆分为 startTime 和 endTime
    if (params.registerDateRange && params.registerDateRange.length === 2) {
        // a-range-picker 的值为 [dayjs, dayjs]，转回秒级时间戳提交（与原 value-format="X" 一致）
        params.startTime = Math.floor(dayjs(params.registerDateRange[0]).valueOf() / 1000)
        params.endTime = Math.floor(dayjs(params.registerDateRange[1]).valueOf() / 1000)
    }
    delete params.registerDateRange
    delete params.accountType  // 移除前端自定义的字段

    // 过滤空值
    Object.keys(params).forEach(key => {
        if (params[key] === '' || params[key] === null || params[key] === undefined) {
            delete params[key]
        }
    })

    getList(params)
}

// 重置
const handleReset = () => {
    searchFormRef.value.resetFields()
    page.value = 1
    getList()
}

// 表格选择改变
const handleSelectionChange = (selection) => {
    selectedRows.value = selection
}

// 初始化加载
getList()
</script>

<style lang="scss" scoped>
.company-user-container {
    padding: 16px;
}
</style>
