<template>
    <div class="stage-steps">
        <div v-for="(s, idx) in items" :key="s.stageCode" class="stage-item">
            <div class="stage-head">
                <span class="stage-index" :class="s.status">{{ idx + 1 }}</span>
                <span class="stage-name">{{ label(s.stageCode) }}</span>
                <a-tag :color="meta(s.status).color">{{ meta(s.status).text }}</a-tag>
                <span class="stage-duration">{{ durationText(s) }}</span>
            </div>
            <div class="stage-body">
                <a-progress v-if="s.status === 'running'" :percent="100" size="small" status="active" :show-info="false" />
                <div v-if="s.errorMsg" class="stage-error">{{ s.errorMsg }}</div>
            </div>
            <div v-if="idx < items.length - 1" class="stage-line"></div>
        </div>
        <a-empty v-if="!items.length" description="暂无工序记录" />
    </div>
</template>

<script setup>
import { computed } from 'vue'
import { STAGE_LABEL, STAGE_STATUS, fmtDuration } from '../constants.js'

const props = defineProps({
    stages: { type: Array, default: () => [] }
})

const ORDER = ['prepare', 'reskin', 'verify', 'commit', 'build']

// 后端按 stageCode 返回，这里按固定顺序展示；缺失的工序补「等待中」
const items = computed(() => {
    const map = new Map((props.stages || []).map((s) => [s.stageCode, s]))
    return ORDER.map((code) => map.get(code) || { stageCode: code, status: 'pending' })
})

const label = (code) => STAGE_LABEL[code] || code
const meta = (status) => STAGE_STATUS[status] || STAGE_STATUS.pending

function durationText(s) {
    if (s.status === 'running') return '进行中'
    if (s.status === 'done') return `耗时 ${fmtDuration(s.durationSec)}`
    if (s.status === 'skipped') return '已跳过'
    return ''
}
</script>

<style scoped>
.stage-item {
    position: relative;
    padding: 8px 0;
}
.stage-head {
    display: flex;
    align-items: center;
    gap: 8px;
}
.stage-index {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 22px;
    height: 22px;
    border-radius: 50%;
    background: #f0f0f0;
    color: #666;
    font-size: 12px;
}
.stage-index.running {
    background: #e6f4ff;
    color: #1677ff;
}
.stage-index.done {
    background: #f6ffed;
    color: #389e0d;
}
.stage-index.failed {
    background: #fff2f0;
    color: #cf1322;
}
.stage-name {
    font-weight: 500;
}
.stage-duration {
    color: #8c8c8c;
    font-size: 12px;
}
.stage-body {
    margin-left: 30px;
}
.stage-error {
    color: #cf1322;
    font-size: 12px;
    margin-top: 4px;
    word-break: break-all;
}
.stage-line {
    position: absolute;
    left: 10px;
    top: 34px;
    bottom: -6px;
    width: 2px;
    background: #f0f0f0;
}
</style>
