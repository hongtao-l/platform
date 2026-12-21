<script setup>
import { watch, onMounted } from 'vue'
import Schedule from '../components/schedule.vue'
import DetectArea from '../components/detectArea.vue'

defineProps({ disabled: { type: Boolean, default: false } })
const config = defineModel('config')

// defaultConfig 里所有字段都不存在 = 第一次进来全部默认不支持
const defaultConfig = {}

const reletEventLabels = {
    "108600": "非机动车",
    "108601": "电动自行车",
    "108602": "自行车"
}

// 各字段的默认值，打开"是否支持"时使用
const fieldDefaults = {
    Sensitive: "50",
    Action_1009: { "AIIoTType": "1009", "Output": { "LoopCnt": "1", "CtrlType": "0", "SoundName": "" } },
    Action_1030: { "AIIoTType": "1030", "Output": { "CtrlType": 0, "Duration": "30" } },
    ReletEvent_108600: { "EventID": "108600", "OpenFlag": "0" },
    ReletEvent_108601: { "EventID": "108601", "OpenFlag": "0" },
    ReletEvent_108602: { "EventID": "108602", "OpenFlag": "0" },
    Schedule: [],
    DetectArea: { DetectAreaStatus: "0", DetectAreaList: [] },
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

// Action 辅助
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

// ReletEvent 辅助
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

// 定时设置
function toggleSchedule(on) {
    if (on) {
        config.value.Schedule = []
    } else {
        delete config.value.Schedule
    }
}

// 自定义区域
function toggleDetectArea(on) {
    if (on) {
        config.value.DetectAreaStatus = "0"
        config.value.DetectAreaList = []
    } else {
        delete config.value.DetectAreaStatus
        delete config.value.DetectAreaList
    }
}

// 灵敏度
function toggleSensitive(on) {
    if (on) {
        config.value.Sensitive = fieldDefaults.Sensitive
    } else {
        delete config.value.Sensitive
    }
}
</script>

<template>
    <a-form :label-col="{ flex: '160px' }" :disabled="disabled" class="algo-form">

        <!-- 灵敏度 -->
        <a-form-item label="灵敏度:">
            <span class="support-label">是否支持</span>
            <a-switch :checked="'Sensitive' in config" @update:checked="toggleSensitive" />
            <template v-if="'Sensitive' in config">
                <span class="default-label">默认值</span>
                <a-radio-group v-model:value="config.Sensitive">
                    <a-radio value="25">低</a-radio>
                    <a-radio value="50">中</a-radio>
                    <a-radio value="75">高</a-radio>
                </a-radio-group>
            </template>
        </a-form-item>

        <a-divider />

        <!-- 声音报警 1009 -->
        <a-form-item label="声音报警(1009):">
            <span class="support-label">是否支持</span>
            <a-switch :checked="hasAction('1009')" @update:checked="val => toggleAction('1009', val)" />
        </a-form-item>
        <div v-if="hasAction('1009')" class="block-panel mb-18">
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
        <div v-if="hasAction('1030')" class="block-panel mb-18">
            <a-form-item label="默认值:">
                <a-switch v-model:checked="getAction('1030').Output.CtrlType" :checked-value="1" :un-checked-value="0" />
            </a-form-item>
            <a-form-item v-if="getAction('1030').Output.CtrlType === 1" label="报警间隔 (秒):">
                <a-input v-model:value="getAction('1030').Output.Duration" class="w-180">
                    <template #addonAfter>s</template>
                </a-input>
            </a-form-item>
        </div>

        <a-divider />

        <!-- ReletEvent: 非机动车 108600 -->
        <a-form-item label="非机动车(108600):">
            <span class="support-label">是否支持</span>
            <a-switch :checked="hasReletEvent('108600')" @update:checked="val => toggleReletEvent('108600', val)" />
            <template v-if="hasReletEvent('108600')">
                <span class="default-label">默认值</span>
                <a-switch v-model:checked="getReletEvent('108600').OpenFlag" checked-value="1" un-checked-value="0" />
            </template>
        </a-form-item>

        <!-- ReletEvent: 电动自行车 108601 -->
        <a-form-item label="电动自行车(108601):">
            <span class="support-label">是否支持</span>
            <a-switch :checked="hasReletEvent('108601')" @update:checked="val => toggleReletEvent('108601', val)" />
            <template v-if="hasReletEvent('108601')">
                <span class="default-label">默认值</span>
                <a-switch v-model:checked="getReletEvent('108601').OpenFlag" checked-value="1" un-checked-value="0" />
            </template>
        </a-form-item>

        <!-- ReletEvent: 自行车 108602 -->
        <a-form-item label="自行车(108602):">
            <span class="support-label">是否支持</span>
            <a-switch :checked="hasReletEvent('108602')" @update:checked="val => toggleReletEvent('108602', val)" />
            <template v-if="hasReletEvent('108602')">
                <span class="default-label">默认值</span>
                <a-switch v-model:checked="getReletEvent('108602').OpenFlag" checked-value="1" un-checked-value="0" />
            </template>
        </a-form-item>

        <a-divider />

        <!-- 定时设置 -->
        <a-form-item label="定时设置:">
            <span class="support-label">是否支持</span>
            <a-switch :checked="'Schedule' in config" @update:checked="toggleSchedule" />
        </a-form-item>
        <div v-if="'Schedule' in config" class="block-panel mb-18">
            <a-form-item label="默认值:">
                <Schedule v-model="config.Schedule" :disabled="disabled" />
            </a-form-item>
        </div>

        <a-divider />

        <!-- 自定义区域 -->
        <a-form-item label="自定义区域:">
            <span class="support-label">是否支持</span>
            <a-switch :checked="'DetectAreaStatus' in config" @update:checked="toggleDetectArea" />
        </a-form-item>
        <div v-if="'DetectAreaStatus' in config" class="block-panel mb-18">
            <a-form-item label="默认值:">
                <a-switch v-model:checked="config.DetectAreaStatus" checked-value="1" un-checked-value="0" />
            </a-form-item>
            <a-form-item v-if="config.DetectAreaStatus === '1'" :label-col="{ span: 0 }">
                <DetectArea v-model="config.DetectAreaList" :disabled="disabled" />
            </a-form-item>
        </div>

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
/* 防止 label 文字换行 */
:deep(.algo-form .ant-form-item-label) {
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}
</style>
