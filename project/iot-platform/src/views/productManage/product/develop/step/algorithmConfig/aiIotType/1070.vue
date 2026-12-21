<script setup>
import { watch, onMounted } from 'vue'
import Schedule from '../components/schedule.vue'
import DetectArea from '../components/detectArea.vue'

defineProps({ disabled: { type: Boolean, default: false } })
const config = defineModel('config')

const fieldDefaults = {
    Sensitive: "50",
    Interval: "30",
    OnDutyCount: "1",
    LeaveAlarmTimeout: "30",
    Action_1009: { "AIIoTType": "1009", "Output": { "LoopCnt": "1", "CtrlType": "0", "SoundName": "" } },
    ABILITY: { "DetectAreaAbility": "0" },
}

function ensureDefaults() {
    if (!config.value || Object.keys(config.value).length === 0) {
        config.value = { Action: [] }
        return
    }
    if (!Array.isArray(config.value.Action)) config.value.Action = []
}

watch(config, ensureDefaults, { immediate: true, deep: false })

function hasAction(type) { return config.value.Action?.some(a => a.AIIoTType === type) }
function getAction(type) { return config.value.Action?.find(a => a.AIIoTType === type) }
function toggleAction(type, on) {
    if (on) {
        if (!hasAction(type)) config.value.Action.push(JSON.parse(JSON.stringify(fieldDefaults[`Action_${type}`])))
    } else {
        const idx = config.value.Action.findIndex(a => a.AIIoTType === type)
        if (idx !== -1) config.value.Action.splice(idx, 1)
    }
}
function toggleSchedule(on) {
    if (on) { config.value.Schedule = [] } else { delete config.value.Schedule }
}
function toggleDetectArea(on) {
    if (on) { config.value.DetectAreaStatus = 0; config.value.DetectAreaList = [{ "RegionID": "1", "RegionPoints": [{ "x": "0", "y": "0" }] }] }
    else { delete config.value.DetectAreaStatus; delete config.value.DetectAreaList }
}
function toggleField(key, on) {
    if (on) { config.value[key] = JSON.parse(JSON.stringify(fieldDefaults[key])) } else { delete config.value[key] }
}
</script>

<template>
    <a-form :label-col="{ flex: '160px' }" :disabled="disabled" class="algo-form">

        <!-- 间隔时间 -->
        <a-form-item label="间隔时间(秒):">
            <span class="support-label">是否支持</span>
            <a-switch :checked="'Interval' in config" @update:checked="val => toggleField('Interval', val)" />
        </a-form-item>
        <template v-if="'Interval' in config">
            <div class="block-panel mb-18">
                <a-form-item label="默认值:">
                    <a-input v-model:value="config.Interval" class="w-240"><template #addonAfter>s</template></a-input>
                </a-form-item>
            </div>
        </template>

        <!-- 在岗人数 -->
        <a-form-item label="在岗人数:">
            <span class="support-label">是否支持</span>
            <a-switch :checked="'OnDutyCount' in config" @update:checked="val => toggleField('OnDutyCount', val)" />
        </a-form-item>
        <template v-if="'OnDutyCount' in config">
            <div class="block-panel mb-18">
                <a-form-item label="默认值:">
                    <a-input v-model:value="config.OnDutyCount" class="w-200" />
                    <span class="ml-12 text-gray-400 text-12">设置值范围：1 ~ 10</span>
                </a-form-item>
            </div>
        </template>

        <!-- 离岗报警时间 -->
        <a-form-item label="离岗报警时间:">
            <span class="support-label">是否支持</span>
            <a-switch :checked="'LeaveAlarmTimeout' in config" @update:checked="val => toggleField('LeaveAlarmTimeout', val)" />
        </a-form-item>
        <template v-if="'LeaveAlarmTimeout' in config">
            <div class="block-panel mb-18">
                <a-form-item label="默认值:">
                    <a-input v-model:value="config.LeaveAlarmTimeout" class="w-200"><template #addonAfter>分钟</template></a-input>
                </a-form-item>
            </div>
        </template>

        <!-- 灵敏度 -->
        <a-form-item label="灵敏度:">
            <span class="support-label">是否支持</span>
            <a-switch :checked="'Sensitive' in config" @update:checked="val => toggleField('Sensitive', val)" />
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
        <template v-if="hasAction('1009')">
            <div class="block-panel mb-18">
                <a-form-item label="默认值:">
                    <a-switch v-model:checked="getAction('1009').Output.CtrlType" checked-value="1" un-checked-value="0" />
                </a-form-item>
                <template v-if="getAction('1009').Output.CtrlType === '1'">
                    <a-form-item label="循环次数:">
                        <a-input v-model:value="getAction('1009').Output.LoopCnt" class="w-140" />
                    </a-form-item>
                    <a-form-item label="音频文件:">
                        <a-input v-model:value="getAction('1009').Output.SoundName" class="w-260" placeholder="例如: 1.mp3" />
                    </a-form-item>
                </template>
            </div>
        </template>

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
                    <a-switch v-model:checked="config.DetectAreaStatus" :checked-value="1" :un-checked-value="0" />
                </a-form-item>
                <a-form-item v-if="config.DetectAreaStatus === 1" :label-col="{ span: 0 }">
                    <DetectArea v-model="config.DetectAreaList" :disabled="disabled" />
                </a-form-item>
            </div>
        </template>

        <a-divider />

        <!-- 离岗侦测能力 -->
        <a-form-item label="离岗侦测能力:">
            <span class="support-label">是否支持</span>
            <a-switch :checked="'ABILITY' in config" @update:checked="val => toggleField('ABILITY', val)" />
            <template v-if="'ABILITY' in config">
                <span class="default-label">默认值</span>
                <a-switch v-model:checked="config.ABILITY.DetectAreaAbility" checked-value="1" un-checked-value="0" />
            </template>
        </a-form-item>

    </a-form>
</template>

<style scoped>
.block-panel {
    border: 1px solid #f0f0f0;
    border-radius: 6px;
    padding: 14px 14px 8px;
    margin: 0 0 18px 12px;
}
.support-label { font-size: 13px; color: #666; margin-right: 6px; }
.default-label { font-size: 13px; color: #666; margin-left: 16px; margin-right: 6px; }
:deep(.algo-form .ant-form-item-label) { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
</style>
