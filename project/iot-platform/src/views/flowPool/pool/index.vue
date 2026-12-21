<script setup>
import { computed, onMounted, ref } from 'vue'
import { App } from 'antdv-next'
import { PlusOutlined, SearchOutlined, ReloadOutlined, CopyOutlined, EditOutlined, DeleteOutlined } from '@antdv-next/icons'
import { useAppStore } from '@/stores/app.js'
import companyAllSelect from '@/components/select/companyAllSelect.vue'
import { deletePool, getPoolList } from '@/api/flowPool/pool.js'
import { formatTime } from '../constants.js'
import PoolDrawer from './components/PoolDrawer.vue'

const { message, modal } = App.useApp()
const appStore = useAppStore()

const isPlatform = computed(() => appStore.isPlatform)

const loading = ref(false)
const list = ref([])
const page = ref(1)
const pageSize = ref(20)
const total = ref(0)

const query = ref({
    platformName: '',
    companyId: undefined,
})

const columns = computed(() => {
    const cols = [
        { title: '流量平台名称', dataIndex: 'platformName', key: 'platformName', width: 180 },
    ]
    if (isPlatform.value) {
        cols.push({ title: '所属企业', key: 'company', width: 200 })
    }
    cols.push(
        { title: 'AppKey', key: 'appKey', width: 220 },
        { title: 'SecretKey', key: 'secretKey', width: 260 },
        { title: 'DomainName', dataIndex: 'domainName', key: 'domainName', width: 240 },
        { title: '已导卡数', key: 'cardCount', width: 110, align: 'center' },
        { title: '创建时间', dataIndex: 'createdAt', key: 'createdAt', width: 180 },
        { title: '操作', key: 'action', width: 160, fixed: 'right', align: 'center' },
    )
    return cols
})

const scrollX = computed(() => columns.value.reduce((sum, col) => sum + (col.width || 0), 0))

const tablePagination = computed(() => ({
    current: page.value,
    pageSize: pageSize.value,
    total: total.value,
    showSizeChanger: true,
    pageSizeOptions: ['20', '50', '100'],
    showTotal: (t) => `共 ${t} 条`,
    onChange: (cur, size) => {
        page.value = cur
        pageSize.value = size
        getList()
    },
}))

const drawerOpen = ref(false)
const currentRecord = ref(null)

function buildParams() {
    const params = {
        platformName: query.value.platformName || undefined,
        page: page.value,
        pageSize: pageSize.value,
    }
    if (isPlatform.value) params.companyId = query.value.companyId || undefined
    return params
}

async function getList() {
    loading.value = true
    try {
        const res = await getPoolList(buildParams())
        if (res.code === 0) {
            list.value = res.data?.list || []
            total.value = res.data?.page?.totalCount || 0
        }
    } finally {
        loading.value = false
    }
}

function handleSearch() {
    page.value = 1
    getList()
}

function handleReset() {
    query.value = { platformName: '', companyId: undefined }
    handleSearch()
}

function handleAdd() {
    currentRecord.value = null
    drawerOpen.value = true
}

function handleEdit(record) {
    currentRecord.value = { ...record }
    drawerOpen.value = true
}

function handleDelete(record) {
    modal.confirm({
        title: '删除流量池',
        content: `确定删除流量池「${record.platformName}」吗？`,
        okText: '删除',
        okButtonProps: { danger: true },
        cancelText: '取消',
        onOk: async () => {
            const res = await deletePool(record.id)
            if (res.code === 0) {
                message.success('删除成功')
                if (list.value.length === 1 && page.value > 1) page.value -= 1
                await getList()
            } else {
                await getList()
            }
        },
    })
}

async function copyText(text) {
    if (!text) return
    try {
        await navigator.clipboard.writeText(text)
        message.success('已复制')
    } catch {
        const textarea = document.createElement('textarea')
        textarea.value = text
        document.body.appendChild(textarea)
        textarea.select()
        document.execCommand('copy')
        document.body.removeChild(textarea)
        message.success('已复制')
    }
}

onMounted(getList)
</script>

<template>
    <hmContainer>
        <a-card variant="borderless" class="mb-16">
            <a-form layout="inline">
                <a-form-item>
                    <a-input v-model:value="query.platformName" placeholder="请输入流量平台名称" allow-clear
                        style="width: 220px" @press-enter="handleSearch" />
                </a-form-item>
                <a-form-item v-if="isPlatform">
                    <company-all-select v-model="query.companyId" placeholder="可输入企业名称或企业ID查询"
                        style="width: 240px" />
                </a-form-item>
                <a-form-item>
                    <a-button type="primary" @click="handleSearch">
                        <template #icon>
                            <SearchOutlined />
                        </template>查询
                    </a-button>
                    <a-button class="ml-8" @click="handleReset">
                        <template #icon>
                            <ReloadOutlined />
                        </template>重置
                    </a-button>
                </a-form-item>
            </a-form>
        </a-card>

        <a-card variant="borderless">
            <div class="mb-16">
                <a-button v-hasPermi="'traffic:pool:add'" type="primary" @click="handleAdd">
                    <template #icon>
                        <PlusOutlined />
                    </template>新增流量池
                </a-button>
            </div>

            <a-table :data-source="list" :columns="columns" :loading="loading" bordered row-key="id"
                :scroll="{ x: scrollX }" :pagination="tablePagination">
                <template #bodyCell="{ column, record }">
                    <template v-if="column.key === 'company'">
                        <div>{{ record.companyName || '-' }}</div>
                        <div v-if="record.companyId" class="sub-text">{{ record.companyId }}</div>
                    </template>
                    <template v-else-if="column.key === 'appKey'">
                        <span class="mono">{{ record.appKey || '-' }}</span>
                    </template>
                    <template v-else-if="column.key === 'secretKey'">
                        <div class="secret-cell">
                            <span class="mono">{{ record.secretKey || '-' }}</span>
                            <a-button type="link" size="small" class="p-0" @click="copyText(record.secretKey)">
                                <template #icon>
                                    <CopyOutlined />
                                </template>
                            </a-button>
                        </div>
                    </template>
                    <template v-else-if="column.key === 'cardCount'">
                        {{ record.cardCount || 0 }}
                    </template>
                    <template v-else-if="column.key === 'createdAt'">
                        {{ formatTime(record.createdAt) }}
                    </template>
                    <template v-else-if="column.key === 'action'">
                        <a-button v-hasPermi="'traffic:pool:edit'" type="link" size="small" class="p-0" @click="handleEdit(record)">
                            <template #icon>
                                <EditOutlined />
                            </template>编辑
                        </a-button>
                        <a-button v-hasPermi="'traffic:pool:delete'" type="link" size="small" class="p-0 ml-8" danger @click="handleDelete(record)">
                            <template #icon>
                                <DeleteOutlined />
                            </template>删除
                        </a-button>
                    </template>
                </template>
                <template #emptyText>
                    <a-empty description="暂无流量池" />
                </template>
            </a-table>
        </a-card>

        <PoolDrawer v-model:open="drawerOpen" :record="currentRecord" @success="getList" />
    </hmContainer>
</template>

<style scoped>
.mono {
    font-family: Consolas, Monaco, monospace;
    word-break: break-all;
}

.secret-cell {
    display: flex;
    align-items: center;
    gap: 4px;
}

.sub-text {
    margin-top: 2px;
    font-size: 12px;
    color: #909399;
    line-height: 1.4;
}
</style>
