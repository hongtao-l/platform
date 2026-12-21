<script setup>
import { CloseOutlined, PlusOutlined } from '@antdv-next/icons'

defineProps({ disabled: { type: Boolean, default: false } })
const list = defineModel({ default: () => [] })

const weekOptions = [
    { label: '周一', value: 0x01 },
    { label: '周二', value: 0x02 },
    { label: '周三', value: 0x04 },
    { label: '周四', value: 0x08 },
    { label: '周五', value: 0x10 },
    { label: '周六', value: 0x20 },
    { label: '周日', value: 0x40 },
]

// Week 位掩码 ↔ 数组
function weekToArray(week) {
    const val = Number(week) || 0
    return weekOptions.filter(o => val & o.value).map(o => o.value)
}
function arrayToWeek(arr) {
    return String(arr.reduce((sum, v) => sum | v, 0))
}

function getWeekArr(item) {
    return weekToArray(item.Week)
}
function setWeekArr(item, arr) {
    item.Week = arrayToWeek(arr)
}

function addRow() {
    list.value.push({ FeedName: '', StartTime: 0, Week: '127', FeedVolume: 1 })
}
function removeRow(index) {
    list.value.splice(index, 1)
}
</script>

<template>
    <div class="feed-schedule-table">
        <div class="feed-schedule-header">
            <span class="col-idx">#</span>
            <span class="col-name">计划名称</span>
            <span class="col-time">开始时间(秒)</span>
            <span class="col-week">周几</span>
            <span class="col-volume">喂食份数</span>
            <span class="col-act">操作</span>
        </div>
        <div v-for="(item, index) in list" :key="index" class="feed-schedule-row">
            <span class="col-idx">{{ index + 1 }}</span>
            <span class="col-name">
                <a-input v-model:value="item.FeedName" placeholder="请输入计划名称" :disabled="disabled" class="w-full" />
            </span>
            <span class="col-time">
                <a-input-number v-model:value="item.StartTime" :min="0" :max="86400" :disabled="disabled" class="w-full" />
            </span>
            <span class="col-week">
                <a-select
                    :value="getWeekArr(item)"
                    @update:value="(v) => setWeekArr(item, v)"
                    mode="multiple"
                    :options="weekOptions"
                    max-tag-count="responsive"
                    placeholder="请选择"
                    :disabled="disabled"
                    class="w-full"
                />
            </span>
            <span class="col-volume">
                <a-input-number v-model:value="item.FeedVolume" :min="1" :max="10" :disabled="disabled" class="w-full" />
            </span>
            <span class="col-act">
                <CloseOutlined v-if="!disabled" class="act-icon act-delete" title="删除" @click="removeRow(index)" />
            </span>
        </div>
        <div class="feed-schedule-footer" @click="addRow" v-if="!disabled">
            <PlusOutlined /> 添加计划
        </div>
    </div>
</template>

<style scoped>
.feed-schedule-table {
    width: 100%;
    border: 1px solid #e4e7ed;
    border-radius: 6px;
    overflow: hidden;
}

.feed-schedule-header,
.feed-schedule-row {
    display: flex;
    align-items: center;
    padding: 0 12px;
    gap: 8px;
}

.feed-schedule-header {
    background: #f5f7fa;
    height: 38px;
    font-size: 13px;
    color: #606266;
    font-weight: 500;
    border-bottom: 1px solid #e4e7ed;
}

.feed-schedule-row {
    min-height: 52px;
    padding-top: 8px;
    padding-bottom: 8px;
    border-bottom: 1px solid #f0f0f0;
    transition: background 0.15s;
}

.feed-schedule-row:last-of-type { border-bottom: none; }
.feed-schedule-row:hover { background: #fafafa; }

.col-idx {
    width: 32px;
    text-align: center;
    color: #909399;
    font-size: 13px;
    flex-shrink: 0;
}

.col-name { flex: 2; min-width: 0; }
.col-time { flex: 1; min-width: 0; }
.col-week { flex: 2; min-width: 0; }
.col-volume { flex: 1; min-width: 0; }

.col-act {
    width: 48px;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
}

.act-icon {
    cursor: pointer;
    color: #c0c4cc;
    font-size: 15px;
    transition: color 0.15s;
}

.act-delete:hover { color: #f56c6c; }

.feed-schedule-footer {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 4px;
    height: 40px;
    cursor: pointer;
    color: #909399;
    font-size: 13px;
    background: #fafafa;
    border-top: 1px dashed #e4e7ed;
    transition: color 0.15s, background 0.15s;
}

.feed-schedule-footer:hover {
    color: #409eff;
    background: #ecf5ff;
}

.w-full { width: 100%; }
</style>
