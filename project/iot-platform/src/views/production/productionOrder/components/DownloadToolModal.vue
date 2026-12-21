<template>
    <a-modal v-model:open="show" title="下载产测工具" :width="560" :mask="{ closable: false }" destroy-on-hidden>
        <a-skeleton :loading="loading" active :paragraph="{ rows: 4 }">
            <template v-if="info.hasVersion">
                <!-- 版本头 -->
                <div class="ver-head">
                    <div class="ver-head__main">
                        <span class="ver-head__label">当前版本</span>
                        <span class="ver-head__num">{{ info.version }}</span>
                    </div>
                    <a-tag color="green">最新版本</a-tag>
                </div>

                <!-- 文件卡片 -->
                <div class="file-card">
                    <div class="file-card__icon">
                        <component :is="fileIcon" />
                    </div>
                    <div class="file-card__meta">
                        <div class="file-card__name" :title="info.fileName">{{ info.fileName || '-' }}</div>
                        <div class="file-card__sub">
                            {{ formatFileSize(info.fileSize) }} · {{ formatDateTime(info.createdAt) }}
                        </div>
                    </div>
                </div>

                <!-- 版本说明 -->
                <div class="descr-title">版本说明</div>
                <div class="descr-box">{{ info.descr || '无' }}</div>
            </template>
            <a-empty v-else description="平台暂未上传产测工具" />
        </a-skeleton>

        <template #footer>
            <a-space>
                <a-button @click="show = false">取消</a-button>
                <a-button type="primary" :loading="downloading" :disabled="loading || !info.hasVersion"
                    @click="handleDownload">
                    <template #icon><DownloadOutlined /></template>执行下载
                </a-button>
            </a-space>
        </template>
    </a-modal>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { App } from 'antdv-next'
import {
    DownloadOutlined,
    FileZipOutlined,
    FileOutlined,
    WindowsOutlined,
    AndroidOutlined,
} from '@antdv-next/icons'
import { saveAs } from '@/utils/download.js'
import { formatDateTime } from '@/utils/index.js'
import { formatFileSize } from '@/utils/richText.js'
import { getLatestProduceTool, downloadProduceTool } from '@/api/production/prodTestTool.js'

const { message } = App.useApp()
const show = defineModel('show', { type: Boolean, default: false })

const loading = ref(false)
const downloading = ref(false)
const info = ref({ hasVersion: false })

const fileIcon = computed(() => {
    const ext = (info.value.fileName || '').split('.').pop()?.toLowerCase()
    if (['zip', 'rar', '7z', 'tar', 'gz', 'tgz'].includes(ext)) return FileZipOutlined
    if (['exe', 'msi'].includes(ext)) return WindowsOutlined
    if (ext === 'apk') return AndroidOutlined
    return FileOutlined
})

watch(show, async (val) => {
    if (val) await onOpen()
})

async function onOpen() {
    loading.value = true
    downloading.value = false
    info.value = { hasVersion: false }
    try {
        const res = await getLatestProduceTool()
        if (res?.code === 0) {
            info.value = res.data || { hasVersion: false }
            if (!res.data?.hasVersion) {
                message.info('平台暂未上传产测工具')
            }
        }
    } catch (e) {
        console.error('获取最新产测工具版本失败:', e)
    } finally {
        loading.value = false
    }
}

async function handleDownload() {
    if (!info.value.hasVersion) return
    downloading.value = true
    try {
        const blob = await downloadProduceTool(info.value.id)
        if (blob instanceof Blob) {
            saveAs(blob, info.value.fileName || 'produce-tool')
        }
    } catch (e) {
        console.error('下载产测工具失败:', e)
        message.error('下载失败，请稍后重试')
    } finally {
        downloading.value = false
    }
}
</script>

<style scoped lang="scss">
.ver-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 16px;

    &__main {
        display: flex;
        align-items: baseline;
        gap: 8px;
    }

    &__label {
        color: #909399;
        font-size: 13px;
    }

    &__num {
        color: #1f2329;
        font-size: 20px;
        font-weight: 600;
    }
}

.file-card {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 12px 14px;
    border: 1px solid #eef0f3;
    border-radius: 8px;
    background: #fafbfc;
    margin-bottom: 16px;

    &__icon {
        display: flex;
        align-items: center;
        justify-content: center;
        width: 40px;
        height: 40px;
        border-radius: 8px;
        background: #e8f1ff;
        color: #1677ff;
        font-size: 22px;
        flex-shrink: 0;
    }

    &__meta {
        min-width: 0;
    }

    &__name {
        color: #1f2329;
        font-size: 14px;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
    }

    &__sub {
        color: #909399;
        font-size: 12px;
        margin-top: 2px;
    }
}

.descr-title {
    margin-bottom: 8px;
    font-weight: 500;
    color: #1f2329;
}

.descr-box {
    max-height: 220px;
    overflow-y: auto;
    white-space: pre-wrap;
    word-break: break-all;
    background: #f7f8fa;
    border-radius: 6px;
    padding: 12px;
    color: #4b5563;
    font-size: 13px;
    line-height: 1.6;
}
</style>
