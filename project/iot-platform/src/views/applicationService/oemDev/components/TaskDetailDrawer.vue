<template>
    <a-drawer v-model:open="open" width="900" :title="null" destroy-on-close @close="onClose">
        <template #title>
            <div class="drawer-title">
                <span class="no">{{ task.taskNo || '-' }}</span>
                <a-badge :status="badgeStatus(task.status)" :text="statusText(task.status)" />
                <a-tag>{{ stageText(task.stage) }}</a-tag>
                <span class="company">{{ task.projectName || task.projectId }} / {{ task.companyName || task.companyId }}</span>
            </div>
        </template>

        <a-spin :spinning="loading">
            <a-result v-if="loadError" status="error" title="加载失败" :sub-title="loadError">
                <template #extra><a-button type="primary" @click="fetchDetail">重试</a-button></template>
            </a-result>

            <template v-else>
                <div class="overview">
                    <a-progress :percent="task.progress || 0" :status="progressStatus" />
                    <div class="overview-meta">
                        <span>已耗时 {{ fmtDuration(elapsed) }}</span>
                        <span v-if="task.moduleTotal">模块 {{ task.moduleDone }}/{{ task.moduleTotal }}
                            <span v-if="task.moduleFailed" class="fail">（失败 {{ task.moduleFailed }}）</span>
                        </span>
                        <span v-if="buildProgress">构建 {{ buildProgress }}</span>
                    </div>
                    <a-alert v-if="task.failReason" type="error" show-icon class="mt-8"
                        :message="failText(task.failCode)" :description="task.failReason" />
                </div>

                <a-tabs v-model:activeKey="tab">
                    <a-tab-pane key="overview" tab="概览">
                        <StageSteps :stages="detail.stages" />
                        <a-divider />
                        <div class="kv-grid">
                            <div class="kv"><span>版本号</span><b>{{ detail.versionCode || '-' }}</b></div>
                            <div class="kv"><span>工作分支</span><b class="mono">{{ detail.workBranch || '-' }}</b></div>
                            <div class="kv"><span>commit</span><b class="mono">{{ detail.commitId ? detail.commitId.slice(0, 8) : '-' }}</b></div>
                            <div class="kv"><span>基座基线</span><b class="mono">{{ detail.baseBranch }}@{{ short(detail.baseCommit) }}</b></div>
                            <div class="kv"><span>本次起点</span><b class="mono">{{ short(detail.startCommit) }}</b></div>
                            <div class="kv"><span>推送状态</span>
                                <a-tag :color="detail.pushed ? 'success' : 'default'">{{ detail.pushed ? '已推送' : '未推送' }}</a-tag>
                            </div>
                            <div class="kv"><span>尝试次数</span><b>第 {{ detail.attempt || 1 }} 次</b></div>
                            <div class="kv"><span>重试来源</span><b>{{ detail.parentTaskNo || '-' }}</b></div>
                        </div>
                        <div class="deliver" v-if="detail.deliver">
                            <div class="deliver-title">交付说明</div>
                            <pre class="deliver-json">{{ pretty(detail.deliver) }}</pre>
                        </div>
                        <a-empty v-else description="该任务尚未生成交付说明" />
                    </a-tab-pane>

                    <a-tab-pane key="modules" tab="模块">
                        <ModuleTable :modules="detail.modules" />
                    </a-tab-pane>

                    <a-tab-pane key="artifacts" tab="产物">
                        <ArtifactList :builds="detail.builds" />
                    </a-tab-pane>
                </a-tabs>
            </template>
        </a-spin>

        <template #footer>
            <div class="drawer-footer">
                <a-button @click="onClose">关闭</a-button>
                <a-button v-if="canCancel(task.status)" danger :loading="acting" @click="onCancel">取消任务</a-button>
                <a-button v-if="canRetry(task.status)" type="primary" :loading="acting" @click="openRetry">重试</a-button>
                <a-button v-if="canHandover(task.status)" :loading="acting" @click="onHandover">转人工</a-button>
            </div>
        </template>

        <a-modal v-model:open="retryVisible" title="重试任务" :confirm-loading="acting" @ok="onRetry" ok-text="确认重试">
            <a-form layout="vertical">
                <a-form-item label="重试模式">
                    <a-radio-group v-model:value="retryMode">
                        <a-radio :value="2" :disabled="!canRetryFailedOnly">仅失败模块</a-radio>
                        <a-radio :value="1">全量重跑</a-radio>
                    </a-radio-group>
                </a-form-item>
                <a-alert type="info" show-icon
                    message="将生成新任务与新分支，原任务的分支与 commit 保留，可对比两次改动" />
            </a-form>
        </a-modal>
    </a-drawer>
</template>

<script setup>
import { ref, computed, watch, onBeforeUnmount } from 'vue'
import { App } from 'antdv-next'
import { getDevTaskDetail, retryDevTask, cancelDevTask, handoverDevTask } from '@/api/oemDev.js'
import StageSteps from './StageSteps.vue'
import ModuleTable from './ModuleTable.vue'
import ArtifactList from './ArtifactList.vue'
import {
    TASK_STATUS, RUNNING_STATUS, isRunning, canCancel, canRetry, canHandover,
    stageText, failText, fmtDuration, errText
} from '../constants.js'

const props = defineProps({
    open: { type: Boolean, default: false },
    taskId: { type: Number, default: 0 },
    initialAction: { type: String, default: '' }
})
const emit = defineEmits(['update:open', 'finished'])

const { message, modal } = App.useApp()

const open = computed({
    get: () => props.open,
    set: (v) => emit('update:open', v)
})

const loading = ref(false)
const loadError = ref('')
const tab = ref('overview')
const task = ref({})
const detail = ref({ stages: [], modules: [], builds: [] })
const retryVisible = ref(false)
const retryMode = ref(2)
const acting = ref(false)
const elapsed = ref(0)
let timer = null
let elapsedTimer = null

const statusText = (s) => TASK_STATUS[s]?.text || s || '-'
const badgeStatus = (s) => (s === 'succeeded' ? 'success' : s === 'failed' ? 'error' : s === 'timeout' ? 'warning' : RUNNING_STATUS.includes(s) ? 'processing' : 'default')
const progressStatus = computed(() => (task.value.status === 'failed' ? 'exception' : task.value.status === 'succeeded' ? 'success' : 'active'))
const short = (sha) => (sha ? sha.slice(0, 7) : '-')
const buildProgress = computed(() => {
    const bs = detail.value.builds || []
    if (!bs.length) return ''
    const done = bs.filter((b) => ['success', 'failed', 'timeout'].includes(b.status)).length
    return `${done}/${bs.length}`
})
const canRetryFailedOnly = computed(() => (task.value.moduleFailed || 0) > 0 && task.value.pushed)

function pretty(v) {
    if (!v) return ''
    try {
        return JSON.stringify(JSON.parse(v), null, 2)
    } catch (e) {
        return v
    }
}

async function fetchDetail() {
    if (!props.taskId) return
    loading.value = true
    loadError.value = ''
    try {
        const res = await getDevTaskDetail({ taskId: props.taskId })
        if (res.code !== 0 && res.code !== 200) {
            loadError.value = errText(res.code, res.msg)
            return
        }
        const d = res.data || {}
        task.value = d.task || {}
        detail.value = d
        recalcElapsed()
        syncPolling()
    } catch (e) {
        loadError.value = '网络异常，请重试'
    } finally {
        loading.value = false
    }
}

function recalcElapsed() {
    const t = task.value
    if (!t.createdAt) {
        elapsed.value = 0
        return
    }
    const end = t.finishedAt || Math.floor(Date.now() / 1000)
    elapsed.value = Math.max(0, end - t.createdAt)
}

function syncPolling() {
    const running = isRunning(task.value.status)
    if (running) {
        if (!timer) timer = setInterval(() => {
            if (!document.hidden) fetchDetail()
        }, 3000)
        if (!elapsedTimer) elapsedTimer = setInterval(recalcElapsed, 1000)
    } else {
        stopPolling()
        emit('finished')
    }
}

function stopPolling() {
    if (timer) {
        clearInterval(timer)
        timer = null
    }
    if (elapsedTimer) {
        clearInterval(elapsedTimer)
        elapsedTimer = null
    }
}

function onClose() {
    stopPolling()
    open.value = false
}

// 打开时初始化（禁止用 @after-open-change 做初始化）
watch(() => props.open, (val) => {
    if (!val) {
        stopPolling()
        return
    }
    tab.value = 'overview'
    task.value = {}
    detail.value = { stages: [], modules: [], builds: [] }
    loadError.value = ''
    fetchDetail().then(() => {
        if (props.initialAction === 'retry' && canRetry(task.value.status)) openRetry()
    })
})

watch(() => props.taskId, (val) => {
    if (val && props.open) fetchDetail()
})

function openRetry() {
    retryMode.value = canRetryFailedOnly.value ? 2 : 1
    retryVisible.value = true
}

async function onRetry() {
    acting.value = true
    try {
        const res = await retryDevTask({ taskId: props.taskId, mode: retryMode.value })
        if (res.code !== 0 && res.code !== 200) {
            message.error(errText(res.code, res.msg))
            return
        }
        retryVisible.value = false
        message.success(`已创建重试任务 ${res.data?.taskNo || ''}`)
        emit('finished')
        if (res.data?.taskId) {
            emit('update:open', false)
        }
    } finally {
        acting.value = false
    }
}

function onCancel() {
    modal.confirm({
        title: '取消任务',
        content: '取消后执行器将尽力终止，已产生的分支保留。确认取消？',
        okText: '确认取消',
        okType: 'danger',
        onOk: async () => {
            acting.value = true
            try {
                const res = await cancelDevTask({ taskId: props.taskId })
                if (res.code !== 0 && res.code !== 200) {
                    message.error(errText(res.code, res.msg))
                    return
                }
                message.success('已取消')
                fetchDetail()
            } finally {
                acting.value = false
            }
        }
    })
}

function onHandover() {
    modal.confirm({
        title: '转人工',
        content: '转人工后该阶段将回到人工云端构建，AI 任务保持失败状态。确认？',
        okText: '确认转人工',
        onOk: async () => {
            acting.value = true
            try {
                const res = await handoverDevTask({ taskId: props.taskId })
                if (res.code !== 0 && res.code !== 200) {
                    message.error(errText(res.code, res.msg))
                    return
                }
                message.success('已转人工')
                emit('finished')
                fetchDetail()
            } finally {
                acting.value = false
            }
        }
    })
}

onBeforeUnmount(stopPolling)
</script>

<style scoped>
.drawer-title {
    display: flex;
    align-items: center;
    gap: 8px;
}
.drawer-title .no {
    font-family: Menlo, Consolas, monospace;
    font-weight: 600;
}
.drawer-title .company {
    color: #8c8c8c;
    font-size: 12px;
}
.overview {
    margin-bottom: 12px;
}
.overview-meta {
    display: flex;
    gap: 16px;
    color: #595959;
    font-size: 12px;
    margin-top: 4px;
}
.overview-meta .fail {
    color: #cf1322;
}
.mt-8 {
    margin-top: 8px;
}
.kv-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 8px 24px;
}
.kv {
    display: flex;
    gap: 8px;
    font-size: 13px;
}
.kv span {
    color: #8c8c8c;
    min-width: 72px;
}
.mono {
    font-family: Menlo, Consolas, monospace;
    word-break: break-all;
}
.deliver {
    margin-top: 12px;
}
.deliver-title {
    font-weight: 500;
    margin-bottom: 6px;
}
.deliver-json {
    background: #fafafa;
    border-radius: 4px;
    padding: 8px;
    font-size: 12px;
    max-height: 220px;
    overflow: auto;
}
.drawer-footer {
    display: flex;
    justify-content: flex-end;
    gap: 8px;
}
</style>
