<template>
  <a-drawer v-model:open="visible" title="操作详情" :size="640" destroy-on-hidden>
    <a-spin :spinning="detailLoading">
      <div v-if="detail">
        <!-- 基本信息 -->
        <a-card variant="borderless" class="mb-12">
          <template #title><span class="card-header">基本信息</span></template>
          <a-descriptions :items="basicItems" :column="2" bordered size="small">
            <template #contentRender="{ item }">
              <template v-if="item.key === 'time'">
                {{ formatTime(detail.createdAt) }}
              </template>
              <template v-else-if="item.key === 'operator'">
                {{ detail.operatorName }}（{{ detail.operatorAccount }}）
              </template>
              <template v-else-if="item.key === 'ip'">
                {{ detail.ipAddress }}
              </template>
              <template v-else-if="item.key === 'opType'">
                <a-tag :color="opTypeColorMap[getOpTypeTag(detail.operationType)?.type || '']">
                  {{ getOpTypeLabel(detail.operationType) }}
                </a-tag>
              </template>
              <template v-else-if="item.key === 'company'">
                <template v-if="detail.operatorType === 'platform'">
                  <a-tag color="default">平台</a-tag>
                </template>
                <template v-else>
                  {{ detail.companyName }}（{{ detail.companyId }}）
                </template>
              </template>
              <template v-else-if="item.key === 'module'">
                {{ detail.modulePath }}
              </template>
              <template v-else-if="item.key === 'target'">
                {{ detail.targetName }}（{{ detail.targetId }}）
              </template>
            </template>
          </a-descriptions>
        </a-card>

        <!-- 操作摘要 -->
        <a-card variant="borderless" class="mb-12">
          <template #title><span class="card-header">操作摘要</span></template>
          <div class="summary-content">{{ detail.summary || '（无摘要）' }}</div>
        </a-card>

        <!-- 变更详情 -->
        <a-card variant="borderless">
          <template #title><span class="card-header">变更详情</span></template>
          <div v-if="!hasSnapshot" class="empty-state">
            本次操作无字段变更记录
          </div>
          <div v-else class="diff-list">
            <div v-for="(field, key) in snapshotDiff" :key="key" class="diff-item">
              <div class="diff-field-name">{{ key }}</div>
              <div class="diff-row">
                <div class="diff-side diff-before">
                  <div class="diff-label">变更前</div>
                  <div class="diff-value">
                    <template v-if="field.before === null">
                      <span class="diff-none">（无）</span>
                    </template>
                    <template v-else-if="isJsonValue(field.before)">
                      <a-button size="small" type="link" class="p-0" @click="downloadJson(key + '_变更前', field.before)">
                        <template #icon><DownloadOutlined /></template>下载JSON文件
                      </a-button>
                    </template>
                    <template v-else>
                      <span class="diff-old-value">{{ field.before }}</span>
                    </template>
                  </div>
                </div>
                <div class="diff-arrow">→</div>
                <div class="diff-side diff-after">
                  <div class="diff-label">变更后</div>
                  <div class="diff-value">
                    <template v-if="field.after === null">
                      <span class="diff-deleted">（已删除）</span>
                    </template>
                    <template v-else-if="isJsonValue(field.after)">
                      <a-button size="small" type="link" class="p-0" @click="downloadJson(key + '_变更后', field.after)">
                        <template #icon><DownloadOutlined /></template>下载JSON文件
                      </a-button>
                    </template>
                    <template v-else>
                      <span class="diff-new-value">{{ field.after }}</span>
                    </template>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </a-card>
      </div>
    </a-spin>
  </a-drawer>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import dayjs from 'dayjs'
import { App } from 'antdv-next'
import { DownloadOutlined } from '@antdv-next/icons'
import { getOpLogDetailAPI } from '@/api/auditLog.js'
import { getOpTypeLabel, getOpTypeTag } from '@/utils/operationType.js'

const { message } = App.useApp()

const props = defineProps({
  showCompany: { type: Boolean, default: false }
})

const visible = ref(false)
const detail = ref(null)
const detailId = ref(0)
const detailLoading = ref(false)
const snapshotDiff = ref({})
const hasSnapshot = ref(false)

// el-tag type(warning/danger/success) → antd tag color
const opTypeColorMap = { warning: 'gold', danger: 'red', success: 'green', '': 'default' }

const basicItems = computed(() => {
  if (!detail.value) return []
  const items = [
    { key: 'time', label: '操作时间' },
    { key: 'operator', label: '操作人' },
    { key: 'ip', label: 'IP 地址' },
    { key: 'opType', label: '操作类型' },
  ]
  if (props.showCompany) items.push({ key: 'company', label: '所属企业' })
  items.push({ key: 'module', label: '操作模块' })
  // 有 showCompany 时为 7 项，操作对象占整行(span:2)凑满 4 行；否则 6 项满 3 行
  items.push({ key: 'target', label: '操作对象', span: props.showCompany ? 2 : 1 })
  return items
})

function formatTime(timestamp) {
  return timestamp ? dayjs.unix(timestamp).format('YYYY-MM-DD HH:mm:ss') : '-'
}

function parseSnapshot(snapshotStr) {
  if (!snapshotStr) return null
  try {
    return JSON.parse(snapshotStr)
  } catch {
    return null
  }
}

function computeDiff(before, after) {
  const diff = {}
  const allKeys = new Set([
    ...Object.keys(before || {}),
    ...Object.keys(after || {}),
  ])
  allKeys.forEach(key => {
    diff[key] = {
      before: before?.[key] ?? null,
      after: after?.[key] ?? null,
    }
  })
  return diff
}

function open(id) {
  visible.value = true
  detailId.value = id
}

watch(visible, (val) => {
  if (val) onOpen()
})

async function onOpen() {
  if (!detailId.value) return
  detailLoading.value = true
  snapshotDiff.value = {}
  hasSnapshot.value = false
  try {
    const res = await getOpLogDetailAPI({ id: detailId.value })
    if (res.code === 0) {
      detail.value = res.data
      const before = parseSnapshot(res.data.snapshotBefore)
      const after = parseSnapshot(res.data.snapshotAfter)

      if (!before && !after) {
        hasSnapshot.value = false
      } else {
        hasSnapshot.value = true
        snapshotDiff.value = computeDiff(before, after)
      }
    }
  } catch {
    message.error('获取操作详情失败')
  } finally {
    detailLoading.value = false
  }
}

function isJsonValue(val) {
  if (typeof val !== 'string') return false
  const trimmed = val.trim()
  if (trimmed === '[已修改]' || trimmed === '[已更新]' || trimmed === '[已脱敏]') return false
  return trimmed.length > 20 && (trimmed.startsWith('{') || trimmed.startsWith('['))
}

function downloadJson(filename, content) {
  const blob = new Blob([content], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `${filename}.json`
  a.click()
  URL.revokeObjectURL(url)
}

defineExpose({ open })
</script>

<style scoped>
.card-header {
  font-size: 14px;
  font-weight: 600;
  color: #303133;
}

.summary-content {
  font-size: 14px;
  color: #303133;
  line-height: 1.6;
  padding: 4px 0;
}

.empty-state {
  text-align: center;
  padding: 32px 0;
  color: #c0c4cc;
  font-size: 14px;
}

.diff-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.diff-item {
  border: 1px solid #ebeef5;
  border-radius: 6px;
  overflow: hidden;
}
.diff-field-name {
  font-size: 14px;
  font-weight: 600;
  color: #303133;
  background: #f5f7fa;
  padding: 8px 14px;
  border-bottom: 1px solid #ebeef5;
}
.diff-row {
  display: flex;
  align-items: stretch;
}
.diff-side {
  flex: 1;
  padding: 10px 14px;
  min-width: 0;
}
.diff-before {
  background: #fef0f0;
}
.diff-after {
  background: #f0f9eb;
}
.diff-label {
  font-size: 12px;
  color: #909399;
  margin-bottom: 4px;
}
.diff-value {
  font-size: 14px;
  word-break: break-all;
  line-height: 1.5;
}
.diff-arrow {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  flex-shrink: 0;
  font-size: 16px;
  font-weight: 700;
  color: #c0c4cc;
  background: #fafafa;
}
.diff-old-value {
  color: #f56c6c;
  text-decoration: line-through;
}
.diff-new-value {
  color: #67c23a;
  font-weight: 600;
}
.diff-none {
  color: #c0c4cc;
}
.diff-deleted {
  color: #c0c4cc;
}

</style>
