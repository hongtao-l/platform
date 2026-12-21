<template>
    <div>
        <div class="artifact-head" v-if="builds.length">
            <span>构建进度：{{ successCount }}/{{ builds.length }} 完成</span>
            <a-tag v-if="failCount > 0" color="error">失败 {{ failCount }}</a-tag>
        </div>
        <a-table :data-source="builds" :columns="columns" row-key="rowKey" size="small" :pagination="false">
            <template #bodyCell="{ column, record }">
                <template v-if="column.key === 'combo'">
                    <a-tag>{{ record.platform }}</a-tag>
                    <a-tag color="blue">{{ record.region }}</a-tag>
                </template>
                <template v-else-if="column.key === 'version'">{{ record.version || '-' }}</template>
                <template v-else-if="column.key === 'buildNo'">{{ record.buildNo || '-' }}</template>
                <template v-else-if="column.key === 'status'">
                    <a-tag :color="buildMeta(record.status).color">{{ buildMeta(record.status).text }}</a-tag>
                </template>
                <template v-else-if="column.key === 'size'">{{ fmtSize(record.size) }}</template>
                <template v-else-if="column.key === 'md5'">
                    <a-tooltip v-if="record.md5" :title="record.md5">
                        <span class="md5">{{ shortMd5(record.md5) }}</span>
                    </a-tooltip>
                    <span v-else>-</span>
                </template>
                <template v-else-if="column.key === 'failReason'">
                    <a-tooltip v-if="record.failReason" :title="record.failReason">
                        <span class="error-text">{{ record.failReason }}</span>
                    </a-tooltip>
                    <span v-else>-</span>
                </template>
                <template v-else-if="column.key === 'action'">
                    <a v-if="record.artifactUrl" :href="record.artifactUrl" target="_blank" rel="noopener">
                        <DownloadOutlined /> 下载
                    </a>
                    <span v-else class="design-none">未生成</span>
                </template>
            </template>
        </a-table>
        <a-empty v-if="!builds.length" description="尚未触发打包（任务打包阶段开始后按平台×区域逐个触发）" />
        <div class="artifact-tip">
            安装包存放于腾讯云 COS（永久保存，不代理下载）。若链接打不开，请联系管理员检查 COS 权限。
        </div>
    </div>
</template>

<script setup>
import { computed } from 'vue'
import { DownloadOutlined } from '@antdv-next/icons'
import { BUILD_STATUS, fmtSize } from '../constants.js'

const props = defineProps({
    builds: { type: Array, default: () => [] }
})

const columns = [
    { key: 'combo', title: '平台 / 区域', width: 160 },
    { key: 'version', title: '版本', width: 110 },
    { key: 'buildNo', title: '构建号', width: 90 },
    { key: 'status', title: '状态', width: 100 },
    { key: 'size', title: '大小', width: 100 },
    { key: 'md5', title: 'MD5', width: 140 },
    { key: 'failReason', title: '失败原因', width: 200 },
    { key: 'action', title: '产物', width: 100 }
]

const rows = computed(() => (props.builds || []).map((b) => ({ ...b, rowKey: `${b.platform}-${b.region}` })))
const builds = rows
const successCount = computed(() => (props.builds || []).filter((b) => b.status === 'success').length)
const failCount = computed(() => (props.builds || []).filter((b) => ['failed', 'timeout'].includes(b.status)).length)

const buildMeta = (status) => BUILD_STATUS[status] || BUILD_STATUS.pending
const shortMd5 = (md5) => (md5 ? `${md5.slice(0, 8)}…` : '-')
</script>

<style scoped>
.artifact-head {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-bottom: 8px;
    color: #595959;
}
.md5 {
    font-family: Menlo, Consolas, monospace;
    font-size: 12px;
}
.error-text {
    color: #cf1322;
    font-size: 12px;
}
.design-none {
    color: #bfbfbf;
}
.artifact-tip {
    margin-top: 8px;
    color: #8c8c8c;
    font-size: 12px;
}
</style>
