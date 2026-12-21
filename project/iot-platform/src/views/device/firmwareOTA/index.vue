<template>
    <hmContainer>
        <a-card class="mb-12">
            <a-form :model="searchForm" layout="inline" @submit.prevent>
                <a-form-item>
                    <ProductSelect v-model="searchForm.productId" />
                </a-form-item>
                <a-form-item>
                    <a-input v-model:value="searchForm.firmwareVersion" placeholder="请输入固件版本号" allow-clear />
                </a-form-item>
                <a-form-item>
                    <a-select v-model:value="searchForm.status" placeholder="请选择升级状态" allow-clear style="width: 140px"
                        :options="statusOptions" />
                </a-form-item>
                <a-form-item>
                    <a-button type="primary" @click="handleSearch">
                        <template #icon><SearchOutlined /></template>
                        搜索
                    </a-button>
                    <a-button class="ml-12" @click="handleReset">
                        <template #icon><ReloadOutlined /></template>
                        重置
                    </a-button>
                </a-form-item>
            </a-form>
        </a-card>
        <a-card>
            <a-button v-hasPermi="'device:firmware:ota:add'" type="primary" class="mb-12" @click="handleAdd">
                <template #icon><PlusOutlined /></template>
                创建发布任务
            </a-button>
            <a-table :data-source="tableData" :columns="columns" style="width: 100%" bordered :loading="loading"
                row-key="id" :pagination="tablePagination" @change="handlePageChange"
                :scroll="{ x: 1300 }">
                <template #bodyCell="{ column, record, index }">
                    <template v-if="column.key === 'index'">
                        {{ (page - 1) * pageSize + index + 1 }}
                    </template>
                    <template v-else-if="column.key === 'product'">
                        <div class="product-info">
                            <div class="product-name">{{ record.productName || "-" }}</div>
                            <div class="product-id"> {{ record.productId || "-" }}</div>
                        </div>
                    </template>
                    <template v-else-if="column.key === 'firmware'">
                        <div class="font-500">{{ record.firmwareName || '-' }}</div>
                        <div class="text-12 color-#909399">{{ record.firmwareVersion || '-' }}</div>
                    </template>
                    <template v-else-if="column.key === 'coverDeviceCount'">
                        <a-button type="link" size="small" @click="toUpdateDeviceNum(record)">
                            {{ record.coverDeviceCount }}
                        </a-button>
                    </template>
                    <template v-else-if="column.key === 'status'">
                        <a-tag :color="getFirmwareUpgradeStatus(record).color">{{
                            getFirmwareUpgradeStatus(record).label }}</a-tag>
                    </template>
                    <template v-else-if="column.key === 'createdAt'">
                        {{ formatCreatedAt(record.createdAt) }}
                    </template>
                    <template v-else-if="column.key === 'action'">
                        <a-space wrap>
                            <a-button type="link" size="small" @click="toUpdateDeviceNum(record)">
                                <template #icon><EyeOutlined /></template>升级详情
                            </a-button>

                            <a-button v-hasPermi="'device:firmware:ota:publish'" type="link" size="small" v-if="[1, 3].includes(record.status)"
                                @click="handleContinue(record, 2, '发布成功')">
                                <template #icon><RocketOutlined /></template>发布升级
                            </a-button>
                            <a-button v-hasPermi="'device:firmware:ota:publish'" type="link" size="small" v-if="record.status === 2"
                                @click="handleContinue(record, 3, '暂停成功')">
                                <template #icon><PauseCircleOutlined /></template>暂停发布
                            </a-button>
                            <a-button v-hasPermi="'device:firmware:ota:publish'" type="link" size="small" v-if="[2, 3].includes(record.status)"
                                @click="handleContinue(record, 4, '终止成功')">
                                <template #icon><StopOutlined /></template>终止发布
                            </a-button>

                            <a-popconfirm v-if="[1].includes(record.status)" title="确认删除此升级任务?"
                                @confirm="handleDelete(record)">
                                <a-button v-hasPermi="'device:firmware:ota:delete'" type="link" size="small" danger>
                                    <template #icon><DeleteOutlined /></template>删除
                                </a-button>
                            </a-popconfirm>
                        </a-space>
                    </template>
                </template>
            </a-table>
        </a-card>
        <AddDrawer v-model="addDrawerVisible" :row="currentRow" @success="getList" />
    </hmContainer>
</template>

<script setup>
import AddDrawer from './add.vue'
import ProductSelect from '@/components/searchSelect/productSelect.vue'
import { ref, computed } from 'vue'
import { App } from 'antdv-next'
import { SearchOutlined, ReloadOutlined, PlusOutlined, EyeOutlined, RocketOutlined, PauseCircleOutlined, StopOutlined, DeleteOutlined, NumberOutlined } from '@antdv-next/icons'
import dayjs from 'dayjs'
import { useRouter } from 'vue-router'
import { firmwareUpgradeReleaseAPI, getFirmwareUpgradeListAPI } from '@/api/device/firmwareOta'
import { firmwareUpgradeStatus } from './enmu'
import { deleteFirmwareUpgradeAPI } from '@/api/device/firmwareOta'

const { message } = App.useApp()
const loading = ref(true)
const page = ref(1)
const pageSize = ref(10)
const total = ref(0)
const router = useRouter()
const addDrawerVisible = ref(false)
const currentRow = ref(null)

// 分页配置（纯配置，翻页事件绑定在 a-table 的 @change 上）
const tablePagination = computed(() => ({
    current: page.value,
    pageSize: pageSize.value,
    total: total.value,
    showSizeChanger: true,
    showTotal: (t) => `共${t}条记录`,
}))

// 搜索表单
const searchForm = ref({
    productId: undefined,
    firmwareVersion: undefined,
    status: undefined,
})

// 升级状态下拉选项
const statusOptions = computed(() =>
    Object.entries(firmwareUpgradeStatus).map(([value, item]) => ({ label: item.label, value: Number(value) }))
)

// 表格列定义
const columns = [
    { key: 'index', title: '序号', width: 60, align: 'center' },
    { key: 'product', title: '产品信息', width: 160 },
    { key: 'firmware', title: '升级固件', width: 140 },
    { key: 'coverDeviceCount', title: '预估覆盖设备', width: 120 },
    { key: 'pushDeviceCount', title: '已推送设备', width: 120, dataIndex: 'pushDeviceCount' },
    { key: 'upgradeSuccessCount', title: '已升级设备', width: 120, dataIndex: 'upgradeSuccessCount' },
    { key: 'status', title: '任务状态', width: 120 },
    { key: 'createdAt', title: '创建时间', width: 160 },
    { key: 'action', title: '操作', width: 280, fixed: 'right' },
]

function handleAdd() {
    currentRow.value = null
    addDrawerVisible.value = true
}
function handleEdit(row) {
    currentRow.value = row
    addDrawerVisible.value = true
}

const tableData = ref([])

// 搜索处理
const handleSearch = () => {
    page.value = 1
    getList()
}

const handleReset = () => {
    searchForm.value.productId = undefined
    searchForm.value.firmwareVersion = undefined
    searchForm.value.status = undefined
    page.value = 1
    getList()
}

// 分页变化回调（在 script 中定义，避免模板内联 .value 写入解包后的值）
function handlePageChange(pager) {
    page.value = pager.current
    pageSize.value = pager.pageSize
    getList()
}

// 获取列表数据
const getList = async () => {
    try {
        loading.value = true
        const res = await getFirmwareUpgradeListAPI({
            page: page.value,
            pageSize: pageSize.value,
            ...searchForm.value
        })
        if (res.code === 0) {
            tableData.value = res.data.list
            total.value = res.data.page.totalCount
        }
    } catch (error) {
        console.log('获取列表失败:', error)
    } finally {
        loading.value = false
    }
}

// 删除固件
const handleDelete = async (row) => {
    try {
        const res = await deleteFirmwareUpgradeAPI(row.id)
        if (res.code === 0) {
            message.success('删除成功')
            await getList()
        }
    } catch (error) {
        console.error('删除失败:', error)
        message.error('删除失败')
    }
}

function toUpdateDeviceNum(row) {
    router.push({
        path: "/device/firmware/ota/upgradeNum",
        query: {
            id: row.id
        }
    })
}

const continueLoading = ref(false)
async function handleContinue(row, status, msg) {
    try {
        continueLoading.value = true
        const res = await firmwareUpgradeReleaseAPI(row.id, status)
        if (res.code === 0) {
            message.success(msg)
            getList()
        }
    } catch (e) {
        console.log(e)
    } finally {
        continueLoading.value = false
    }
}

const getFirmwareUpgradeStatus = (row) => firmwareUpgradeStatus[row.status] || { color: "default", value: "未知" }

function formatCreatedAt(time) {
    if (!time) return '-'
    return dayjs.utc(time).local().format('YYYY-MM-DD HH:mm:ss')
}

getList()

</script>

<style lang="scss" scoped>
.product-info {
    display: flex;
    flex-direction: column;
    gap: 4px;

    .product-name {
        font-size: 14px;
        font-weight: 500;
        color: #303133;
    }

    .product-id {
        font-size: 12px;
        color: #909399;
    }
}
</style>
