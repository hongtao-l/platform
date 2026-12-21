<script setup>
import { computed } from 'vue'
import { renderMarkdown } from '@/utils/markdown.js'

const show = defineModel('show', { default: false })
const props = defineProps({
    title: { type: String, default: '' },
    content: { type: String, default: '' },
    publishTime: { type: Number, default: 0 },
    visibleTo: { type: Array, default: () => [] }
})

const htmlContent = computed(() => renderMarkdown(props.content))
function formatDateTime(timestamp) {
    if (!timestamp) return '-'
    const d = new Date(timestamp * 1000)
    const pad = n => String(n).padStart(2, '0')
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}
</script>

<template>
    <a-drawer v-model:open="show" :title="`预览 - ${title}`" placement="right" :size="600" :mask="{ closable: false }">
        <div class="audience-tags" v-if="props.visibleTo?.length">
            <a-tag v-if="props.visibleTo.includes(2)" color="blue" class="mr-4">平台用户</a-tag>
            <a-tag v-if="props.visibleTo.includes(1)" color="success">企业用户</a-tag>
        </div>
        <div v-if="publishTime" class="publish-info">
            <template v-if="Date.now() / 1000 < publishTime">
                <a-tag color="error">未到发布时间</a-tag>
                <br />
            </template>
            <span class="publish-time-text">发布时间：{{ formatDateTime(publishTime) }}</span>
        </div>
        <a-divider v-if="publishTime" />
        <div class="markdown-body" v-html="htmlContent" />
    </a-drawer>
</template>

<style>
.audience-tags { margin-bottom: 12px; }
.publish-info { margin-bottom: 4px; }
.publish-time-text { font-size: 13px; color: #909399; }
.markdown-body { line-height: 1.75; color: #303133; word-break: break-word; }
.markdown-body h1 { font-size: 1.6em; margin: 0.8em 0 0.4em; font-weight: 600; border-bottom: 1px solid #e4e7ed; padding-bottom: 0.3em; }
.markdown-body h2 { font-size: 1.4em; margin: 0.7em 0 0.3em; font-weight: 600; border-bottom: 1px solid #e4e7ed; padding-bottom: 0.3em; }
.markdown-body h3 { font-size: 1.2em; margin: 0.6em 0 0.2em; font-weight: 600; }
.markdown-body h4 { font-size: 1.1em; margin: 0.5em 0 0.15em; font-weight: 600; }
.markdown-body p { margin: 0.6em 0; }
.markdown-body ul,
.markdown-body ol { padding-left: 1.5em; margin: 0.5em 0; }
.markdown-body li { margin: 0.25em 0; }
.markdown-body blockquote {
    border-left: 4px solid #409eff;
    padding: 0.5em 1em;
    margin: 0.8em 0;
    background: #f0f7ff;
    color: #606266;
}
.markdown-body code {
    background: #f5f7fa;
    padding: 2px 6px;
    border-radius: 4px;
    font-size: 0.9em;
    font-family: 'Menlo', 'Monaco', 'Courier New', monospace;
    color: #e74c3c;
}
.markdown-body pre {
    background: #f5f7fa;
    padding: 16px;
    border-radius: 8px;
    overflow-x: auto;
    margin: 0.8em 0;
    line-height: 1.5;
}
.markdown-body pre code { background: transparent; padding: 0; color: #303133; }
.markdown-body table { border-collapse: collapse; width: 100%; margin: 0.8em 0; }
.markdown-body th,
.markdown-body td { border: 1px solid #dcdfe6; padding: 8px 12px; text-align: left; }
.markdown-body th { background: #f5f7fa; font-weight: 600; }
.markdown-body tr:hover td { background: #f5f7fa; }
.markdown-body a { color: #409eff; }
.markdown-body hr { border: none; border-top: 1px solid #e4e7ed; margin: 1.2em 0; }
.markdown-body img { max-width: 100%; height: auto; }
.markdown-body strong { font-weight: 600; }
</style>
