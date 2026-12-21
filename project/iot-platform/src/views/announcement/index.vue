<script setup>
import { ref, computed } from 'vue'
import { renderMarkdown } from '@/utils/markdown.js'
import { getAnnouncementList, markAnnouncementRead, markAllAnnouncementRead } from '@/api/announcement.js'
import { CheckOutlined } from '@antdv-next/icons'
import hmContainer from '@/layouts/hmContainer.vue'
import { ANNOUNCEMENT_TAB, ANNOUNCEMENT_TABS, buildAnnouncementQuery } from './helper.js'

const loading = ref(false)
const list = ref([])
const page = ref(1)
const pageSize = ref(5)
const total = ref(0)
const activeTab = ref(ANNOUNCEMENT_TAB.ALL)
const tabItems = ANNOUNCEMENT_TABS
const isUnreadTab = computed(() => activeTab.value === ANNOUNCEMENT_TAB.UNREAD)

function formatDateTime(timestamp) {
    if (!timestamp) return '-'
    const d = new Date(timestamp * 1000)
    const now = new Date()
    const diff = now - d
    const days = Math.floor(diff / 86400000)

    const pad = n => String(n).padStart(2, '0')
    const dateStr = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
    const timeStr = `${pad(d.getHours())}:${pad(d.getMinutes())}`

    if (days < 1) return `今天 ${timeStr}`
    if (days < 2) return `昨天 ${timeStr}`
    if (days < 7) return `${days} 天前`
    return dateStr
}

// 计算是否有未读
const hasUnread = computed(() => list.value.some(item => !item.isRead))

async function loadList() {
    loading.value = true
    try {
        const res = await getAnnouncementList(buildAnnouncementQuery({
            tab: activeTab.value,
            page: page.value,
            pageSize: pageSize.value,
        }))
        if (res.code === 0) {
            list.value = res.data.list || []
            total.value = res.data.page?.totalCount || 0
        }
    } finally {
        loading.value = false
    }
}

// 切换标签（全部/未读）→ 回到第 1 页重拉
function handleTabChange() {
    page.value = 1
    loadList()
}

// 分页切换（含每页条数变更）
function handlePageChange(p, s) {
    page.value = p
    pageSize.value = s
    loadList()
}

// 未读标签下，已读项应移出列表 → 重拉；当前页空了且非首页则回退一页
async function reloadAfterRead() {
    if (!isUnreadTab.value) return
    await loadList()
    if (list.value.length === 0 && page.value > 1) {
        page.value -= 1
        await loadList()
    }
}

// 标记单条已读
async function handleMarkRead(item) {
    try {
        await markAnnouncementRead({ releaseNoteId: item.id })
        const target = list.value.find(i => i.id === item.id)
        if (target) target.isRead = true
        window.dispatchEvent(new CustomEvent('announcement-read-change'))
        await reloadAfterRead()
    } catch {
        // 静默失败
    }
}

// 全部已读
const markingAll = ref(false)
async function handleMarkAllRead() {
    markingAll.value = true
    try {
        await markAllAnnouncementRead({})
        list.value.forEach(item => { item.isRead = true })
        window.dispatchEvent(new CustomEvent('announcement-read-change'))
        if (isUnreadTab.value) {
            page.value = 1
            await loadList()
        }
    } catch {
        // 静默失败
    } finally {
        markingAll.value = false
    }
}

loadList()
</script>

<template>
    <hm-container>
        <div class="announcement-page">
            <div class="page-toolbar">
                <a-tabs v-model:active-key="activeTab" :items="tabItems"
                    class="announcement-tabs" @change="handleTabChange" />
                <a-button v-if="hasUnread" type="link"
                    :loading="markingAll" @click="handleMarkAllRead">
                    <template #icon><CheckOutlined /></template>全部已读
                </a-button>
            </div>

            <a-skeleton v-if="loading && list.length === 0" :paragraph="{ rows: 4 }" active />

            <a-empty v-else-if="!loading && list.length === 0" description="暂无更新日志" />

            <div v-else class="timeline">
                <div v-for="(item, idx) in list" :key="item.id" class="timeline-item">
                    <div class="timeline-dot" :class="{
                        'is-latest': idx === 0 && !item.isRead,
                        'is-read': item.isRead
                    }" />
                    <div class="timeline-time">{{ formatDateTime(item.publishTime) }}</div>
                    <div class="timeline-card"
                        :class="{ 'is-unread': !item.isRead, 'is-read': item.isRead }">
                        <div class="card-header">
                            <h1 class="card-title"
                                :class="{ 'title-unread': !item.isRead }">
                                {{ item.title }}
                            </h1>
                            <a-button v-if="!item.isRead" type="primary" link size="small"
                                @click="handleMarkRead(item)">
                                <template #icon><CheckOutlined /></template>标记已读
                            </a-button>
                        </div>
                        <div class="markdown-body" v-html="renderMarkdown(item.content)" />
                    </div>
                </div>

                <div class="timeline-pager">
                    <a-pagination
                        :current="page"
                        :page-size="pageSize"
                        :total="total"
                        show-size-changer
                        :page-size-options="['5', '10', '20', '50']"
                        :show-total="(t) => `共 ${t} 条`"
                        @change="handlePageChange"
                    />
                </div>
            </div>
        </div>
    </hm-container>
</template>

<style scoped>
.announcement-page {
    width: 60%;
    min-width: 480px;
    margin: 0 auto;
    padding: 32px 20px;
}

.page-toolbar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    margin-bottom: 20px;
}

.announcement-tabs {
    flex: 1;
    min-width: 0;
}

.announcement-tabs :deep(.ant-tabs-nav) {
    margin-bottom: 0;
}

.page-title {
    font-size: 20px;
    font-weight: 600;
    color: #303133;
    margin: 0;
}

/* 时间轴 */
.timeline {
    position: relative;
    padding-left: 32px;
}

.timeline::before {
    content: '';
    position: absolute;
    left: 7px;
    top: 6px;
    bottom: 0;
    width: 1px;
    background: #e4e7ed;
}

.timeline-item {
    position: relative;
    margin-bottom: 32px;
}

.timeline-dot {
    position: absolute;
    left: -28px;
    top: 5px;
    width: 10px;
    height: 10px;
    border-radius: 50%;
    background: #dcdfe6;
    border: 2px solid #fff;
}

.timeline-dot.is-latest {
    background: #409eff;
}

.timeline-dot.is-read {
    background: #d9d9d9;
}

.timeline-time {
    font-size: 13px;
    color: #909399;
    margin-bottom: 8px;
}

/* 卡片 */
.timeline-card {
    background: #fff;
    border: 1px solid #ebeef5;
    border-radius: 8px;
    padding: 20px 24px;
}

.timeline-card.is-unread {
    border-left: 3px solid #1677ff;
}

.timeline-card.is-read {
    border-left: 3px solid #d9d9d9;
}

.timeline-card:hover {
    border-color: #c6e2ff;
    box-shadow: 0 2px 12px rgba(0, 0, 0, 0.04);
}

.card-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 8px;
}

.card-title {
    font-weight: 600;
    color: #303133;
    margin: 0;
}

.title-unread {
    font-weight: 700;
}

/* 分页 */
.timeline-pager {
    display: flex;
    justify-content: center;
    padding: 8px 0 16px;
}
</style>

<style>
.markdown-body {
    line-height: 1.8;
    color: #4a4a5a;
    word-break: break-word;
}

.markdown-body h1 {
    font-size: 1.4em;
    margin: 1em 0 0.5em;
    font-weight: 600;
}

.markdown-body h2 {
    font-size: 1.2em;
    margin: 0.8em 0 0.4em;
    font-weight: 600;
}

.markdown-body h3 {
    font-size: 1.1em;
    margin: 0.7em 0 0.3em;
    font-weight: 600;
}

.markdown-body p {
    margin: 0.5em 0;
}

.markdown-body ul,
.markdown-body ol {
    padding-left: 1.5em;
    margin: 0.5em 0;
}

.markdown-body li {
    margin: 0.25em 0;
}

.markdown-body blockquote {
    border-left: 3px solid #dcdfe6;
    padding: 0.4em 1em;
    margin: 0.6em 0;
    color: #909399;
}

.markdown-body code {
    background: #f5f7fa;
    padding: 2px 6px;
    border-radius: 4px;
    font-size: 0.88em;
    font-family: 'Menlo', 'Monaco', monospace;
}

.markdown-body pre {
    background: #f5f7fa;
    padding: 14px 16px;
    border-radius: 6px;
    overflow-x: auto;
    margin: 0.6em 0;
    line-height: 1.5;
}

.markdown-body pre code {
    background: transparent;
    padding: 0;
}

.markdown-body table {
    border-collapse: collapse;
    width: 100%;
    margin: 0.6em 0;
}

.markdown-body th,
.markdown-body td {
    border: 1px solid #ebeef5;
    padding: 8px 12px;
    text-align: left;
}

.markdown-body th {
    background: #f5f7fa;
    font-weight: 600;
}

.markdown-body a {
    color: #409eff;
}

.markdown-body hr {
    border: none;
    border-top: 1px solid #ebeef5;
    margin: 1em 0;
}

.markdown-body img {
    max-width: 100%;
}

.markdown-body strong {
    font-weight: 600;
}
</style>
