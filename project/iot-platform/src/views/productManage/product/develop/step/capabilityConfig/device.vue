<template>
    <div class="flex flex-col device-config-container">
        <a-spin :spinning="loading">
            <!-- 设备能力配置（平铺列表） -->
            <div class="config-section">
                <a-divider title-placement="start">
                    <SettingOutlined />
                    <span class="section-title">能力项配置</span>
                </a-divider>
                <a-alert type="warning" :closable="false" class="mb-16"
                    title="此处配置会影响 APP 功能点的展示，以及部分属性的默认值下发。" />
                <a-form :disabled="disabled">
                    <a-table
                        class="cap-config-table"
                        :data-source="configRows"
                        :columns="columns"
                        :pagination="false"
                        row-key="key"
                        bordered
                        size="small"
                        :scroll="{ x: 760 }"
                    >
                        <template #bodyCell="{ column, record }">
                            <template v-if="column.key === 'name'">
                                <span class="cap-name">{{ record.name }}</span>
                            </template>
                            <template v-else-if="column.key === 'control'">
                                <!-- 存储设置 -->
                                <a-radio-group v-if="record.key === 'RecordFullAbility'"
                                    v-model:value="deviceConfig.RecordFullAbility" :options="optEnable" />
                                <a-radio-group v-else-if="record.key === 'RecordFull'" v-model:value="deviceConfig.RecordFull"
                                    :options="optCloseOpen" />

                                <!-- 3. 电池设置 -->
                                <a-radio-group v-else-if="record.key === 'BatteryAbility'" v-model:value="deviceConfig.BatteryAbility"
                                    :options="optHas" />
                                <a-radio-group v-else-if="record.key === 'ShowPowerInChargeAbility'"
                                    v-model:value="deviceConfig.ShowPowerInChargeAbility" :options="optSupport" />

                                <!-- 5. 唤醒能力 -->
                                <a-radio-group v-else-if="record.key === 'AwakeAbility'" v-model:value="deviceConfig.AwakeAbility"
                                    :options="optAwake" />

                                <!-- 6. 指示灯 -->
                                <a-radio-group v-else-if="record.key === 'IndicatorLightAbility'"
                                    v-model:value="deviceConfig.IndicatorLightAbility" :options="optHas" />

                                <!-- 报警录制 -->
                                <a-radio-group v-else-if="record.key === 'AlarmRecordSwitch'"
                                    v-model:value="deviceConfig.AlarmRecordSwitch" :options="optCloseOpen" />
                                <a-input-number v-else-if="record.key === 'AlarmRecordDuration'"
                                    v-model:value="deviceConfig.AlarmRecordDuration" :precision="0" :min="1" :max="60"
                                    style="width: 160px" />

                                <!-- 7. 红外灯 -->
                                <a-radio-group v-else-if="record.key === 'IrcutType'" v-model:value="deviceConfig.IrcutType"
                                    :options="optIrcutType" />
                                <a-radio-group v-else-if="record.key === 'IrcutOpenFlag'" v-model:value="deviceConfig.IrcutOpenFlag"
                                    :options="optYesNo" />

                                <!-- 8. 喇叭配置 -->
                                <a-radio-group v-else-if="record.key === 'VoicePlayAbility'"
                                    v-model:value="deviceConfig.VoicePlayAbility" :options="optYesNo" />
                                <a-radio-group v-else-if="record.key === 'SpeakerSetVolumeAbility'"
                                    v-model:value="speakerConfig.SetVolumeAbility" :options="optSupport" />
                                <a-radio-group v-else-if="record.key === 'SpeakerRingToneAbility'"
                                    v-model:value="speakerConfig.RingToneAbility" :options="optSupport" />

                                <!-- 三.1 麦克风 -->
                                <a-radio-group v-else-if="record.key === 'MicVolume'" v-model:value="micVolumeAbility"
                                    :options="optSupport" />
                            </template>
                        </template>
                    </a-table>
                </a-form>
            </div>
            <!-- 能力配置组件 -->
            <bindAbility :disabled="disabled" v-model:form="form" v-model:standard-table="standardTable"
                v-model:custom-table="customTable" :product-info="productInfo" @refresh="refreshAbilityList" />
        </a-spin>
    </div>
</template>

<script setup>
import bindAbility from './bindAbility.vue'
import { watch, watchEffect, ref, computed, inject } from 'vue'
import { App } from 'antdv-next'
import { SettingOutlined } from '@antdv-next/icons'
import dayjs from 'dayjs'

const { message } = App.useApp()

const configType = 1 // 设备能力
const configTypeMic = 3 // 麦克风配置
const configTypeSpeaker = 5 // 喇叭配置

// 注入全局 productDevelop（禁用状态 + API 适配层）
const productDevelopCtx = inject('productDevelop', { disabled: ref(false), ready: ref(false) })
const disabled = productDevelopCtx.disabled
const { saveProductDevelopConfigAPI, getProductDevelopConfigAPI, ready } = productDevelopCtx
const { productInfo = {} } = defineProps(["productInfo"])

// 「网络信息」Tab 共享的网络字段（随 DeviceInfo 一起加载/保存）
const networkConfigCtx = inject('capabilityNetworkConfig', null)

// ===== 配置项选项 =====
const optYesNo = [
    { label: '是', value: 1 },
    { label: '否', value: 0 },
]
const optHas = [
    { label: '有', value: 1 },
    { label: '无', value: 0 },
]
const optSupport = [
    { label: '支持', value: 1 },
    { label: '不支持', value: 0 },
]
const optAwake = [
    { label: '不支持', value: 0 },
    { label: '本地唤醒', value: 1 },
    { label: '远程唤醒', value: 2 },
    { label: '本地和远程', value: 3 },
]
const optIrcutType = [
    { label: '自动', value: 1 },
    { label: '手动+自动', value: 2 },
    { label: '手动', value: 3 },
]
const optEnable = [
    { label: '不启用', value: 0 },
    { label: '启用', value: 1 },
]
const optCloseOpen = [
    { label: '关闭', value: 0 },
    { label: '开启', value: 1 },
]

// 平铺列表列定义：能力项 / 配置
const columns = [
    { title: '能力项', dataIndex: 'name', key: 'name', width: 300 },
    { title: '配置', key: 'control', width: 380 },
]

// 设备能力配置数据结构（保留全部字段以兼容下发；界面只展示当前配置项）
const deviceConfig = ref({
    // 联网 / 配网相关（在「网络信息」Tab 配置，随 DeviceInfo 一起保存）
    SupportConfigNetMode: [],
    SupportNetAccessMode: [],
    DualFrequencyAbility: 0,
    isSupportHotspotPasswordSet: 0,
    PriorConfigNetMode: null,

    // 喇叭（是否有喇叭，0: 否，1: 是）
    VoicePlayAbility: 0,

    // 存储设置（界面不配置，保留字段以兼容旧数据）
    StreamID: 0,
    RecordFullAbility: 0,
    RecordFull: 0,
    RecordAbility: 0,
    SupportFileSystem: [],
    StorageInfoDisplayMode: 1,
    RecordSoundSwitch: 0,
    TimerRecordSchedule: [{
        Enable: 1,
        StartTime: "00:00:00",
        EndTime: "23:59:59",
        Week: [1, 2, 4, 8, 16, 32, 64]
    }],

    // 3. 电池设置
    BatteryAbility: 0,
    ShowPowerInChargeAbility: 0,

    // 工作模式（界面不配置，保留字段以兼容旧数据）
    SwitchWorkModeAbility: 0,
    SupportWorkMode: [],
    WorkMode: 1,
    WorkModeSwitchType: 1,

    // 5. 唤醒能力
    AwakeAbility: 0,

    // OTA（界面不配置，保留字段以兼容旧数据）
    OtaAbility: 0,

    // 6. 指示灯
    IndicatorLightAbility: 0,
    IndicatorLightSwitch: 0,

    // 报警录制（界面不配置，保留字段以兼容旧数据）
    AlarmRecordSwitch: 0,
    AlarmRecordDuration: 30,

    // 7. 红外灯
    IrcutOpenFlag: 0,
    IrcutType: 0,
})

// 喇叭配置（SpeakerInfo）
const speakerConfig = ref({
    SupportDecType: [],
    SetVolumeAbility: 0,
    Volume: 0,
    RingToneAbility: 0,
    Depth: 16,
    SampleRate: 8000,
    Channel: 1,
})

// 麦克风配置（MicphoneInfo，界面只配置 SetVolumeAbility 项）
const micConfig = ref({
    MicList: [],
})

function createDefaultMic() {
    return {
        MicID: 0,
        SetVolumeAbility: 0,
        MicStatus: 0,
        Volume: 0,
        SampleRate: 8000,
        Channel: 1,
        Depth: 16,
        StreamList: [],
    }
}

// 麦克风音量调节能力：同步到 MicList 中每个麦克风
const micVolumeAbility = computed({
    get() {
        const first = micConfig.value.MicList?.[0]
        return Number(first?.SetVolumeAbility) === 1 ? 1 : 0
    },
    set(val) {
        if (!Array.isArray(micConfig.value.MicList)) micConfig.value.MicList = []
        if (micConfig.value.MicList.length === 0) {
            micConfig.value.MicList.push(createDefaultMic())
        }
        micConfig.value.MicList.forEach(mic => { mic.SetVolumeAbility = val })
    }
})

// 设备能力 + 喇叭 + 麦克风 平铺配置行
// 联动项：依赖的前置项选中后才展示对应配置行（不置灰）
const configRows = computed(() => {
    const rows = [
        { key: 'RecordFullAbility', group: '存储设置', name: '启用定时录像', externalField: 'Prop.RecordFullAbility', ecoField: 'DeviceInfo.RecordFullAbility' },
    ]
    if (Number(deviceConfig.value.RecordFullAbility) === 1) {
        rows.push({ key: 'RecordFull', group: '存储设置', name: '定时录像开关', externalField: 'Prop.RecordFull', ecoField: 'DeviceInfo.RecordFull' })
    }
    rows.push({ key: 'BatteryAbility', group: '3. 电池设置', name: '是否有电池', externalField: 'Prop.EnergyType', ecoField: 'DeviceInfo.BatteryAbility' })
    if (Number(deviceConfig.value.BatteryAbility) === 1) {
        rows.push({ key: 'ShowPowerInChargeAbility', group: '3. 电池设置', name: '充电状态显示电量能力', externalField: 'Prop.SupplyShowPowerAbility', ecoField: 'DeviceInfo.ShowPowerInChargeAbility' })
    }
    rows.push(
        { key: 'AwakeAbility', group: '5. 唤醒能力', name: '是否支持唤醒', externalField: 'Prop.AwakeAbility', ecoField: 'DeviceInfo.AwakeAbility' },
        { key: 'IndicatorLightAbility', group: '6. 指示灯', name: '是否有状态指示灯', externalField: 'Prop.StatusLampAbility', ecoField: 'DeviceInfo.IndicatorLightAbility' },
        { key: 'AlarmRecordSwitch', group: '报警录制', name: '是否打开报警录制', externalField: 'Prop.AlarmRecordSwitch', ecoField: 'DeviceInfo.AlarmRecordSwitch' },
    )
    if (Number(deviceConfig.value.AlarmRecordSwitch) === 1) {
        rows.push({ key: 'AlarmRecordDuration', group: '报警录制', name: '默认报警录制时长（秒）', externalField: 'Prop.AlarmRecordDuration', ecoField: 'DeviceInfo.AlarmRecordDuration' })
    }
    rows.push({
        key: 'IrcutOpenFlag', group: '7. 红外灯', name: '是否支持红外灯', externalField: 'SupportFlag', ecoField: 'DeviceInfo.IrcutOpenFlag'
    })
    if (Number(deviceConfig.value.IrcutOpenFlag) === 1) {
        rows.push({ key: 'IrcutType', group: '7. 红外灯', name: '红外切换模式', externalField: 'Prop.IrcutType', ecoField: 'DeviceInfo.IrcutType' })
    }
    rows.push({
        key: 'VoicePlayAbility', group: '8. 喇叭配置', name: '是否有喇叭', externalField: 'Prop.VoicePlayAbility', ecoField: 'DeviceInfo.VoicePlayAbility'
    })
    if (Number(deviceConfig.value.VoicePlayAbility) === 1) {
        rows.push(
            { key: 'SpeakerSetVolumeAbility', group: '8. 喇叭配置', name: '扬声器音量调节', externalField: 'Prop.VolumeSetAbility', ecoField: 'SpeakerInfo.SetVolumeAbility' },
            { key: 'SpeakerRingToneAbility', group: '8. 喇叭配置', name: '自定义铃声', externalField: 'Prop.RingToneSetAbility', ecoField: 'SpeakerInfo.RingToneAbility' },
        )
    }
    rows.push(
        { key: 'MicVolume', group: '三.1 麦克风', name: '麦克风音量调节', externalField: 'Buss.Volumn', ecoField: 'MicphoneInfo.MicList[].SetVolumeAbility' },
    )
    return rows
})

const loading = ref(false)

// 路由和状态
const form = defineModel("form", { default: () => ({}) })

// 标准能力和自定义能力的已选项绑定
const standardTable = ref({ optional: [], selected: [] })
const customTable = ref({ optional: [], selected: [] })

// 保留喇叭 / 麦克风原有已选能力项，保存时原样回传，避免丢失
let speakerSelectedCapabilities = []
let micSelectedCapabilities = []

watchEffect(() => {
    form.value.standardAbilities = standardTable.value.selected
    form.value.customAbilities = customTable.value.selected
    form.value.capabilitySelectedList = [
        ...standardTable.value.selected,
        ...customTable.value.selected,
    ]

    // 无电池能力，则显示电量能力重置
    if (deviceConfig.value.BatteryAbility === 0) {
        deviceConfig.value.ShowPowerInChargeAbility = 0
    }
    // 无指示灯能力，强制关闭指示灯开关
    if (deviceConfig.value.IndicatorLightAbility === 0) {
        deviceConfig.value.IndicatorLightSwitch = 0
    }
})

const isInitialLoad = ref(true)

function applyDeviceConfig(result) {
    if (!result || result.code !== 0 || !result.data) return
    const capabilityConfigs = result.data.capabilityConfigs || []
    if (capabilityConfigs.length > 0) {
        if (isInitialLoad.value) {
            standardTable.value = capabilityConfigs[0].standard || { optional: [], selected: [] }
            customTable.value = capabilityConfigs[0].custom || { optional: [], selected: [] }
            isInitialLoad.value = false
        } else {
            standardTable.value.optional = capabilityConfigs[0].standard?.optional || []
            customTable.value.optional = capabilityConfigs[0].custom?.optional || []
        }
    }
    if (result.data.configJson && result.data.configJson.length > 10) {
        try {
            const parsed = JSON.parse(result.data.configJson)
            if (parsed.DeviceInfo) {
                Object.assign(deviceConfig.value, parsed.DeviceInfo)

                // 兼容旧数据：旧版对讲方式的 1/2 统一按「有喇叭」处理
                if (Number(deviceConfig.value.VoicePlayAbility) > 1) {
                    deviceConfig.value.VoicePlayAbility = 1
                }

                // 同步网络信息字段到「网络信息」Tab
                if (networkConfigCtx) {
                    const info = parsed.DeviceInfo
                    networkConfigCtx.SupportNetAccessMode = Array.isArray(info.SupportNetAccessMode) ? [...info.SupportNetAccessMode].map(Number) : []
                    networkConfigCtx.DualFrequencyAbility = Number(info.DualFrequencyAbility) || 0
                    networkConfigCtx.SupportConfigNetMode = Array.isArray(info.SupportConfigNetMode) ? [...info.SupportConfigNetMode].map(Number) : []
                    networkConfigCtx.isSupportHotspotPasswordSet = Number(info.isSupportHotspotPasswordSet) || 0
                    networkConfigCtx.PriorConfigNetMode =
                        info.PriorConfigNetMode === null || info.PriorConfigNetMode === undefined || info.PriorConfigNetMode === ''
                            ? null
                            : Number(info.PriorConfigNetMode)
                }

                // 处理 TimerRecordSchedule 中的 Week，将整数转换回数组
                if (deviceConfig.value.TimerRecordSchedule && Array.isArray(deviceConfig.value.TimerRecordSchedule)) {
                    deviceConfig.value.TimerRecordSchedule.forEach(schedule => {
                        if (typeof schedule.Week === 'number') {
                            const weekArray = []
                            const weekValues = [1, 2, 4, 8, 16, 32, 64]
                            weekValues.forEach(value => {
                                if (schedule.Week & value) weekArray.push(value)
                            })
                            schedule.Week = weekArray
                        }
                        if (typeof schedule.StartTime === 'number') {
                            schedule.StartTime = dayjs().startOf('day').add(schedule.StartTime, 'second').format('HH:mm:ss')
                        }
                        if (typeof schedule.EndTime === 'number') {
                            schedule.EndTime = dayjs().startOf('day').add(schedule.EndTime, 'second').format('HH:mm:ss')
                        }
                    })
                }
            }
        } catch (e) {
            console.log(e, '回显数据时候的错误')
        }
    }
}

function applySpeakerConfig(result) {
    if (!result || result.code !== 0 || !result.data) return
    if (Array.isArray(result.data.capabilitySelectedList)) {
        speakerSelectedCapabilities = result.data.capabilitySelectedList
    }
    const raw = result.data.configJson
    if (raw && String(raw).trim() !== '') {
        try {
            const parsed = JSON.parse(raw)
            const info = parsed.SpeakerInfo || parsed
            speakerConfig.value = { ...speakerConfig.value, ...info }
            // 兼容旧数据：存在喇叭配置 → 视为有喇叭
            if (Number(deviceConfig.value.VoicePlayAbility) !== 1) {
                deviceConfig.value.VoicePlayAbility = 1
            }
        } catch (e) { /* ignore */ }
    }
}

function applyMicConfig(result) {
    if (!result || result.code !== 0 || !result.data) return
    if (Array.isArray(result.data.capabilitySelectedList)) {
        micSelectedCapabilities = result.data.capabilitySelectedList
    }
    const raw = result.data.configJson
    if (raw && String(raw).trim() !== '') {
        try {
            const parsed = JSON.parse(raw)
            const info = parsed.MicphoneInfo || parsed
            if (info && Array.isArray(info.MicList)) {
                micConfig.value = {
                    ...micConfig.value,
                    ...info,
                    MicList: info.MicList.map(mic => ({ ...mic })),
                }
            }
        } catch (e) { /* ignore */ }
    }
}

// 获取配置数据（设备能力 + 喇叭 + 麦克风）
async function loadConfig() {
    try {
        loading.value = true
        const [deviceRes, speakerRes, micRes] = await Promise.all([
            getProductDevelopConfigAPI(configType),
            getProductDevelopConfigAPI(configTypeSpeaker).catch(() => null),
            getProductDevelopConfigAPI(configTypeMic).catch(() => null),
        ])
        applyDeviceConfig(deviceRes)
        applySpeakerConfig(speakerRes)
        applyMicConfig(micRes)
    } catch (error) {
        console.log(error)
    } finally {
        loading.value = false
    }
}

// 刷新能力列表（新增自定义能力后调用）
async function refreshAbilityList() {
    try {
        const result = await getProductDevelopConfigAPI(configType)
        if (result.code === 0 && result.data) {
            const capabilityConfigs = result.data.capabilityConfigs || []
            if (capabilityConfigs.length > 0) {
                const newStandard = capabilityConfigs[0].standard || { optional: [], selected: [] }
                const newCustom = capabilityConfigs[0].custom || { optional: [], selected: [] }

                standardTable.value.optional = newStandard.optional || []
                customTable.value.optional = newCustom.optional || []

                const mergeSelected = (current, backend) => {
                    const map = new Map()
                    current.forEach(item => map.set(item.capabilityId, item))
                    backend.forEach(item => {
                        if (!map.has(item.capabilityId)) map.set(item.capabilityId, item)
                    })
                    return Array.from(map.values())
                }

                standardTable.value.selected = mergeSelected(standardTable.value.selected, newStandard.selected || [])
                customTable.value.selected = mergeSelected(customTable.value.selected, newCustom.selected || [])
            }
        }
    } catch (error) {
        console.log(error)
    }
}

async function saveConfig() {
    if (loading.value || disabled.value) return
    loading.value = true
    try {
        // ===== 1. 设备能力（configType=1）=====
        const configToSave = JSON.parse(JSON.stringify(deviceConfig.value))
        // 合并「网络信息」Tab 的配置
        if (networkConfigCtx) {
            Object.assign(configToSave, {
                SupportNetAccessMode: [...(networkConfigCtx.SupportNetAccessMode || [])],
                DualFrequencyAbility: Number(networkConfigCtx.DualFrequencyAbility) || 0,
                SupportConfigNetMode: [...(networkConfigCtx.SupportConfigNetMode || [])],
                isSupportHotspotPasswordSet: Number(networkConfigCtx.isSupportHotspotPasswordSet) || 0,
                PriorConfigNetMode: networkConfigCtx.PriorConfigNetMode === undefined ? null : networkConfigCtx.PriorConfigNetMode,
            })
        }
        if (configToSave.RecordFullAbility !== 1) {
            delete configToSave.RecordFull
        }
        if (configToSave.TimerRecordSchedule && Array.isArray(configToSave.TimerRecordSchedule)) {
            configToSave.TimerRecordSchedule.forEach(schedule => {
                if (Array.isArray(schedule.Week)) {
                    schedule.Week = schedule.Week.reduce((sum, value) => sum + value, 0)
                }
                if (schedule.StartTime) {
                    const time = dayjs(`2000-01-01 ${schedule.StartTime}`)
                    const midnight = dayjs('2000-01-01 00:00:00')
                    schedule.StartTime = time.diff(midnight, 'second')
                }
                if (schedule.EndTime) {
                    const time = dayjs(`2000-01-01 ${schedule.EndTime}`)
                    const midnight = dayjs('2000-01-01 00:00:00')
                    schedule.EndTime = time.diff(midnight, 'second')
                }
            })
        }

        const deviceSubmit = {
            configType,
            configJson: JSON.stringify({
                DeviceInfo: {
                    "CloudRecordType": 1,
                    "CloudRecordEnable": 0,
                    "CloudStorageDays": 30,
                    "CloudRecordQuality": 0,
                    "CloudAlarmMaxRecordDuration": 30,
                    "CloudRecordSchedule": [{
                        "Enable": 0,
                        "StartTime": 1,
                        "EndTime": 86400,
                        "Week": 127,
                    }],
                    ...configToSave,
                    "DeviceSwitch": 1,
                    ProductCategory: Number(productInfo.categoryId) || 0,
                    ProductType: Number(productInfo.productType) || 0,
                    DevModel: productInfo.productModel,
                    Events: undefined,
                    Properties: undefined,
                    Services: undefined,
                }
            }),
            capabilitySelectedList: [
                ...(standardTable.value.selected || []),
                ...(customTable.value.selected || [])
            ]
        }
        const deviceRes = await saveProductDevelopConfigAPI(deviceSubmit)
        if (deviceRes?.code !== 0) {
            message.error(deviceRes?.message || '设备配置保存失败')
            return
        }

        // ===== 2. 喇叭配置（configType=5）=====
        const hasHorn = Number(deviceConfig.value.VoicePlayAbility) === 1
        const speakerRes = await saveProductDevelopConfigAPI({
            configType: configTypeSpeaker,
            configJson: hasHorn ? JSON.stringify({ SpeakerInfo: { ...speakerConfig.value } }) : '',
            capabilitySelectedList: speakerSelectedCapabilities,
        })
        if (speakerRes?.code !== 0) {
            message.error(speakerRes?.message || '喇叭配置保存失败')
            return
        }

        // ===== 3. 麦克风配置（configType=3）=====
        const micListToSave = (micConfig.value.MicList || []).map((mic, index) => ({
            ...mic,
            MicID: index,
            StreamList: (mic.StreamList || []).map((stream, idx) => ({ ...stream, StreamID: idx })),
        }))
        if (micListToSave.length === 0) {
            micListToSave.push({ ...createDefaultMic(), SetVolumeAbility: micVolumeAbility.value })
        } else {
            micListToSave.forEach(mic => { mic.SetVolumeAbility = micVolumeAbility.value })
        }
        const micRes = await saveProductDevelopConfigAPI({
            configType: configTypeMic,
            configJson: JSON.stringify({
                MicphoneInfo: { ...micConfig.value, MicList: micListToSave },
            }),
            capabilitySelectedList: micSelectedCapabilities,
        })
        if (micRes?.code !== 0) {
            message.error(micRes?.message || '麦克风配置保存失败')
        }
    } catch (error) {
        console.log(error)
        message.error('保存失败，请重试')
    } finally {
        loading.value = false
    }
}

// 监听 ready 变化，数据就绪后加载配置
watch(ready, (val) => {
    if (val) {
        isInitialLoad.value = true
        loadConfig()
    }
}, { immediate: true })

// 对外暴露保存函数（按钮 DOM 已删除，由壳组件 ref 统一调用）
defineExpose({ saveConfig })
</script>

<style lang="scss" scoped>
.device-config-container {
    position: relative;
    width: 100%;
}

.config-section {
    margin-bottom: 16px;
    padding: 16px;
    background: #fafbfc;
    border-radius: 8px;
    border: 1px solid #e4e7ed;
}

.section-title {
    font-weight: 600;
    color: #303133;
    margin-left: 8px;
}

.cap-config-table :deep(.ant-table-thead > tr > th) {
    font-weight: 600;
    color: #475569;
    background: #f8fafc;
}

.group-cell {
    font-size: 12px;
    font-weight: 600;
    color: #0f172a;
    white-space: nowrap;
}

.cap-name {
    font-size: 13px;
    color: #1e293b;
}

.field-code {
    font-size: 12px;
    color: #0369a1;
    word-break: break-all;
}
</style>
