<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { App } from 'antdv-next'
import { PlusOutlined, SearchOutlined, ReloadOutlined, EditOutlined, DeleteOutlined, EyeOutlined } from '@antdv-next/icons'
import { getReleaseNotesList, deleteReleaseNote } from '@/api/system/releaseNotes.js'
import ReleaseNoteDrawer from './ReleaseNoteDrawer.vue'
import PreviewDrawer from './PreviewDrawer.vue'

const { message, modal } = App.useApp()

const loading = ref(false)
const tableData = ref([])
const searchForm = reactive({ title: '' })
const page = ref(1)
const pageSize = ref(10)
const total = ref(0)

const editId = ref(null)
const drawerShow = ref(false)

const previewTitle = ref('')
const previewContent = ref('')
const previewPublishTime = ref(0)
const previewVisibleTo = ref([])
const previewShow = ref(false)

function formatDateTime(timestamp) {
    if (!timestamp) return '-'
    const d = new Date(timestamp * 1000)
    const pad = n => String(n).padStart(2, '0')
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}

async function loadList() {
    loading.value = true
    try {
        const res = await getReleaseNotesList({
            title: searchForm.title,
            page: page.value,
            pageSize: pageSize.value
        })
        if (res.code === 0) {
            tableData.value = res.data.list || []
            total.value = res.data.page?.totalCount || 0
        }
    } finally {
        loading.value = false
    }
}

function handleSearch() {
    page.value = 1
    loadList()
}

function handleReset() {
    searchForm.title = ''
    handleSearch()
}

function handleCreate() {
    editId.value = null
    drawerShow.value = true
}

function handleEdit(row) {
    editId.value = row.id
    drawerShow.value = true
}

function handleDelete(row) {
    modal.confirm({
        title: '删除发版记录',
        content: '确认删除该发版记录？',
        okText: '确定',
        cancelText: '取消',
        okButtonProps: { danger: true },
        onOk: async () => {
            const res = await deleteReleaseNote(row.id)
            if (res.code === 0) {
                message.success('已删除')
                loadList()
            }
        },
    })
}

function handlePreview(row) {
    previewTitle.value = row.title
    previewContent.value = row.content
    previewPublishTime.value = row.publishTime
    previewVisibleTo.value = row.visibleTo || []
    previewShow.value = true
}

function handleDrawerSuccess() {
    loadList()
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
    loadList()
}

const columns = [
    { title: '#', key: 'index', width: 60, align: 'center' },
    { title: '标题', key: 'title', dataIndex: 'title', width: 220, ellipsis: true },
    { title: '可见受众', key: 'visibleTo', width: 150 },
    { title: '发布时间', key: 'publishTime', width: 180 },
    { title: '内容预览', key: 'preview', width: 100, align: 'center' },
    { title: '创建时间', key: 'createdAt', width: 180 },
    { title: '更新时间', key: 'updatedAt', width: 180 },
    { title: '操作', key: 'action', width: 140, align: 'center', fixed: 'right' },
]

onMounted(() => {
    loadList()
})
</script>

<template>
    <hmContainer hide-title>
        <a-card class="release-notes-card" variant="borderless">
            <!-- 头部 -->
            <div class="page-header">
                <div class="header-left">
                    <h2 class="page-title">📢 发版记录</h2>
                    <span class="page-desc">管理平台更新公告，编辑后企业侧实时生效</span>
                </div>
                <a-button v-hasPermi="'releaseNotes:list:add'" type="primary" @click="handleCreate"><template #icon><PlusOutlined /></template>新建发版记录</a-button>
            </div>

            <a-divider />

            <!-- 筛选区 -->
            <div class="search-bar">
                <a-input v-model:value="searchForm.title" placeholder="搜索标题..." allow-clear
                    style="width: 260px" @keyup.enter="handleSearch">
                    <template #prefix><SearchOutlined /></template>
                </a-input>
                <a-button type="primary" @click="handleSearch"><template #icon><SearchOutlined /></template>查询</a-button>
                <a-button @click="handleReset"><template #icon><ReloadOutlined /></template>重置</a-button>
            </div>

            <!-- 表格 -->
            <a-table bordered :data-source="tableData" :columns="columns" :loading="loading" row-key="id"
                :scroll="{ x: 1150 }" :pagination="tablePagination" @change="handleTableChange">
                <template #bodyCell="{ column, record, index }">
                    <template v-if="column.key === 'index'">
                        <span>{{ (page - 1) * pageSize + index + 1 }}</span>
                    </template>
                    <template v-else-if="column.key === 'title'">
                        <span class="title-text">{{ record.title }}</span>
                    </template>
                    <template v-else-if="column.key === 'visibleTo'">
                        <a-tag v-if="record.visibleTo?.includes(2)" color="blue" class="mr-4">平台用户</a-tag>
                        <a-tag v-if="record.visibleTo?.includes(1)" color="success" class="mr-4">企业用户</a-tag>
                    </template>
                    <template v-else-if="column.key === 'publishTime'">
                        <template v-if="Date.now() / 1000 < record.publishTime">
                            <a-tag color="error" class="mb-4">未到发布时间</a-tag>
                            <br />
                        </template>
                        <span class="time-text">{{ formatDateTime(record.publishTime) }}</span>
                    </template>
                    <template v-else-if="column.key === 'preview'">
                        <a-button type="link" size="small" class="p-0" @click="handlePreview(record)"><template #icon><EyeOutlined /></template>查看</a-button>
                    </template>
                    <template v-else-if="column.key === 'createdAt'">
                        <span class="time-text">{{ formatDateTime(record.createdAt) }}</span>
                    </template>
                    <template v-else-if="column.key === 'updatedAt'">
                        <span class="time-text">{{ formatDateTime(record.updatedAt) }}</span>
                    </template>
                    <template v-else-if="column.key === 'action'">
                        <a-space :size="4">
                            <a-button v-hasPermi="'releaseNotes:list:edit'" type="link" size="small" class="p-0" @click="handleEdit(record)"><template #icon><EditOutlined /></template>编辑</a-button>
                            <a-button v-hasPermi="'releaseNotes:list:delete'" type="link" size="small" class="p-0" danger @click="handleDelete(record)"><template #icon><DeleteOutlined /></template>删除</a-button>
                        </a-space>
                    </template>
                </template>
                <template #emptyText>
                    <a-empty :description="searchForm.title ? '未找到匹配的发版记录' : '暂无发版记录，点击上方按钮创建第一条'" />
                </template>
            </a-table>
        </a-card>

        <ReleaseNoteDrawer v-model:show="drawerShow" :edit-id="editId" @success="handleDrawerSuccess" />
        <PreviewDrawer v-model:show="previewShow" :title="previewTitle" :content="previewContent" :publish-time="previewPublishTime" :visible-to="previewVisibleTo" />
    </hmContainer>
</template>

<style scoped>
.release-notes-card {
    border-radius: 12px;
}

.page-header {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
}

.header-left {
    display: flex;
    flex-direction: column;
    gap: 4px;
}

.page-title {
    font-size: 20px;
    font-weight: 700;
    color: #1a1a2e;
    margin: 0;
}

.page-desc {
    font-size: 13px;
    color: #909399;
}

.search-bar {
    display: flex;
    align-items: center;
    gap: 10px;
    margin-bottom: 20px;
}

.title-text {
    font-weight: 500;
    color: #303133;
}

.time-text {
    font-size: 13px;
    color: #909399;
}
</style>
