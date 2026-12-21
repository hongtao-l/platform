<template>
    <hmContainer>
        <a-card hoverable>
            <!-- 工具栏：左侧筛选，右侧主操作 -->
            <div class="toolbar">
                <div class="toolbar__filters">
                    <a-input v-model:value="searchVersion" placeholder="请输入版本号" allow-clear style="width: 220px"
                        @press-enter="handleSearch" />
                    <a-button type="primary" @click="handleSearch">
                        <template #icon><SearchOutlined /></template>
                        查询
                    </a-button>
                    <a-button @click="handleReset">
                        <template #icon><ReloadOutlined /></template>
                        重置
                    </a-button>
                </div>
                <div class="toolbar__actions">
                    <a-button v-hasPermi="'production:prodTestTool:upload'" type="primary" @click="handleUpload">
                        <template #icon><CloudUploadOutlined /></template>
                        上传工具
                    </a-button>
                </div>
            </div>

            <!-- 表格 -->
            <a-table :data-source="tableData" :columns="columns" :loading="loading" :scroll="{ x: scrollX }"
                row-key="id" bordered :pagination="tablePagination" @change="handleTableChange">
                <template #emptyText>
                    <a-empty :description="queried ? '暂无符合条件的数据' : '暂无数据，请点击右上角上传产测工具'" />
                </template>
                <template #bodyCell="{ column, record }">
                    <template v-if="column.key === 'version'">
                        <div class="flex items-center gap-8">
                            <span>{{ record.version }}</span>
                            <a-tag v-if="record.isLatest === 1" color="green">当前生效</a-tag>
                        </div>
                    </template>

                    <template v-else-if="column.key === 'descr'">
                        <a-tooltip v-if="record.descr" :title="record.descr">
                            <span class="descr-text">{{ record.descr }}</span>
                        </a-tooltip>
                        <span v-else>-</span>
                    </template>

                    <template v-else-if="column.key === 'fileSize'">
                        {{ formatFileSize(record.fileSize) }}
                    </template>

                    <template v-else-if="column.key === 'createdAt'">
                        {{ formatDateTime(record.createdAt) }}
                    </template>

                    <template v-else-if="column.key === 'action'">
                        <a-button v-hasPermi="'production:prodTestTool:delete'" type="link" size="small" danger :disabled="record.isLatest === 1"
                            @click="handleDelete(record)">
                            <template #icon><DeleteOutlined /></template>删除
                        </a-button>
                    </template>
                </template>
            </a-table>
        </a-card>

        <!-- 上传抽屉 -->
        <UploadToolDrawer v-model:show="uploadVisible" @success="getList" />
    </hmContainer>
</template>

<script setup>
import { ref, computed } from 'vue'
import { App } from 'antdv-next'
import { SearchOutlined, ReloadOutlined, DeleteOutlined, CloudUploadOutlined } from '@antdv-next/icons'
import UploadToolDrawer from './components/UploadToolDrawer.vue'
import { listProduceTool, deleteProduceTool } from '@/api/production/prodTestTool.js'
import { formatDateTime } from '@/utils/index.js'
import { formatFileSize } from '@/utils/richText.js'
import { buildToolListQuery } from './helper.js'

const { message, modal } = App.useApp()

const tableData = ref([])
const loading = ref(false)
const total = ref(0)
const page = ref(1)
const pageSize = ref(10)
const searchVersion = ref('')
const searchParams = ref({})
const uploadVisible = ref(false)
const queried = ref(false)

const columns = [
    { key: 'version', title: '版本号', dataIndex: 'version', width: 200 },
    { key: 'descr', title: '版本说明', dataIndex: 'descr', width: 320 },
    { key: 'fileName', title: '文件名', dataIndex: 'fileName', width: 220 },
    { key: 'fileSize', title: '文件大小', dataIndex: 'fileSize', width: 120, align: 'center' },
    { key: 'createdBy', title: '上传人', dataIndex: 'createdBy', width: 140, align: 'center' },
    { key: 'createdAt', title: '上传时间', dataIndex: 'createdAt', width: 180, align: 'center' },
    { key: 'action', title: '操作', width: 100, align: 'center', fixed: 'right' },
]

const scrollX = computed(() => columns.reduce((sum, col) => sum + (col.width || 0), 0))

const tablePagination = computed(() => ({
    current: page.value,
    pageSize: pageSize.value,
    total: total.value,
    showSizeChanger: true,
    pageSizeOptions: ['10', '20', '50'],
    showTotal: (t) => `共${t}条记录`,
}))

async function getList() {
    loading.value = true
    try {
        const res = await listProduceTool(buildToolListQuery({
            version: searchParams.value.version,
            page: page.value,
            pageSize: pageSize.value,
        }))
        if (res?.code === 0) {
            tableData.value = res.data.list || []
            total.value = res.data.page?.totalCount || 0
        }
    } catch (e) {
        console.error('查询产测工具版本失败:', e)
    } finally {
        loading.value = false
    }
}

function handleSearch() {
    page.value = 1
    queried.value = true
    searchParams.value = { version: searchVersion.value }
    getList()
}

function handleReset() {
    searchVersion.value = ''
    page.value = 1
    queried.value = false
    searchParams.value = {}
    getList()
}

function handleUpload() {
    uploadVisible.value = true
}

function handleDelete(record) {
    modal.confirm({
        title: '删除版本',
        content: `确认删除产测工具版本「${record.version}」？`,
        okText: '确定',
        cancelText: '取消',
        okButtonProps: { danger: true },
        onOk: async () => {
            const res = await deleteProduceTool(record.id)
            if (res?.code === 0) {
                message.success('删除成功')
                getList()
            }
        },
    })
}

function handleTableChange(pager) {
    if (pager && (pager.current !== page.value || pager.pageSize !== pageSize.value)) {
        page.value = pager.current
        pageSize.value = pager.pageSize
        getList()
    }
}

getList()
</script>

<style scoped lang="scss">
.toolbar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    flex-wrap: wrap;
    margin-bottom: 16px;

    &__filters {
        display: flex;
        align-items: center;
        gap: 12px;
        flex-wrap: wrap;
    }

    &__actions {
        display: flex;
        align-items: center;
        gap: 12px;
    }
}

.descr-text {
    display: -webkit-box;
    -webkit-line-clamp: 1;
    -webkit-box-orient: vertical;
    overflow: hidden;
}
</style>
