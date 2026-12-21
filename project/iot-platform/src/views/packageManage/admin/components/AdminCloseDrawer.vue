<script setup>
import { ref, computed, watch } from 'vue'
import { App } from 'antdv-next'
import { CloseOutlined, DeleteOutlined, SearchOutlined } from '@antdv-next/icons'
import { batchCloseDevicePackage, batchCloseUserPackage, queryDevicePackagesRaw, queryUserPackages } from '@/api/packages/packageAdmin.js'
import CompanySelect from '@/components/select/companySelect.vue'
import dayjs from 'dayjs'
import utc from 'dayjs/plugin/utc'
dayjs.extend(utc)

const { message, modal } = App.useApp()

const show = defineModel('show', { default: false })
const emit = defineEmits(['success'])
const packageCompanyId = ref("");
const queriedCompanyId = ref(""); // 查询时快照，防止用户修改后传参错误
// 关闭类型: 1=设备套餐 2=用户套餐
const closeType = ref('1')
// 查询标识类型: 设备→1=License 2=设备DID  用户→3=UID 4=账号
const searchIdentType = ref("license")
const searchValue = ref('')

// 查询结果
const queried = ref(false)
const queryLoading = ref(false)
const deviceInfo = ref(null)

// 套餐列表
const loading = ref(false)
const currentPage = ref(1)
const pageSize = ref(10)
const tableData = ref([]) // 存储所有数据
const selectedKeys = ref([]) // 受控选中 row-key（OrderID）

const pagedTableData = computed(() => {
    const start = (currentPage.value - 1) * pageSize.value
    return tableData.value.slice(start, start + pageSize.value)
})

// 标识类型选项
const identOptions = computed(() => {
    if (closeType.value == '1') {
        return [
            { label: 'License', value: 'license' },
            { label: '设备DID', value: 'did' },
        ]
    }
    return [
        { label: 'UID', value: 'uid' },
        { label: '账号', value: 'account' },
    ]
})

// 关闭类型选项（radio :options）
const closeTypeOptions = [
    { label: '关闭设备套餐', value: '1' },
    { label: '关闭用户套餐', value: '2' },
]

// 切换关闭类型时重置
watch(() => closeType.value, () => {
    searchIdentType.value = identOptions.value[0].value
    resetResult()
})

function resetResult() {
    searchValue.value = ''
    queried.value = false
    queriedCompanyId.value = ''
    deviceInfo.value = null
    tableData.value = []
    selectedKeys.value = []
}

function handleOpen() {
    closeType.value = '1'
    searchIdentType.value = 'license'
    resetResult()
}

// 打开抽屉时重置（watch 打开方向，勿用 @after-open-change）
watch(show, (val) => { if (val) handleOpen() })

async function handleQuery() {
    if (!searchValue.value.trim()) {
        message.warning('请输入查询条件')
        return
    }
    queryLoading.value = true
    try {
        let res;
        if (closeType.value == '1') {
            res = await queryDevicePackagesRaw({
                [searchIdentType.value]: searchValue.value
            });
        } else {
            if (searchIdentType.value === "account" && !packageCompanyId.value.trim()) {
                message.warning('请选择套餐(App)企业')
                return
            }
            queriedCompanyId.value = packageCompanyId.value
            res = await queryUserPackages({
                [searchIdentType.value]: searchValue.value,
                companyId: packageCompanyId.value,
            });
        }

        if (res.code === 0) {
            currentPage.value = 1
            queriedCompanyId.value = packageCompanyId.value
            deviceInfo.value = res.data?.deviceInfo || null
            // raw接口：直接复制 PaaS 原始字段（rawList），不做二次转换
            tableData.value = res.data?.rawList || []
            selectedKeys.value = []
            queried.value = true
        }
    } catch { /* ignore */ } finally {
        queryLoading.value = false
    }
}

// 多选（:row-selection 受控，selectedKeys 存 row-key 值 OrderID）
function onSelectChange(keys) {
    selectedKeys.value = keys
}

// 由 row-key 反查原始行（供批量关闭用）
const selectedRows = computed(() => {
    const keySet = new Set(selectedKeys.value.map(k => String(k)))
    return tableData.value.filter(r => keySet.has(String(r.OrderID)))
})

function statusText(val) {
    if (val == 1) return '待生效'
    if (val == 2) return '生效中'
    if (val == 4) return '过期'
    if (val == 5) return '套餐被取消'
    return '-'
}
function statusColor(val) {
    if (val == 1) return '#409eff'
    if (val == 2) return '#67c23a'
    if (val == 4) return '#909399'
    if (val == 5) return '#ff4d4f'
    return '#909399'
}

async function handleClose(row) {
    // modal.confirm 取消也 resolve，必须用 onOk 回调
    const confirmed = await new Promise((resolve) => {
        modal.confirm({
            title: '提示',
            content: `确定关闭套餐「${row.PackageName}」吗？`,
            okText: '确定',
            cancelText: '取消',
            onOk: () => resolve(true),
            onCancel: () => resolve(false),
        })
    })
    if (!confirmed) return

    // 构建请求体
    const requestData = {
        packages: [{
            orderId: row.OrderID,
            packageId: row.PoID
        }]
    }

    // 根据关闭类型添加标识符字段
    if (closeType.value == '1') {
        // 设备套餐：license 或 did
            requestData.license = deviceInfo.value.license
    } else {
        // 用户套餐：uid 或 account
        if (searchIdentType.value === 'uid') {
            requestData.uid = searchValue.value
        } else if (searchIdentType.value === 'account') {
            requestData.account = searchValue.value
        }
    }

    let res;
    if (closeType.value == '1') {
        res = await batchCloseDevicePackage(requestData);
    } else {
        res = await batchCloseUserPackage({
            ...requestData,
            packageCompanyId: queriedCompanyId.value
        });
    }
    if (res.code === 0) {
        message.success('关闭成功')
        emit('success')
        handleQuery()
    }
}

async function handleBatchClose() {
    if (selectedRows.value.length === 0) {
        message.warning('请选择要关闭的套餐')
        return
    }
    const confirmed = await new Promise((resolve) => {
        modal.confirm({
            title: '提示',
            content: `确定批量关闭选中的 ${selectedRows.value.length} 个套餐吗？`,
            okText: '确定',
            cancelText: '取消',
            onOk: () => resolve(true),
            onCancel: () => resolve(false),
        })
    })
    if (!confirmed) return

    // 构建请求体
    const requestData = {
        packages: selectedRows.value.map(r => ({
            orderId: r.OrderID,
            packageId: r.PoID
        }))
    }

    // 根据关闭类型添加标识符字段
    if (closeType.value == '1') {
        // 设备套餐：license 或 did
        if (searchIdentType.value === 'license') {
            requestData.license = searchValue.value
        } else if (searchIdentType.value === 'did') {
            requestData.did = searchValue.value
        }
    } else {
        // 用户套餐：uid 或 account
        if (searchIdentType.value === 'uid') {
            requestData.uid = searchValue.value
        } else if (searchIdentType.value === 'account') {
            requestData.account = searchValue.value
        }
    }

    let res;
    if (closeType.value == 1) {
        res = await batchCloseDevicePackage(requestData);
    } else {
        res = await batchCloseUserPackage({
            ...requestData,
            packageCompanyId: queriedCompanyId.value
        });
    }
    if (res.code === 0) {
        message.success('批量关闭成功')
        emit('success')
        handleQuery()
    }
}

const tableColumns = [
    { title: '套餐信息', key: 'packageInfo', width: 140 },
    { title: '订单号', key: 'OrderID', dataIndex: 'OrderID', width: 150 },
    { title: '服务时长', key: 'duration', width: 80 },
    { title: '状态', key: 'status', width: 80 },
    { title: '购买时间', key: 'buyTime', width: 180 },
    { title: '失效时间', key: 'ExpireTime', dataIndex: 'ExpireTime', width: 160 },
    { title: '操作', key: 'action', width: 100, align: 'center', fixed: 'right' },
]

// 前端分页（row-selection 跨页保留选中，纯配置，翻页事件走 @change）
const tablePagination = computed(() => ({
    current: currentPage.value,
    pageSize: pageSize.value,
    total: tableData.value.length,
    showSizeChanger: true,
    pageSizeOptions: ['10', '20', '50', '100'],
    showTotal: (t) => `共 ${t} 条`,
}))

// 分页变化回调（a-table @change 首参为 pager 对象）
function handlePageChange(pager) {
    currentPage.value = pager.current
    pageSize.value = pager.pageSize
}
</script>

<template>
    <a-drawer v-model:open="show" :size="'60%'" placement="right"
        :mask="{ closable: false }" destroy-on-hidden>
        <template #title>
            <span class="text-16 font-600 text-danger">关闭套餐</span>
        </template>

        <div class="admin-close-form">
            <!-- 关闭类型切换 -->
            <a-radio-group v-model:value="closeType" class="mb-16" option-type="button"
                :options="closeTypeOptions" />

            <!-- 查询条件 -->
            <div class="flex items-center gap-12 mb-20">
                <a-radio-group v-model:value="searchIdentType" :options="identOptions" />
                <CompanySelect v-if="searchIdentType === 'account'" placeholder="请选择套餐(App)企业"
                    v-model="packageCompanyId" style="width: 180px" />
                <a-input v-model:value="searchValue" placeholder="请输入查询内容" allow-clear style="flex: 1;"
                    @keyup.enter="handleQuery" />
                <a-button type="primary" :loading="queryLoading" @click="handleQuery">
                    <template #icon><SearchOutlined /></template>查询套餐
                </a-button>
            </div>

            <!-- 查询结果区域 -->
            <template v-if="queried">
                <!-- 基础信息（仅设备套餐显示） -->
                <template v-if="closeType === '1' && deviceInfo">
                    <div class="font-600 text-16 mb-8">设备基础信息</div>
                    <a-descriptions :column="2" bordered class="mb-20"
                        :items="[
                            { key: 'did', label: '设备DID', content: deviceInfo.did || '--' },
                            { key: 'license', label: 'License', content: deviceInfo.license || '--' },
                            { key: 'companyName', label: '设备企业', content: deviceInfo.companyName || '--' },
                            { key: 'companyId', label: '企业ID', content: deviceInfo.companyId || '--' },
                        ]" />
                </template>

                <!-- 有效套餐列表 -->
                <div class="flex justify-between items-center mb-8">
                    <div class="font-600 text-16">有效套餐列表</div>
                    <a-button size="small" danger :disabled="selectedRows.length === 0" @click="handleBatchClose">
                        <template #icon><DeleteOutlined /></template>批量关闭
                    </a-button>
                </div>
                <a-table :data-source="pagedTableData" :columns="tableColumns" :loading="loading" bordered
                    style="width: 100%" row-key="OrderID" :scroll="{ x: 900 }" :pagination="tablePagination"
                    :row-selection="{ selectedRowKeys: selectedKeys, onChange: onSelectChange, preserveSelectedRowKeys: true }"
                    @change="handlePageChange">
                    <template #bodyCell="{ column, record }">
                        <template v-if="column.key === 'packageInfo'">
                            <div class="font-500">{{ record.PackageName }}</div>
                            <div class="text-gray-400 text-12">ID: {{ record.PoID }}</div>
                        </template>
                        <template v-else-if="column.key === 'duration'">
                            {{ record.Duration }}天
                        </template>
                        <template v-else-if="column.key === 'status'">
                            <span :style="{ color: statusColor(record.Status) }">● {{ statusText(record.Status) }}</span>
                        </template>
                        <template v-else-if="column.key === 'buyTime'">
                            <div>{{ dayjs.utc(record.BuyTime).local().format('YYYY-MM-DD HH:mm:ss') }}</div>
                            <div class="text-gray-400 text-12">{{ record.BuyTime }} (UTC)</div>
                        </template>
                        <template v-else-if="column.key === 'action'">
                            <a-button type="link" size="small" class="p-0" danger @click="handleClose(record)">
                                <template #icon><DeleteOutlined /></template>关闭
                            </a-button>
                        </template>
                    </template>
                </a-table>
            </template>
        </div>
    </a-drawer>
</template>

<style scoped>
.admin-close-form {
    padding: 0 4px;
}


.text-danger {
    color: #ff4d4f;
}
</style>
