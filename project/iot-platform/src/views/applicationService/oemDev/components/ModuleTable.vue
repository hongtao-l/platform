<template>
    <div>
        <div class="module-filter">
            <a-radio-group v-model:value="filter" size="small" button-style="solid">
                <a-radio-button value="all">全部 {{ modules.length }}</a-radio-button>
                <a-radio-button value="done">已完成 {{ count('done') }}</a-radio-button>
                <a-radio-button value="failed">失败 {{ count('failed') }}</a-radio-button>
                <a-radio-button value="skipped">已跳过 {{ count('skipped') }}</a-radio-button>
            </a-radio-group>
        </div>
        <a-table :data-source="filtered" :columns="columns" row-key="moduleName" size="small"
            :pagination="false" :scroll="{ x: 900 }">
            <template #bodyCell="{ column, record }">
                <template v-if="column.key === 'module'">
                    <div class="module-name">{{ record.moduleName }}</div>
                    <div class="module-dir">{{ record.codeDir || '-' }}</div>
                </template>
                <template v-else-if="column.key === 'design'">
                    <a v-if="record.figmaUrl && record.designState === 'ok'" :href="record.figmaUrl" target="_blank" rel="noopener">
                        设计稿
                    </a>
                    <span v-else class="design-none">{{ designText(record.designState) }}</span>
                </template>
                <template v-else-if="column.key === 'status'">
                    <a-tag :color="moduleMeta(record.status).color">{{ moduleMeta(record.status).text }}</a-tag>
                    <a-progress v-if="record.status === 'running'" :percent="100" size="small" status="active"
                        :show-info="false" class="module-progress" />
                </template>
                <template v-else-if="column.key === 'duration'">{{ fmtDuration(record.durationSec) }}</template>
                <template v-else-if="column.key === 'changed'">{{ record.changedFiles || 0 }}</template>
                <template v-else-if="column.key === 'extra'">
                    <span>{{ record.selfFill || 0 }}</span>
                    <span class="divider">/</span>
                    <span>{{ record.skipped || 0 }}</span>
                </template>
                <template v-else-if="column.key === 'error'">
                    <a-tooltip v-if="record.errorMsg" :title="record.errorMsg">
                        <span class="error-text">{{ record.errorMsg }}</span>
                    </a-tooltip>
                    <span v-else>-</span>
                </template>
            </template>
        </a-table>
        <a-empty v-if="!filtered.length" description="暂无模块记录" />
    </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { MODULE_STATUS, fmtDuration } from '../constants.js'

const props = defineProps({
    modules: { type: Array, default: () => [] }
})

const filter = ref('all')

const columns = [
    { key: 'module', title: '模块', width: 220 },
    { key: 'design', title: '设计稿', width: 100 },
    { key: 'status', title: '状态', width: 150 },
    { key: 'duration', title: '耗时', width: 100 },
    { key: 'changed', title: '变更文件', width: 100, align: 'center' },
    { key: 'extra', title: '自补/跳过', width: 110, align: 'center' },
    { key: 'error', title: '失败原因', width: 240 }
]

const filtered = computed(() => {
    const list = props.modules || []
    if (filter.value === 'all') return list
    return list.filter((m) => m.status === filter.value)
})

const count = (status) => (props.modules || []).filter((m) => m.status === status).length
const moduleMeta = (status) => MODULE_STATUS[status] || MODULE_STATUS.pending
const designText = (state) => (state === 'todo' ? '待补' : state === 'none' ? '无设计稿' : '-')
</script>

<style scoped>
.module-filter {
    margin-bottom: 8px;
}
.module-name {
    font-weight: 500;
}
.module-dir {
    color: #8c8c8c;
    font-size: 12px;
    font-family: Menlo, Consolas, monospace;
}
.design-none {
    color: #bfbfbf;
}
.module-progress {
    width: 80px;
    display: inline-block;
    margin-left: 6px;
}
.error-text {
    color: #cf1322;
    font-size: 12px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    display: inline-block;
    max-width: 220px;
}
.divider {
    margin: 0 4px;
    color: #bfbfbf;
}
</style>
