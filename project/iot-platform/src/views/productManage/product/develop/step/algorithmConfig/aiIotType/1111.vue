<script setup>
import { watch } from 'vue'
import Schedule from '../components/schedule.vue'
import DetectArea from '../components/detectArea.vue'

defineProps({ disabled: { type: Boolean, default: false } })
const config = defineModel('config')

const fieldDefaults = {
    FishStatus: "0",
    WaterTemperatureStatus: "0",
    WaterQualityStatus: "0",
    Sensitive: "50",
    FishSpecies: "0",
    ShowUnit: "1",
}

function ensureDefaults() {
    if (!config.value || typeof config.value !== 'object') config.value = {}
}

watch(config, ensureDefaults, { immediate: true, deep: false })

function toggleDetectArea(on) {
    if (on) { config.value.DetectAreaStatus = "0"; config.value.DetectAreaList = [] }
    else { delete config.value.DetectAreaStatus; delete config.value.DetectAreaList }
}
function toggleFeedSchedule(on) {
    if (on) { config.value.FeedSchedule = [] } else { delete config.value.FeedSchedule }
}
function toggleField(key, on) {
    if (on) { config.value[key] = JSON.parse(JSON.stringify(fieldDefaults[key])) } else { delete config.value[key] }
}
</script>

<template>
    <a-form :label-col="{ flex: '160px' }" :disabled="disabled" class="algo-form">

        <!-- 鱼类检测 -->
        <a-form-item label="鱼类检测:">
            <span class="support-label">是否支持</span>
            <a-switch :checked="'FishStatus' in config" @update:checked="val => toggleField('FishStatus', val)" />
            <template v-if="'FishStatus' in config">
                <span class="default-label">默认值</span>
                <a-switch v-model:checked="config.FishStatus" checked-value="1" un-checked-value="0" />
            </template>
        </a-form-item>

        <!-- 水温检测 -->
        <a-form-item label="水温检测:">
            <span class="support-label">是否支持</span>
            <a-switch :checked="'WaterTemperatureStatus' in config" @update:checked="val => toggleField('WaterTemperatureStatus', val)" />
            <template v-if="'WaterTemperatureStatus' in config">
                <span class="default-label">默认值</span>
                <a-switch v-model:checked="config.WaterTemperatureStatus" checked-value="1" un-checked-value="0" />
            </template>
        </a-form-item>

        <!-- 水质检测 -->
        <a-form-item label="水质检测:">
            <span class="support-label">是否支持</span>
            <a-switch :checked="'WaterQualityStatus' in config" @update:checked="val => toggleField('WaterQualityStatus', val)" />
            <template v-if="'WaterQualityStatus' in config">
                <span class="default-label">默认值</span>
                <a-switch v-model:checked="config.WaterQualityStatus" checked-value="1" un-checked-value="0" />
            </template>
        </a-form-item>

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

        <!-- 鱼类种类 -->
        <a-form-item label="鱼类种类:">
            <span class="support-label">是否支持</span>
            <a-switch :checked="'FishSpecies' in config" @update:checked="val => toggleField('FishSpecies', val)" />
            <template v-if="'FishSpecies' in config">
                <span class="default-label">默认值</span>
                <a-radio-group v-model:value="config.FishSpecies">
                    <a-radio value="0">未知</a-radio>
                    <a-radio value="1">热水鱼</a-radio>
                    <a-radio value="2">冷水鱼</a-radio>
                </a-radio-group>
            </template>
        </a-form-item>

        <!-- App展示单位 -->
        <a-form-item label="App展示单位:">
            <span class="support-label">是否支持</span>
            <a-switch :checked="'ShowUnit' in config" @update:checked="val => toggleField('ShowUnit', val)" />
            <template v-if="'ShowUnit' in config">
                <span class="default-label">默认值</span>
                <a-radio-group v-model:value="config.ShowUnit">
                    <a-radio value="1">摄氏度 °C</a-radio>
                    <a-radio value="2">华氏度 °F</a-radio>
                </a-radio-group>
            </template>
        </a-form-item>

        <a-divider />

        <!-- 喂食定时 -->
        <a-form-item label="喂食定时:">
            <span class="support-label">是否支持</span>
            <a-switch :checked="'FeedSchedule' in config" @update:checked="toggleFeedSchedule" />
        </a-form-item>
        <template v-if="'FeedSchedule' in config">
            <div class="block-panel mb-18">
                <a-form-item label="默认值:">
                    <Schedule v-model="config.FeedSchedule" :disabled="disabled" />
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
.support-label { font-size: 13px; color: #666; margin-right: 6px; }
.default-label { font-size: 13px; color: #666; margin-left: 16px; margin-right: 6px; }
:deep(.algo-form .ant-form-item-label) { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
</style>
