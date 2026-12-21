<script setup>
import { watch, onMounted } from 'vue'
import Schedule from '../components/schedule.vue'

defineProps({ disabled: { type: Boolean, default: false } })
const config = defineModel('config')

const fieldDefaults = {
    Interval: "30",
    Sensitive: "50",
    Action_1009: { "AIIoTType": "1009", "Output": { "LoopCnt": "1", "CtrlType": "0", "SoundName": "" } },
    Action_1030: { "AIIoTType": "1030", "Output": { "CtrlType": "0", "Duration": "5" } },
    ABILITY: { "VoiceDetectionAbility": "0" },
}

function ensureDefaults() {
    if (!config.value || Object.keys(config.value).length === 0) {
        config.value = { Action: [] }
        return
    }
    if (!Array.isArray(config.value.Action)) config.value.Action = []
    // 修复 ABILITY 为 null 的情况，直接操作属性避免触发 watch 无限循环
    const c = config.value
    if ('ABILITY' in c && (c.ABILITY === null || typeof c.ABILITY !== 'object')) {
        c.ABILITY = { VoiceDetectionAbility: "0" }
    }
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

        <!-- 设备报警灯 1030 -->
        <a-form-item label="设备报警灯(1030):">
            <span class="support-label">是否支持</span>
            <a-switch :checked="hasAction('1030')" @update:checked="val => toggleAction('1030', val)" />
        </a-form-item>
        <template v-if="hasAction('1030')">
            <div class="block-panel mb-18">
                <a-form-item label="默认值:">
                    <a-switch v-model:checked="getAction('1030').Output.CtrlType" checked-value="1" un-checked-value="0" />
                </a-form-item>
                <template v-if="getAction('1030').Output.CtrlType === '1'">
                    <a-form-item label="报警间隔(秒):">
                        <a-input v-model:value="getAction('1030').Output.Duration" class="w-180"><template #addonAfter>s</template></a-input>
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

        <!-- 声音检测能力开关 -->
        <a-form-item label="声音检测能力开关:">
            <span class="support-label">是否支持</span>
            <a-switch :checked="config.ABILITY != null && 'VoiceDetectionAbility' in (config.ABILITY || {})" @update:checked="val => toggleField('ABILITY', val)" />
            <template v-if="config.ABILITY != null && 'VoiceDetectionAbility' in (config.ABILITY || {})">
                <span class="default-label">默认值</span>
                <a-switch v-model:checked="config.ABILITY.VoiceDetectionAbility" checked-value="1" un-checked-value="0" />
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
