<script setup>
import { watch, onMounted } from 'vue'
import Schedule from '../components/schedule.vue'
import DetectArea from '../components/detectArea.vue'

defineProps({ disabled: { type: Boolean, default: false } })
const config = defineModel('config')

const fieldDefaults = {
    Interval: "60",
    Sensitive: "50",
    TraceStatus: 0,
    Action_1009: { "AIIoTType": "1009", "Output": { "LoopCnt": "1", "CtrlType": "0", "SoundName": "" } },
    Action_1030: { "AIIoTType": "1030", "Output": { "CtrlType": "0", "Duration": "5" } },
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
        if (!hasAction(type)) {
            config.value = { ...config.value, Action: [...config.value.Action, JSON.parse(JSON.stringify(fieldDefaults[`Action_${type}`]))] }
        }
    } else {
        config.value = { ...config.value, Action: config.value.Action.filter(a => a.AIIoTType !== type) }
    }
}
function toggleSchedule(on) {
    if (on) {
        config.value = { ...config.value, Schedule: [] }
    } else {
        const c = { ...config.value }
        delete c.Schedule
        config.value = c
    }
}
function toggleDetectArea(on) {
    if (on) {
        config.value = { ...config.value, DetectAreaStatus: "0", DetectAreaList: [] }
    } else {
        const c = { ...config.value }
        delete c.DetectAreaStatus
        delete c.DetectAreaList
        config.value = c
    }
}
function toggleField(key, on) {
    if (on) {
        config.value = { ...config.value, [key]: JSON.parse(JSON.stringify(fieldDefaults[key])) }
    } else {
        const c = { ...config.value }
        delete c[key]
        config.value = c
    }
}

// 宠物检测能力：只控制 ABILITY.PetDetectionAbility，不影响其他 ABILITY 字段
function togglePetAbility(on) {
    if (on) {
        const ability = { ...(config.value.ABILITY || {}), PetDetectionAbility: 0 }
        config.value = { ...config.value, ABILITY: ability }
    } else {
        const ability = { ...(config.value.ABILITY || {}) }
        delete ability.PetDetectionAbility
        const c = { ...config.value }
        if (Object.keys(ability).length === 0) delete c.ABILITY
        else c.ABILITY = ability
        config.value = c
    }
}
// 宠物追踪能力：独立控制 ABILITY.TraceAbility
function toggleTraceAbility(on) {
    if (on) {
        const ability = { ...(config.value.ABILITY || {}), TraceAbility: 0 }
        config.value = { ...config.value, ABILITY: ability }
    } else {
        const ability = { ...(config.value.ABILITY || {}) }
        delete ability.TraceAbility
        const c = { ...config.value }
        if (Object.keys(ability).length === 0) delete c.ABILITY
        else c.ABILITY = ability
        config.value = c
    }
}
// 区域检测能力：独立控制 ABILITY.DetectAreaAbility
function toggleDetectAreaAbility(on) {
    if (on) {
        const ability = { ...(config.value.ABILITY || {}), DetectAreaAbility: 0 }
        config.value = { ...config.value, ABILITY: ability }
    } else {
        const ability = { ...(config.value.ABILITY || {}) }
        delete ability.DetectAreaAbility
        const c = { ...config.value }
        if (Object.keys(ability).length === 0) delete c.ABILITY
        else c.ABILITY = ability
        config.value = c
    }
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
                    <a-form-item label="间隔时间(秒):">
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

        <a-divider />

        <!-- ABILITY 能力开关组（各自独立，互不级联） -->
        <a-form-item label="宠物检测能力开关:">
            <span class="support-label">是否支持</span>
            <a-switch :checked="config.ABILITY != null && 'PetDetectionAbility' in config.ABILITY" @update:checked="togglePetAbility" />
            <template v-if="config.ABILITY != null && 'PetDetectionAbility' in config.ABILITY">
                <span class="default-label">默认值</span>
                <a-switch v-model:checked="config.ABILITY.PetDetectionAbility" :checked-value="1" :un-checked-value="0" />
            </template>
        </a-form-item>

        <!-- 追踪开关：独立开关，位于宠物检测能力开关下方 -->
        <a-form-item label="追踪开关:">
            <span class="support-label">是否支持</span>
            <a-switch :checked="'TraceStatus' in config" @update:checked="val => toggleField('TraceStatus', val)" />
            <template v-if="'TraceStatus' in config">
                <span class="default-label">默认值</span>
                <a-switch v-model:checked="config.TraceStatus" :checked-value="1" :un-checked-value="0" />
            </template>
        </a-form-item>

        <!-- 宠物追踪能力开关：独立开关 -->
        <a-form-item label="宠物追踪能力开关:">
            <span class="support-label">是否支持</span>
            <a-switch :checked="config.ABILITY != null && 'TraceAbility' in config.ABILITY" @update:checked="toggleTraceAbility" />
            <template v-if="config.ABILITY != null && 'TraceAbility' in config.ABILITY">
                <span class="default-label">默认值</span>
                <a-switch v-model:checked="config.ABILITY.TraceAbility" :checked-value="1" :un-checked-value="0" />
            </template>
        </a-form-item>

        <!-- 区域检测能力开关：独立开关 -->
        <a-form-item label="区域检测能力开关:">
            <span class="support-label">是否支持</span>
            <a-switch :checked="config.ABILITY != null && 'DetectAreaAbility' in config.ABILITY" @update:checked="toggleDetectAreaAbility" />
            <template v-if="config.ABILITY != null && 'DetectAreaAbility' in config.ABILITY">
                <span class="default-label">默认值</span>
                <a-switch v-model:checked="config.ABILITY.DetectAreaAbility" :checked-value="1" :un-checked-value="0" />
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
