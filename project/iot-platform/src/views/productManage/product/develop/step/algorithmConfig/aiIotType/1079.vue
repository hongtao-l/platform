<script setup>
import { watch } from 'vue'
import { mergeWithDefaults } from '@/utils/mergeWithDefaults'
import detectArea from '../components/detectArea.vue'
import schedule from '../components/schedule.vue'

defineProps({ disabled: { type: Boolean, default: false } })
const config = defineModel('config')

const defaultConfig = {
    "Status": "0",
    "Action": [
        { "AIIoTType": "1009", "Output": { "LoopCnt": "1", "CtrlType": "0", "SoundName": "" } },
        { "AIIoTType": "1030", "Output": { "CtrlType": "0", "Duration": "5" } }
    ],
    "ReletEvent": [
        { "EventID": "100001", "OpenFlag": "0" },
        { "EventID": "108300", "OpenFlag": "0" },
        { "EventID": "108600", "OpenFlag": "0" }
    ],
    "Schedule": [],
    "Sensitive": "50",
    "Interval": "30",
    "DetectAreaList": [],
    "DetectAreaStatus": "0"
}

const reletEventLabels = {
    "100001": "人形侦测",
    "108300": "车辆检测",
    "108600": "非机动车检测"
}

const ARRAY_KEYS = { ReletEvent: 'EventID', Action: 'AIIoTType' }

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
</script>

<template>
    <a-form :label-col="{ flex: '150px' }" :disabled="disabled">
        <a-form-item label="间隔时间 (秒):">
            <a-input v-model:value="config.Interval" class="w-240">
                <template #addonAfter>s</template>
            </a-input>
        </a-form-item>
        <a-form-item label="灵敏度:">
            <a-radio-group v-model:value="config.Sensitive">
                <a-radio value="25">低</a-radio>
                <a-radio value="50">中</a-radio>
                <a-radio value="75">高</a-radio>
            </a-radio-group>
        </a-form-item>

        <a-divider />

        <template v-if="config.Action?.[0]">
            <a-form-item label="声音报警 (1009):">
                <a-switch v-model:checked="config.Action[0].Output.CtrlType" checked-value="1" un-checked-value="0" />
            </a-form-item>
            <div v-if="config.Action[0].Output.CtrlType === '1'" class="block-panel mb-18">
                <a-form-item label="循环次数:">
                    <a-input v-model:value="config.Action[0].Output.LoopCnt" class="w-140" />
                </a-form-item>
                <a-form-item label="音频文件:">
                    <a-input v-model:value="config.Action[0].Output.SoundName" class="w-260" placeholder="例如: 1.mp3" />
                </a-form-item>
            </div>
        </template>

        <template v-if="config.Action?.[1]">
            <a-form-item label="设备报警灯 (1030):">
                <a-switch v-model:checked="config.Action[1].Output.CtrlType" checked-value="1" un-checked-value="0" />
            </a-form-item>
            <div v-if="config.Action[1].Output.CtrlType === '1'" class="block-panel mb-18">
                <a-form-item label="持续时长 (秒):">
                    <a-input v-model:value="config.Action[1].Output.Duration" class="w-180">
                        <template #addonAfter>s</template>
                    </a-input>
                </a-form-item>
            </div>
        </template>

        <a-divider />

        <a-form-item v-for="event in config.ReletEvent" :key="event.EventID"
            :label="reletEventLabels[event.EventID] + ' (' + event.EventID + '):'">
            <a-switch v-model:checked="event.OpenFlag" checked-value="1" un-checked-value="0" />
        </a-form-item>

        <a-divider />

        <a-form-item label="自定义区域:">
            <a-switch v-if="config.DetectAreaStatus" v-model:checked="config.DetectAreaStatus" checked-value="1" un-checked-value="0" />
        </a-form-item>

        <template v-if="config.DetectAreaStatus === '1'">
            <a-form-item label="区域配置:">
                <detectArea v-model="config.DetectAreaList" :disabled="disabled" />
            </a-form-item>
        </template>

        <a-divider />

        <a-form-item label="定时设置:">
            <schedule v-model="config.Schedule" :disabled="disabled" />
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

.area-item {
    border: 1px solid #e4e7ed;
    border-radius: 4px;
    padding: 12px;
    background: #fafafa;
}
</style>
