<script setup>
import { watch } from 'vue'
import Schedule from '../components/schedule.vue'
import DetectArea from '../components/detectArea.vue'

defineProps({ disabled: { type: Boolean, default: false } })
const config = defineModel('config')

const fieldDefaults = {
    Sensitive: "50",
    ABILITY: { "DetectAreaAbility": "0" },
}

function ensureDefaults() {
    if (!config.value || typeof config.value !== 'object') {
        config.value = {}
        return
    }
    // 直接在对象上修复，不替换整个 config.value（避免触发 watch 无限循环）
    const c = config.value
    if ('ABILITY' in c && (c.ABILITY === null || typeof c.ABILITY !== 'object')) {
        c.ABILITY = { DetectAreaAbility: "0" }
    }
}

watch(config, ensureDefaults, { immediate: true, deep: false })

function toggleMode(on) {
    if (on) {
        config.value = { ...config.value, Mode: "1", Confidence: "3" }
    } else {
        const c = { ...config.value }
        delete c.Mode
        delete c.Confidence
        config.value = c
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
</script>

<template>
    <a-form :label-col="{ flex: '160px' }" :disabled="disabled" class="algo-form">

        <!-- 人脸抓拍模式 -->
        <a-form-item label="人脸抓拍模式:">
            <span class="support-label">是否支持</span>
            <a-switch :checked="'Mode' in config" @update:checked="toggleMode" />
        </a-form-item>
        <template v-if="'Mode' in config">
            <div class="block-panel mb-18">
                <a-form-item label="默认值:">
                    <a-radio-group v-model:value="config.Mode">
                        <a-radio value="1">质量</a-radio>
                        <a-radio value="2">快速</a-radio>
                    </a-radio-group>
                </a-form-item>
                <template v-if="config.Mode === '1'">
                    <a-form-item label="置信度:">
                        <a-input v-model:value="config.Confidence" class="w-200" />
                        <span class="ml-12 text-gray-400 text-12">设置值范围：1 ~ 5</span>
                    </a-form-item>
                </template>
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

        <!-- 离岗侦测能力开关 -->
        <a-form-item label="离岗侦测能力开关:">
            <span class="support-label">是否支持</span>
            <a-switch :checked="'ABILITY' in config && config.ABILITY != null" @update:checked="val => toggleField('ABILITY', val)" />
            <template v-if="'ABILITY' in config && config.ABILITY != null">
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
