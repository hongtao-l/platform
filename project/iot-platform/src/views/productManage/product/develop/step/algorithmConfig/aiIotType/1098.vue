<script setup>
import { watch } from 'vue'
import { CloseOutlined, PlusOutlined } from '@antdv-next/icons'

defineProps({ disabled: { type: Boolean, default: false } })
const config = defineModel('config')

const eventOptions = [

    { label: "车辆检测事件", value: 108300 },
    { label: "宠物检测事件", value: 102900 },
    { label: "儿童检测事件", value: 109600 },
    { label: "老人检测事件", value: 109700 },
    { label: "老人出入-出", value: 109701 },
    { label: "老人出入-入", value: 109702 },
    { label: "老人摔倒", value: 109703 },
    { label: "宠物驱逐", value: 102900 },
    { label: "厨房烟雾", value: 102500 },
    { label: "厨房明火", value: 102600 },
    { label: "车位被占", value: 108901 },
    { label: "入侵检测", value: 100017 },
    { label: "包裹识别", value: 110900 },
    { label: "智能检测事件", value: 109800 },
]
const defaultConfig = {
    EventList: [],
    bussConfig: {
        EventList: []
    },
}

function applyDefaults() {
    if (!config.value) {
        config.value = JSON.parse(JSON.stringify(defaultConfig))
        return
    }
    const defaults = JSON.parse(JSON.stringify(defaultConfig))
    Object.keys(defaults).forEach(key => {
        if (!(key in config.value)) {
            config.value[key] = defaults[key]
        }
    })
}
watch(config, applyDefaults, { immediate: true })
function addEvent() {
    config.value.EventList.push({ EventID: '', OpenFlag: '0' })
}

function removeEvent(index) {
    config.value.EventList.splice(index, 1)
}

function getUsedEventIds(currentIndex) {
    return config.value.EventList
        .filter((_, i) => i !== currentIndex)
        .map(e => e.EventID)
}
</script>

<template>
    <a-form :label-col="{ flex: '120px' }" :disabled="disabled">
        <div class="event-table">
            <div class="event-table-header">
                <span class="col-index">#</span>
                <span class="col-event">事件类型</span>
                <span class="col-flag">是否开启</span>
                <span class="col-actions">操作</span>
            </div>
            <div v-for="(item, index) in config.EventList" :key="index" class="event-table-row">
                <span class="col-index">{{ index + 1 }}</span>
                <span class="col-event">
                    <a-radio-group v-model:value="item.EventID">
                        <a-radio v-for="opt in eventOptions" :key="opt.value" :value="opt.value"
                            :disabled="getUsedEventIds(index).includes(opt.value)">{{ opt.label }}</a-radio>
                    </a-radio-group>
                </span>
                <span class="col-flag">
                    <a-radio-group v-model:value="item.OpenFlag">
                        <a-radio value="1">开启</a-radio>
                        <a-radio value="0">关闭</a-radio>
                    </a-radio-group>
                </span>
                <span class="col-actions">
                    <CloseOutlined class="action-icon action-delete" title="删除" @click="removeEvent(index)" />
                </span>
            </div>
            <div v-if="config.EventList.length < eventOptions.length" class="event-table-footer" @click="addEvent">
                <PlusOutlined /> 添加事件
            </div>
        </div>
    </a-form>
</template>

<style scoped>
.event-table {
    width: 100%;
    max-width: 700px;
    border: 1px solid #e4e7ed;
    border-radius: 6px;
    overflow: hidden;
}

.event-table-header,
.event-table-row {
    display: flex;
    align-items: center;
    padding: 0 12px;
    gap: 8px;
}

.event-table-header {
    background: #f5f7fa;
    height: 38px;
    font-size: 13px;
    color: #606266;
    font-weight: 500;
    border-bottom: 1px solid #e4e7ed;
}

.event-table-row {
    min-height: 52px;
    padding-top: 8px;
    padding-bottom: 8px;
    border-bottom: 1px solid #f0f0f0;
    transition: background 0.15s;
}

.event-table-row:last-of-type {
    border-bottom: none;
}

.event-table-row:hover {
    background: #fafafa;
}

.col-index {
    width: 32px;
    text-align: center;
    color: #909399;
    font-size: 13px;
    flex-shrink: 0;
}

.col-event {
    flex: 2;
}

.col-flag {
    flex: 1;
}

.col-actions {
    width: 48px;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
}

.action-icon {
    cursor: pointer;
    color: #c0c4cc;
    font-size: 15px;
    transition: color 0.15s;
}

.action-delete:hover {
    color: #f56c6c;
}

.event-table-footer {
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

.event-table-footer:hover {
    color: #409eff;
    background: #ecf5ff;
}
</style>
