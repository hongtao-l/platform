<template>
    <hmContainer>
        <a-card>
            <div class="page-head">
                <div class="head-left">
                    <span class="page-title">AI 开发任务</span>
                    <a-tooltip title="任务由「项目管理 → 定制项目」发起；本页只做查看、重试、取消与转人工">
                        <InfoCircleOutlined class="head-icon" />
                    </a-tooltip>
                    <span v-if="stale" class="stale-tip">数据可能不是最新，<a @click="getList">点击刷新</a></span>
                </div>
                <div class="head-right">
                    <a-button :loading="loading" @click="getList">
                        <template #icon><ReloadOutlined /></template>
                        刷新
                    </a-button>
                    <a-button v-hasPermi="'applicationService:oemDev:create'" type="primary" @click="openTrigger">
                        <template #icon><PlusOutlined /></template>
                        发起 AI 开发
                    </a-button>
                </div>
            </div>

            <a-row :gutter="12" class="stat-row">
                <a-col :span="6">
                    <a-card size="small" class="stat-card">
                        <div class="stat-label">进行中</div>
                        <div class="stat-value">{{ stats.running }}</div>
                    </a-card>
                </a-col>
                <a-col :span="6">
                    <a-card size="small" class="stat-card">
                        <div class="stat-label">近 30 天成功率</div>
                        <div class="stat-value">{{ stats.successRate }}%</div>
                    </a-card>
                </a-col>
                <a-col :span="6">
                    <a-card size="small" class="stat-card">
                        <div class="stat-label">平均时长</div>
                        <div class="stat-value">{{ fmtDuration(stats.avgDurationSec) }}</div>
                    </a-card>
                </a-col>
                <a-col :span="6">
                    <a-card size="small" class="stat-card">
                        <div class="stat-label">近 30 天失败</div>
                        <div class="stat-value">{{ stats.failed }}</div>
                    </a-card>
                </a-col>
            </a-row>

            <a-form layout="inline" class="filter-form" :model="searchForm">
                <a-form-item>
                    <a-input v-model:value="searchForm.taskNo" placeholder="如 OD202610240001" allow-clear style="width: 200px" />
                </a-form-item>
                <a-form-item>
                    <a-input v-model:value="searchForm.keyword" placeholder="项目名模糊匹配" allow-clear style="width: 200px" />
                </a-form-item>
                <a-form-item>
                    <a-select v-model:value="searchForm.stage" placeholder="请选择阶段" allow-clear style="width: 120px"
                        :options="STAGE_OPTIONS.map(i => ({ value: i.value, label: i.label }))" />
                </a-form-item>
                <a-form-item>
                    <a-select v-model:value="searchForm.status" placeholder="请选择状态" allow-clear style="width: 140px"
                        :options="STATUS_OPTIONS" />
                </a-form-item>
                <a-form-item>
                    <a-space>
                        <a-button type="primary" @click="handleSearch">
                            <template #icon><SearchOutlined /></template>
                            查询
                        </a-button>
                        <a-button @click="handleReset">重置</a-button>
                    </a-space>
                </a-form-item>
            </a-form>

            <a-table :loading="loading" :data-source="list" :columns="columns" row-key="taskId"
                :pagination="tablePagination" :scroll="{ x: 1500 }" @change="handleTableChange" class="mt-12">
                <template #bodyCell="{ column, record }">
                    <template v-if="column.key === 'taskNo'">
                        <div class="task-no">
                            <a class="link" @click="openDetail(record)">{{ record.taskNo }}</a>
                            <CopyOutlined class="copy" @click="copyText(record.taskNo)" />
                        </div>
                    </template>
                    <template v-else-if="column.key === 'project'">
                        <div class="two-line">
                            <div class="line-1" :title="record.projectName">{{ record.projectName || record.projectId }}</div>
                            <div class="line-2">{{ record.companyName || record.companyId }}</div>
                        </div>
                    </template>
                    <template v-else-if="column.key === 'stage'">
                        <a-tag>{{ stageText(record.stage) }}</a-tag>
                    </template>
                    <template v-else-if="column.key === 'status'">
                        <a-badge :status="badgeStatus(record.status)" :text="statusText(record.status)" />
                    </template>
                    <template v-else-if="column.key === 'progress'">
                        <div class="progress-cell">
                            <a-progress :percent="record.progress || 0" size="small" :show-info="false"
                                :status="record.status === 'failed' ? 'exception' : 'normal'" />
                            <span class="progress-text">{{ record.progress || 0 }}%</span>
                        </div>
                    </template>
                    <template v-else-if="column.key === 'module'">
                        <span>{{ record.moduleDone || 0 }}/{{ record.moduleTotal || 0 }}</span>
                        <span v-if="record.moduleFailed > 0" class="fail-count">（失败{{ record.moduleFailed }}）</span>
                    </template>
                    <template v-else-if="column.key === 'failReason'">
                        <div v-if="record.failCode || record.failReason" class="fail-reason">
                            <a-tag color="error">{{ failText(record.failCode) }}</a-tag>
                            <a-tooltip :title="record.failReason">
                                <span class="reason-text">{{ record.failReason }}</span>
                            </a-tooltip>
                        </div>
                        <span v-else>-</span>
                    </template>
                    <template v-else-if="column.key === 'duration'">
                        {{ fmtDuration(record.durationSec) }}
                    </template>
                    <template v-else-if="column.key === 'triggeredBy'">
                        {{ record.triggeredBy || '-' }}
                    </template>
                    <template v-else-if="column.key === 'createdAt'">
                        {{ fmtTime(record.createdAt) }}
                    </template>
                    <template v-else-if="column.key === 'action'">
                        <a-space>
                            <a-button type="link" size="small" @click="openDetail(record)">详情</a-button>
                            <a-button v-hasPermi="'applicationService:oemDev:retry'" v-if="canRetry(record.status)" type="link" size="small" @click="openDetail(record, 'retry')">重试</a-button>
                            <a-button v-if="canCancel(record.status)" type="link" size="small" danger @click="onCancel(record)">取消</a-button>
                        </a-space>
                    </template>
                </template>
            </a-table>
        </a-card>

        <TaskDetailDrawer v-model:open="detailVisible" :task-id="currentTaskId" :initial-action="detailAction"
            @finished="onDetailFinished" />
        <TriggerModal v-model:open="triggerVisible" @success="onTriggered" />
    </hmContainer>
</template>

<script setup>
import { ref, reactive, computed, onMounted, onBeforeUnmount } from 'vue'
import { App } from 'antdv-next'
import { PlusOutlined, ReloadOutlined, SearchOutlined, InfoCircleOutlined, CopyOutlined } from '@antdv-next/icons'
import { listDevTask, cancelDevTask, getDevTaskStatistics } from '@/api/oemDev.js'
import {
    TASK_STATUS, STAGE_OPTIONS, STATUS_OPTIONS,
    canCancel, canRetry, stageText, failText, fmtTime, fmtDuration, errText,
    badgeStatus, hasRunning, countRunning, successRate, buildListQuery, isStale, POLL_INTERVAL_MS
} from './constants.js'
import TaskDetailDrawer from './components/TaskDetailDrawer.vue'
import TriggerModal from './components/TriggerModal.vue'

const { message, modal } = App.useApp()

const loading = ref(false)
const stale = ref(false)
const list = ref([])
const total = ref(0)
const page = ref(1)
const pageSize = ref(20)
const stats = reactive({ running: 0, successRate: 0, avgDurationSec: 0, failed: 0 })

const searchForm = reactive({ taskNo: '', keyword: '', stage: undefined, status: undefined })

const detailVisible = ref(false)
const detailAction = ref('')
const currentTaskId = ref(0)
const triggerVisible = ref(false)

let pollTimer = null
let failCount = 0

const tablePagination = computed(() => ({
    current: page.value,
    pageSize: pageSize.value,
    total: total.value,
    showSizeChanger: true,
    pageSizeOptions: ['20', '50', '100'],
    showTotal: (t) => `共${t}条记录`
}))

const columns = [
    { key: 'taskNo', title: '任务号', width: 190, fixed: 'left' },
    { key: 'project', title: '项目 / 企业', width: 220 },
    { key: 'stage', title: '阶段', width: 90, align: 'center' },
    { key: 'status', title: '状态', width: 110 },
    { key: 'progress', title: '进度', width: 150 },
    { key: 'module', title: '模块(完成/可开发)', width: 160 },
    { key: 'failReason', title: '失败原因', width: 260 },
    { key: 'duration', title: '耗时', width: 100 },
    { key: 'triggeredBy', title: '触发人', width: 100 },
    { key: 'createdAt', title: '创建时间', width: 150 },
    { key: 'action', title: '操作', width: 160, fixed: 'right' }
]

const statusText = (s) => TASK_STATUS[s]?.text || s || '-'

async function getList() {
    loading.value = true
    try {
        const res = await listDevTask(
            buildListQuery({
                page: page.value,
                pageSize: pageSize.value,
                taskNo: searchForm.taskNo,
                keyword: searchForm.keyword,
                stage: searchForm.stage,
                status: searchForm.status
            })
        )
        if (res.code !== 0 && res.code !== 200) {
            message.error(errText(res.code, res.msg))
            return
        }
        list.value = res.data?.list || []
        total.value = res.data?.total || 0
        failCount = 0
        stale.value = false
        syncPolling()
    } catch (e) {
        stale.value = isStale((failCount += 1))
    } finally {
        loading.value = false
    }
}

async function getStats() {
    try {
        const res = await getDevTaskStatistics({ days: 30 })
        if (res.code !== 0 && res.code !== 200) return
        const d = res.data || {}
        stats.running = runningCount()
        stats.successRate = successRate(d.total, d.success)
        stats.avgDurationSec = d.avgDurationSec || 0
        stats.failed = d.failed || 0
    } catch (e) {
        // 统计失败不影响列表
    }
}

const runningCount = () => countRunning(list.value)

// 列表内存在进行中任务时每 5s 刷新（页面隐藏则跳过，恢复可见立即拉一次）
function syncPolling() {
    if (hasRunning(list.value)) startPolling()
    else stopPolling()
}
const tick = () => {
    if (document.hidden) return
    getList()
    stats.running = runningCount()
}
function startPolling() {
    if (pollTimer) return
    pollTimer = setInterval(tick, POLL_INTERVAL_MS)
}
function stopPolling() {
    if (pollTimer) {
        clearInterval(pollTimer)
        pollTimer = null
    }
}
const onVisibility = () => {
    if (!document.hidden && hasRunning(list.value)) getList()
}

function handleSearch() {
    page.value = 1
    getList()
}
function handleReset() {
    searchForm.taskNo = ''
    searchForm.keyword = ''
    searchForm.stage = undefined
    searchForm.status = undefined
    page.value = 1
    getList()
}
function handleTableChange(pag) {
    page.value = pag.current
    pageSize.value = pag.pageSize
    getList()
}

function openDetail(record, action = '') {
    currentTaskId.value = record.taskId
    detailAction.value = action
    detailVisible.value = true
}
function openTrigger() {
    triggerVisible.value = true
}
function onTriggered(taskId) {
    triggerVisible.value = false
    getList().then(() => {
        currentTaskId.value = taskId
        detailAction.value = ''
        detailVisible.value = true
    })
}
function onDetailFinished() {
    getList()
}

function onCancel(record) {
    modal.confirm({
        title: '取消任务',
        content: `取消后执行器将尽力终止，已产生的分支保留。确认取消任务 ${record.taskNo}？`,
        okText: '确认取消',
        okType: 'danger',
        cancelText: '再想想',
        onOk: async () => {
            const res = await cancelDevTask({ taskId: record.taskId })
            if (res.code !== 0 && res.code !== 200) {
                message.error(errText(res.code, res.msg))
                return
            }
            message.success('已取消')
            getList()
        }
    })
}

async function copyText(text) {
    try {
        await navigator.clipboard.writeText(text)
        message.success('已复制')
    } catch (e) {
        message.error('复制失败')
    }
}

onMounted(() => {
    getList()
    getStats()
    document.addEventListener('visibilitychange', onVisibility)
})
onBeforeUnmount(() => {
    stopPolling()
    document.removeEventListener('visibilitychange', onVisibility)
})
</script>

<style scoped>
.page-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 12px;
}
.head-left {
    display: flex;
    align-items: center;
    gap: 8px;
}
.page-title {
    font-size: 16px;
    font-weight: 600;
}
.head-icon {
    color: #999;
}
.stale-tip {
    color: #faad14;
    font-size: 12px;
    margin-left: 8px;
}
.head-right {
    display: flex;
    gap: 8px;
}
.stat-row {
    margin-bottom: 12px;
}
.stat-card .stat-label {
    color: #8c8c8c;
    font-size: 12px;
}
.stat-card .stat-value {
    font-size: 22px;
    font-weight: 600;
    margin-top: 4px;
}
.filter-form {
    margin-top: 4px;
}
.mt-12 {
    margin-top: 12px;
}
.task-no {
    display: flex;
    align-items: center;
    gap: 6px;
    font-family: Menlo, Consolas, monospace;
}
.task-no .copy {
    color: #999;
    cursor: pointer;
}
.two-line .line-1 {
    font-weight: 500;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}
.two-line .line-2 {
    color: #8c8c8c;
    font-size: 12px;
}
.progress-cell {
    display: flex;
    align-items: center;
    gap: 6px;
}
.progress-text {
    font-size: 12px;
    color: #666;
}
.fail-count {
    color: #cf1322;
    font-size: 12px;
}
.fail-reason {
    display: flex;
    align-items: center;
    gap: 6px;
}
.reason-text {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    color: #666;
    font-size: 12px;
}
</style>
