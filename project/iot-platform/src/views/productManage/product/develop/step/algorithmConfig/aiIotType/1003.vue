<script setup>
import { watch, onMounted } from 'vue'
import Schedule from '../components/schedule.vue'
import DetectArea from '../components/detectArea.vue'

defineProps({ disabled: { type: Boolean, default: false } })
const config = defineModel('config')

const reletEventLabels = {
    "100001": "人行检测",
    "108300": "车辆检测",
    "102900": "宠物检测",
    "100000": "移动侦测",
}

const fieldDefaults = {
    Status: "0",
    Sensitive: "100",
    Trace: "0",
    Action_1009: { "AIIoTType": "1009", "Output": { "LoopCnt": "1", "CtrlType": "0", "SoundName": "" } },
    Action_1030: { "AIIoTType": "1030", "Output": { "CtrlType": "0", "Duration": "5" } },
    ReletEvent_100001: { "EventID": "100001", "OpenFlag": "0" },
    ReletEvent_108300: { "EventID": "108300", "OpenFlag": "0" },
    ReletEvent_102900: { "EventID": "102900", "OpenFlag": "0" },
    ReletEvent_100000: { "EventID": "100000", "OpenFlag": "0" },
    Schedule: [],
}

function ensureDefaults() {
    if (!config.value || Object.keys(config.value).length === 0) {
        config.value = { Action: [], ReletEvent: [] }
        return
    }
    if (!Array.isArray(config.value.Action)) config.value.Action = []
    if (!Array.isArray(config.value.ReletEvent)) config.value.ReletEvent = []
}

watch(config, ensureDefaults, { immediate: true, deep: false })

function hasAction(type) {
    return config.value.Action?.some(a => a.AIIoTType === type)
}
function getAction(type) {
    return config.value.Action?.find(a => a.AIIoTType === type)
}
function toggleAction(type, on) {
    if (on) {
        if (!hasAction(type)) {
            const key = `Action_${type}`
            config.value.Action.push(JSON.parse(JSON.stringify(fieldDefaults[key])))
        }
    } else {
        const idx = config.value.Action.findIndex(a => a.AIIoTType === type)
        if (idx !== -1) config.value.Action.splice(idx, 1)
    }
}

function hasReletEvent(eventId) {
    return config.value.ReletEvent?.some(e => e.EventID === eventId)
}
function getReletEvent(eventId) {
    return config.value.ReletEvent?.find(e => e.EventID === eventId)
}
function toggleReletEvent(eventId, on) {
    if (on) {
        if (!hasReletEvent(eventId)) {
            const key = `ReletEvent_${eventId}`
            config.value.ReletEvent.push(JSON.parse(JSON.stringify(fieldDefaults[key])))
        }
    } else {
        const idx = config.value.ReletEvent.findIndex(e => e.EventID === eventId)
        if (idx !== -1) config.value.ReletEvent.splice(idx, 1)
    }
}

function toggleSchedule(on) {
    if (on) {
        config.value.Schedule = []
    } else {
        delete config.value.Schedule
    }
}

function toggleDetectArea(on) {
    if (on) {
        config.value.DetectAreaStatus = "0"
        config.value.DetectAreaList = [{ "RegionID": "1", "RegionPoints": [{ "x": "0.00", "y": "0.00" }] }]
    } else {
        delete config.value.DetectAreaStatus
        delete config.value.DetectAreaList
    }
}

function toggleField(key, on) {
    if (on) {
        config.value[key] = JSON.parse(JSON.stringify(fieldDefaults[key]))
    } else {
        delete config.value[key]
    }
}
</script>

<template>
    <a-form :label-col="{ flex: '160px' }" :disabled="disabled" class="algo-form">

        <!-- 默认开关 -->
        <a-form-item label="默认开关:">
            <span class="support-label">是否支持</span>
            <a-switch :checked="'Status' in config" @update:checked="val => toggleField('Status', val)" />
            <template v-if="'Status' in config">
                <span class="default-label">默认值</span>
                <a-switch v-model:checked="config.Status" checked-value="1" un-checked-value="0" />
            </template>
        </a-form-item>

        <!-- 灵敏度 -->
        <a-form-item label="灵敏度:">
            <span class="support-label">是否支持</span>
            <a-switch :checked="'Sensitive' in config" @update:checked="val => toggleField('Sensitive', val)" />
            <template v-if="'Sensitive' in config">
                <span class="default-label">默认值</span>
                <a-radio-group v-model:value="config.Sensitive">
                    <a-radio value="20">20(低)</a-radio>
                    <a-radio value="40">40</a-radio>
                    <a-radio value="60">60</a-radio>
                    <a-radio value="80">80</a-radio>
                    <a-radio value="100">100(高)</a-radio>
                </a-radio-group>
            </template>
        </a-form-item>

        <!-- 智能追踪开关 -->
        <a-form-item label="智能追踪开关:">
            <span class="support-label">是否支持</span>
            <a-switch :checked="'Trace' in config" @update:checked="val => toggleField('Trace', val)" />
            <template v-if="'Trace' in config">
                <span class="default-label">默认值</span>
                <a-switch v-model:checked="config.Trace" checked-value="1" un-checked-value="0" />
            </template>
        </a-form-item>

        <a-divider />

        <!-- 声音报警 1009 -->
        <a-form-item label="声音报警(1009):">
            <span class="support-label">是否支持</span>
            <a-switch :checked="hasAction('1009')" @update:checked="val => toggleAction('1009', val)" />
        </a-form-item>
        <div v-if="hasAction('1009')" class="block-panel mb-18" style="margin-left: 0; margin-bottom: 18px;">
            <a-form-item label="默认值:">
                <a-switch v-model:checked="getAction('1009').Output.CtrlType" checked-value="1" un-checked-value="0" />
            </a-form-item>
            <a-form-item v-if="getAction('1009').Output.CtrlType === '1'" label="循环次数:">
                <a-input v-model:value="getAction('1009').Output.LoopCnt" class="w-140" />
            </a-form-item>
            <a-form-item v-if="getAction('1009').Output.CtrlType === '1'" label="音频文件:">
                <a-input v-model:value="getAction('1009').Output.SoundName" class="w-260" placeholder="例如: 1.mp3" />
            </a-form-item>
        </div>

        <!-- 设备报警灯 1030 -->
        <a-form-item label="设备报警灯(1030):">
            <span class="support-label">是否支持</span>
            <a-switch :checked="hasAction('1030')" @update:checked="val => toggleAction('1030', val)" />
        </a-form-item>
        <div v-if="hasAction('1030')" class="block-panel mb-18" style="margin-left: 0; margin-bottom: 18px;">
            <a-form-item label="默认值:">
                <a-switch v-model:checked="getAction('1030').Output.CtrlType" checked-value="1" un-checked-value="0" />
            </a-form-item>
            <a-form-item v-if="getAction('1030').Output.CtrlType === '1'" label="报警间隔(秒):">
                <a-input v-model:value="getAction('1030').Output.Duration" class="w-180">
                    <template #addonAfter>s</template>
                </a-input>
            </a-form-item>
        </div>

        <a-divider />

        <!-- ReletEvent: 人行检测 100001 -->
        <a-form-item label="人行检测(100001):">
            <span class="support-label">是否支持</span>
            <a-switch :checked="hasReletEvent('100001')" @update:checked="val => toggleReletEvent('100001', val)" />
            <template v-if="hasReletEvent('100001')">
                <span class="default-label">默认值</span>
                <a-switch v-model:checked="getReletEvent('100001').OpenFlag" checked-value="1" un-checked-value="0" />
            </template>
        </a-form-item>

        <!-- ReletEvent: 车辆检测 108300 -->
        <a-form-item label="车辆检测(108300):">
            <span class="support-label">是否支持</span>
            <a-switch :checked="hasReletEvent('108300')" @update:checked="val => toggleReletEvent('108300', val)" />
            <template v-if="hasReletEvent('108300')">
                <span class="default-label">默认值</span>
                <a-switch v-model:checked="getReletEvent('108300').OpenFlag" checked-value="1" un-checked-value="0" />
            </template>
        </a-form-item>

        <!-- ReletEvent: 宠物检测 102900 -->
        <a-form-item label="宠物检测(102900):">
            <span class="support-label">是否支持</span>
            <a-switch :checked="hasReletEvent('102900')" @update:checked="val => toggleReletEvent('102900', val)" />
            <template v-if="hasReletEvent('102900')">
                <span class="default-label">默认值</span>
                <a-switch v-model:checked="getReletEvent('102900').OpenFlag" checked-value="1" un-checked-value="0" />
            </template>
        </a-form-item>

        <!-- ReletEvent: 移动侦测 100000 -->
        <a-form-item label="移动侦测(100000):">
            <span class="support-label">是否支持</span>
            <a-switch :checked="hasReletEvent('100000')" @update:checked="val => toggleReletEvent('100000', val)" />
            <template v-if="hasReletEvent('100000')">
                <span class="default-label">默认值</span>
                <a-switch v-model:checked="getReletEvent('100000').OpenFlag" checked-value="1" un-checked-value="0" />
            </template>
        </a-form-item>

        <a-divider />

        <!-- 定时设置 -->
        <a-form-item label="定时设置:">
            <span class="support-label">是否支持</span>
            <a-switch :checked="'Schedule' in config" @update:checked="toggleSchedule" />
        </a-form-item>
        <template v-if="'Schedule' in config">
            <div class="block-panel mb-18">
                <a-form-item label="默认值:">
                    <Schedule v-model="config.Schedule" :disabled="disabled" />
                </a-form-item>
            </div>
        </template>

        <a-divider />

        <!-- 自定义区域 -->
        <a-form-item label="自定义区域:">
            <span class="support-label">是否支持</span>
            <a-switch :checked="'DetectAreaStatus' in config" @update:checked="toggleDetectArea" />
        </a-form-item>
        <template v-if="'DetectAreaStatus' in config">
            <div class="block-panel mb-18">
                <a-form-item label="默认值:">
                    <a-switch v-model:checked="config.DetectAreaStatus" checked-value="1" un-checked-value="0" />
                </a-form-item>
                <a-form-item v-if="config.DetectAreaStatus === '1'" :label-col="{ span: 0 }">
                    <DetectArea v-model="config.DetectAreaList" :disabled="disabled" />
                </a-form-item>
            </div>
        </template>

    </a-form>
</template>

<style scoped>
.block-panel {
    border: 1px solid #f0f0f0;
    border-radius: 6px;
    padding: 14px 14px 8px;
    margin: 0 0 18px 12px;
}
.support-label {
    font-size: 13px;
    color: #666;
    margin-right: 6px;
}
.default-label {
    font-size: 13px;
    color: #666;
    margin-left: 16px;
    margin-right: 6px;
}
:deep(.algo-form .ant-form-item-label) {
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}
</style>
