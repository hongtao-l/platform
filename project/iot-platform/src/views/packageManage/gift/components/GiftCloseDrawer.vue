<script setup>
import { ref, computed, watch } from 'vue'
import { App } from 'antdv-next'
import { SearchOutlined, DeleteOutlined, CloseOutlined } from '@antdv-next/icons'
import { batchCloseDevicePackage, batchCloseUserPackage, queryDevicePackagesRaw, queryUserPackages } from '@/api/packages/packageAdmin.js'
import { useAppStore } from '@/stores/app.js'
import dayjs from 'dayjs'
import utc from 'dayjs/plugin/utc'
dayjs.extend(utc)

const appStore = useAppStore()
const { message, modal } = App.useApp()

const show = defineModel('show', { default: false })
const emit = defineEmits(['success'])

// 关闭类型: '1'=设备套餐 '2'=用户套餐
const closeType = ref('1')
// 标识类型: 设备→license/did, 用户→uid/account
const searchIdentType = ref('license')
const searchValue = ref('')

// 查询状态
const queried = ref(false)
const queryLoading = ref(false)
const deviceInfo = ref(null)
const tableData = ref([])
const selectedKeys = ref([])

// 标识类型选项（联动 closeType）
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

// 切换关闭类型时重置
watch(() => closeType.value, () => {
    searchIdentType.value = identOptions.value[0].value
    resetResult()
})

function handleOpen() {
    closeType.value = '1'
    searchIdentType.value = 'license'
    resetResult()
}

// 打开初始化（统一 watch，勿用 @open/@after-open-change）
watch(show, (val) => { if (val) handleOpen() })

function resetResult() {
    searchValue.value = ''
    queried.value = false
    deviceInfo.value = null
    tableData.value = []
    selectedKeys.value = []
}

// ===== 查询 =====
async function handleQuery() {
    if (!searchValue.value.trim()) {
        message.warning('请输入查询条件')
        return
    }
    queryLoading.value = true
    try {
        let res
        if (closeType.value == '1') {
            res = await queryDevicePackagesRaw({
                [searchIdentType.value]: searchValue.value,
                companyId: appStore.companyId,
            })
        } else {
            res = await queryUserPackages({
                [searchIdentType.value]: searchValue.value,
                companyId: appStore.companyId,
            })
        }
        if (res.code === 0) {
            deviceInfo.value = res.data?.deviceInfo || null
            // raw接口：直接复制 PaaS 原始字段（rawList），不做二次转换
            tableData.value = res.data?.rawList || []
            queried.value = true
        }
    } catch { /* ignore */ } finally {
        queryLoading.value = false
    }
}

function onSelectChange(keys) {
    selectedKeys.value = keys
}

const selectedRows = computed(() => tableData.value.filter(r => selectedKeys.value.includes(r.OrderID)))

const columns = [
    { title: '套餐信息', key: 'packageInfo', width: 140 },
    { title: '订单号', key: 'orderId', dataIndex: 'OrderID', width: 150 },
    { title: '服务时长', key: 'duration', width: 80 },
    { title: '状态', key: 'status', width: 90 },
    { title: '购买时间', key: 'buyTime', width: 180 },
    { title: '失效时间', key: 'expireTime', dataIndex: 'ExpireTime', width: 160 },
    { title: '操作', key: 'action', width: 60, fixed: 'right' },
]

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
    if (val == 5) return '#f56c6c'
    return '#909399'
}

// ===== 单条关闭 =====
function handleClose(row) {
    modal.confirm({
        title: '关闭套餐',
        content: `确定关闭套餐「${row.PackageName}」吗？`,
        okText: '确定',
        cancelText: '取消',
        okButtonProps: { danger: true },
        onOk: async () => {
            const requestData = {
                packages: [{ orderId: row.OrderID, packageId: row.PoID }],
            }
            if (closeType.value == '1') {
                requestData.license = deviceInfo.value.license
            } else {
                if (searchIdentType.value === 'uid') requestData.uid = searchValue.value
                else requestData.account = searchValue.value
            }
            let res
            if (closeType.value == '1') {
                res = await batchCloseDevicePackage(requestData)
            } else {
                res = await batchCloseUserPackage({
                    ...requestData,
                    packageCompanyId: appStore.companyId,
                })
            }
            if (res.code === 0) {
                message.success('关闭成功')
                emit('success')
                handleQuery()
            }
        },
    })
}

// ===== 批量关闭 =====
function handleBatchClose() {
    if (selectedRows.value.length === 0) {
        message.warning('请选择要关闭的套餐')
        return
    }
    modal.confirm({
        title: '批量关闭套餐',
        content: `确定批量关闭选中的 ${selectedRows.value.length} 个套餐吗？关闭后不可恢复。`,
        okText: '确定',
        cancelText: '取消',
        okButtonProps: { danger: true },
        onOk: async () => {
            const requestData = {
                packages: selectedRows.value.map(r => ({
                    orderId: r.OrderID,
                    packageId: r.PoID,
                })),
            }
            if (closeType.value == '1') {
                requestData.license = deviceInfo.value.license
            } else {
                if (searchIdentType.value === 'uid') requestData.uid = searchValue.value
                else requestData.account = searchValue.value
            }
            let res
            if (closeType.value == '1') {
                res = await batchCloseDevicePackage(requestData)
            } else {
                res = await batchCloseUserPackage({
                    ...requestData,
                    packageCompanyId: appStore.companyId,
                })
            }
            if (res.code === 0) {
                message.success('批量关闭成功')
                emit('success')
                handleQuery()
            }
        },
    })
}
</script>

<template>
    <a-drawer v-model:open="show" :size="900" placement="right"
        :mask="{ closable: false }" destroy-on-hidden>
        <template #title>
            <span class="text-16 font-600 text-danger">关闭套餐</span>
        </template>

        <div class="gift-close-form">
            <!-- 关闭类型切换 -->
            <a-radio-group v-model:value="closeType" class="mb-16" option-type="button"
                :options="[{ label: '关闭设备套餐', value: '1' }, { label: '关闭用户套餐', value: '2' }]" />

            <!-- 查询条件 -->
            <div class="flex items-center gap-12 mb-20">
                <a-radio-group v-model:value="searchIdentType"
                    :options="identOptions" />
                <a-input v-model:value="searchValue" placeholder="请输入查询内容" allow-clear
                    style="flex: 1" @keyup.enter="handleQuery" />
                <a-button type="primary" :loading="queryLoading" @click="handleQuery">
                    <template #icon><SearchOutlined /></template>查询套餐
                </a-button>
            </div>

            <!-- 查询结果区域 -->
            <template v-if="queried">
                <!-- 设备基础信息（仅设备方向） -->
                <template v-if="closeType === '1' && deviceInfo">
                    <div class="font-600 text-16 mb-8">设备基础信息</div>
                    <a-descriptions :column="2" bordered class="mb-20"
                        :items="[
                            { key: 'did', label: '设备DID', content: deviceInfo.did || '--' },
                            { key: 'license', label: 'License', content: deviceInfo.license || '--' },
                            { key: 'companyName', label: '所属企业', content: deviceInfo.companyName || '--' },
                            { key: 'companyId', label: '企业ID', content: deviceInfo.companyId || '--' },
                        ]" />
                </template>

                <!-- 有效套餐列表 -->
                <div class="flex justify-between items-center mb-8">
                    <div class="font-600 text-16">有效套餐列表</div>
                    <a-button size="small" danger :disabled="selectedKeys.length === 0" @click="handleBatchClose">
                        <template #icon><DeleteOutlined /></template>批量关闭
                    </a-button>
                </div>
                <a-table :data-source="tableData" :columns="columns" bordered style="width: 100%"
                    row-key="OrderID" :scroll="{ x: 900 }" :pagination="false"
                    :row-selection="{ selectedRowKeys: selectedKeys, onChange: onSelectChange }">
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
                                <template #icon><CloseOutlined /></template>关闭
                            </a-button>
                        </template>
                    </template>
                    <template #emptyText>
                        <a-empty description="该目标暂无生效中或待生效的套餐" />
                    </template>
                </a-table>
            </template>

            <!-- 未查询空状态 -->
            <a-empty v-if="!queried" description="请输入标识并查询套餐" />
        </div>
    </a-drawer>
</template>

<style scoped>
.gift-close-form {
    padding: 0 4px;
}

.text-danger {
    color: #f5222d;
}
</style>
