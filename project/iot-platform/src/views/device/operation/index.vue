<template>
    <HmContainer>
        <a-card class="mb-12">
            <a-alert show-icon type="info" class="mb-12"
                title="你可对你的设备进行日常运维管理：设备解绑、限定卡商、设备禁用、设备置新、流量置空" />
            <SearchVue v-model="searchForm" @search="handleSearch" @export="exportExcel" />
        </a-card>
        <a-card>
            <a-button v-hasPermi="'device:operation:create'" type="primary" class="mb-12" @click="createTask"><template #icon><PlusOutlined /></template>创建任务</a-button>
            <CreateTaskDialog v-model:open="createVisible" @success="handleSearch" />
            <a-table :data-source="tableData" :columns="columns" style="width: 100%" bordered :loading="loading"
                :pagination="tablePagination" @change="handlePageChange"
                row-key="id" :scroll="{ x: 1200 }">
                <template #bodyCell="{ column, record, index }">
                    <template v-if="column.key === 'index'">
                        {{ (page - 1) * pageSize + index + 1 }}
                    </template>
                    <template v-else-if="column.key === 'type'">
                        <a-tag :color="typeColorMap[record.type]">{{ typeLabel[record.type] }}</a-tag>
                        <span v-if="record.type === 2" class="ml-8">{{ record.limitCardMerchant === 1 ? '限定卡商' : '取消限定' }}</span>
                        <span v-if="record.type === 3" class="ml-8">{{ record.deviceDisableType === 1 ? '设备禁用' : '解除禁用' }}</span>
                    </template>
                    <template v-else-if="column.key === 'status'">
                        <a-tag v-if="record.status === 1" color="default">待发布</a-tag>
                        <a-tag v-else-if="record.status === 2" color="warning">发布中</a-tag>
                        <a-tag v-else-if="record.status === 3" color="red">已暂停</a-tag>
                        <a-tag v-else-if="record.status === 4" color="success">已终止</a-tag>
                        <a-tag v-else>未知状态</a-tag>
                    </template>
                    <template v-else-if="column.key === 'deviceCount'">
                        <a-button type="link" size="small" @click="toInfo(record)">{{ record.deviceCount }}</a-button>
                    </template>
                    <template v-else-if="column.key === 'company'">
                        <div>{{ record.companyName }}</div>
                        <div style="color: #909399; font-size: 12px;">{{ record.companyId }}</div>
                    </template>
                    <template v-else-if="column.key === 'operator'">
                        <div>{{ record.openUserRoleName }}</div>
                        <div style="display: flex; align-items: center;">
                            <span>{{ record.openUserName }}</span>
                            <CopyOutlined style="margin-left: 4px; cursor: pointer;" @click.stop="copyUsername(record.openUserName)" />
                        </div>
                    </template>
                    <template v-else-if="column.key === 'createdAt'">
                        {{ record.createdAt ? dayjs.unix(record.createdAt).format('YYYY-MM-DD HH:mm:ss') : '-' }}
                    </template>
                    <template v-else-if="column.key === 'action'">
                        <a-space>
                            <a-button type="link" size="small" @click="toInfo(record)"><template #icon><ProfileOutlined /></template>任务详情</a-button>
                            <a-button v-hasPermi="'device:operation:publish'" type="link" size="small" v-if="[1, 3].includes(record.status)"
                                @click="reSend(record, 2, '发布成功')"><template #icon><SendOutlined /></template>发布升级</a-button>
                            <a-button v-hasPermi="'device:operation:publish'" type="link" size="small" v-if="record.status === 2"
                                @click="reSend(record, 3, '暂停成功')"><template #icon><PauseOutlined /></template>暂停发布</a-button>
                            <a-button v-hasPermi="'device:operation:publish'" type="link" size="small" v-if="[2, 3].includes(record.status)"
                                @click="reSend(record, 4, '终止成功')"><template #icon><StopOutlined /></template>终止发布</a-button>
                            <a-popconfirm v-if="[1].includes(record.status)" title="删除后不可恢复，请谨慎操作"
                                @confirm="deleteRow(record)">
                                <a-button v-hasPermi="'device:operation:delete'" type="link" size="small" danger><template #icon><DeleteOutlined /></template>删除</a-button>
                            </a-popconfirm>
                        </a-space>
                    </template>
                </template>
            </a-table>
        </a-card>
    </HmContainer>
</template>

<script setup>
import HmContainer from '@/layouts/hmContainer.vue'
import SearchVue from "./search.vue"
import CreateTaskDialog from "./create/index.vue"
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { exportOperationTaskList, getOperationTaskList, operationTaskDelete, operationTaskReissued } from '@/api/device/operation.js'
import dayjs from 'dayjs'
import { App } from 'antdv-next'
import { CopyOutlined, PlusOutlined, ProfileOutlined, SendOutlined, PauseOutlined, StopOutlined, DeleteOutlined, NumberOutlined } from '@antdv-next/icons'
import { deploy } from '@/utils'
import { useAppStore } from '@/stores/app.js'

const { message } = App.useApp()
const appStore = useAppStore()

const copyUsername = (username) => {
    navigator.clipboard.writeText(username).then(() => {
        message.success('已复制')
    })
}
const router = useRouter()
const createVisible = ref(false)
const createTask = () => {
    createVisible.value = true
}
const tableData = ref([])
const searchForm = ref({
    idType: '1',
    idValue: '',
    createTime: [],
})
const page = ref(1)
const pageSize = ref(10)
const total = ref(0)
const loading = ref(false)
const searchParams = ref({})

// 分页配置（纯配置，翻页事件绑定在 a-table 的 @change 上）
const tablePagination = computed(() => ({
    current: page.value,
    pageSize: pageSize.value,
    total: total.value,
    showSizeChanger: true,
    showTotal: (t) => `共${t}条记录`,
}))

const handleSearch = (params = {}) => {
    searchParams.value = params
    page.value = 1
    getList()
}

const getList = async () => {
    loading.value = true
    await deploy(500);
    const res = await getOperationTaskList({
        page: page.value,
        pageSize: pageSize.value,
        ...searchParams.value,
    }); 
    if (res.code === 0) {
        tableData.value = res.data.list
        total.value = res.data.page.totalCount
    }
    loading.value = false
}
getList();

// 分页变化回调（script 中定义，避免模板内联 .value 写入解包后的值）
function handlePageChange(pager) {
    page.value = pager.current
    pageSize.value = pager.pageSize
    getList()
}
const reSend = async (row, status, msg) => {
    const res = await operationTaskReissued({
        id: row.id,
        status
    })
    if (res.code === 0) {
        message.success(msg)
        getList()
    }
}

const deleteRow = async (row) => {
    const res = await operationTaskDelete({
        id: row.id,
    })
    if (res.code === 0) {
        message.success("删除成功")
        getList()
    }
}

const toInfo = (row) => {
    router.push({
        path: '/device/operation/info',
        query: {
            id: row.id
        }
    })
}

const typeLabel = { 1: '设备解绑', 2: '限定卡商', 3: '设备禁用', 4: '设备置新', 5: '流量置空' }
const typeColorMap = { 1: 'blue', 2: 'warning', 3: 'red', 4: 'success', 5: 'purple' }
const columns = computed(() => {
    const base = [
        { key: 'index', title: '#', width: 55, align: 'center' },
        { key: 'type', title: '任务类型' },
        { key: 'status', title: '任务进度' },
        { key: 'deviceCount', title: '设备总数' },
        { key: 'successCount', title: '成功设备', dataIndex: 'successCount' },
        { key: 'createdAt', title: '发起时间' },
        { key: 'action', title: '操作', width: 220, fixed: 'right' },
    ]
    if (appStore.isPlatform) {
        base.splice(5, 0,
            { key: 'company', title: '所属企业' },
            { key: 'operator', title: '操作账号' },
        )
    }
    return base
})
const exportExcel = async () => {
    const result = await exportOperationTaskList({
        ...searchParams.value,
    });
    if (result.code === 0) {
        window.open(result.data)
    }
}
</script>

<style scoped></style>
