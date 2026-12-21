<template>
    <div class="flex flex-col device-config-container">
        <a-spin :spinning="loading">
        <!-- 顶部操作按钮 -->
        <div v-if="showNextButton" class="mb-16 pb-6 flex justify-center items-center gap-4">
            <a-button class="w-160" disabled><template #icon><ArrowLeftOutlined /></template>上一步</a-button>
            <a-button class="w-160" @click="emit('next', '1')"><template #icon><ArrowRightOutlined /></template>跳过</a-button>
            <a-button type="primary" v-if="!disabled" class="w-160" @click="saveConfig"
                :loading="loading">
                <template #icon><SaveOutlined /></template>
                {{ loading ? '保存中...' : '保存,下一步' }}
            </a-button>
        </div>

        <!-- 设备配置主表单 -->
        <div class="config-section">
            <a-divider title-placement="start">
                <SettingOutlined />
                <span class="section-title">配置选项</span>
            </a-divider>

            <!-- 配置内容区域 -->
            <div class="config-content">
                <a-segmented class="device-menu min-h-180 min-w-120" v-model:value="currentMenu" orientation="vertical"
                    :options="deviceOption" size="middle" />

                <div class="config-main">
                    <div class="config-scrollbar" style="height: 500px; overflow-y: auto">
                        <div class="config-form-container">
                            <a-form :label-col="{ flex: '180px' }" class="config-form" :model="deviceConfig" :disabled="disabled">
                                <!-- 这里可以根据currentMenu显示不同的配置内容 -->
                                <template v-if="currentMenu === 10">
                                    <NetworkConf v-model:form="deviceConfig" />
                                </template>
                                <template v-if="currentMenu === 1">
                                    <a-form-item label="支持对讲方式">
                                        <a-radio-group v-model:value="deviceConfig.VoicePlayAbility"
                                            :options="[
                                                { label: '不支持对讲', value: 0 },
                                                { label: '半双工', value: 1 },
                                                { label: '全双工', value: 2 },
                                            ]" />
                                    </a-form-item>
                                </template>

                                <template v-if="currentMenu === 2">
                                    <a-form-item label="存储码流">
                                        <a-select v-model:value="deviceConfig.StreamID" class="w-160"
                                            :options="[
                                                { value: 0, label: '主码流(码流ID: 0)' },
                                                { value: 1, label: '子码流(码流ID: 1)' },
                                                { value: 2, label: '次码流(码流ID: 2)' },
                                            ]" />
                                    </a-form-item>
                                    <a-form-item label="启用定时录像">
                                        <a-radio-group v-model:value="deviceConfig.RecordFullAbility"
                                            :options="[
                                                { label: '不启用', value: 0 },
                                                { label: '启用', value: 1 },
                                            ]" />
                                    </a-form-item>
                                    <a-form-item label="定时录像开关" v-if="deviceConfig.RecordFullAbility === 1">
                                        <a-radio-group v-model:value="deviceConfig.RecordFull"
                                            :options="[
                                                { label: '关闭', value: 0 },
                                                { label: '开启', value: 1 },
                                            ]" />
                                    </a-form-item>
                                    <!-- 以下存储设置配置项暂时隐藏，保留代码便于后续放开
                                    <a-form-item label="存储方式">
                                        <a-radio-group v-model:value="deviceConfig.RecordAbility">
                                            <a-radio :value="0">不支持</a-radio>
                                            <a-radio :value="1">TF卡存储</a-radio>
                                            <a-radio :value="2">磁盘存储</a-radio>
                                        </a-radio-group>
                                    </a-form-item>
                                    <a-form-item label="文件系统" v-if="deviceConfig.RecordAbility !== 0">
                                        <a-checkbox-group v-model:value="deviceConfig.SupportFileSystem">
                                            <a-checkbox :value="1">fat32</a-checkbox>
                                            <a-checkbox :value="0">exfat</a-checkbox>
                                        </a-checkbox-group>
                                    </a-form-item>
                                    <a-form-item label="内存显示方式" v-if="deviceConfig.RecordAbility !== 0">
                                        <a-radio-group v-model:value="deviceConfig.StorageInfoDisplayMode">
                                            <a-radio :value="0">显示容量</a-radio>
                                            <a-radio :value="1">显示剩余比例</a-radio>
                                        </a-radio-group>
                                    </a-form-item>
                                    <a-form-item label="是否录制声音" v-if="deviceConfig.RecordAbility !== 0">
                                        <a-radio-group v-model:value="deviceConfig.RecordSoundSwitch">
                                            <a-radio :value="1">是</a-radio>
                                            <a-radio :value="0">否</a-radio>
                                        </a-radio-group>
                                    </a-form-item>
                                    <a-form-item label="常规录制方式">
                                        <a-radio-group v-model:value="deviceConfig.TimerRecordSchedule[0].Enable">
                                            <a-radio :value="1">定时录制</a-radio>
                                            <a-radio :value="0">不录制</a-radio>
                                        </a-radio-group>
                                    </a-form-item>

                                    <a-row :gutter="20" v-if="deviceConfig.TimerRecordSchedule[0].Enable === 1">
                                        <a-col :span="12">
                                            <a-form-item label="开始时间">
                                                <a-time-picker v-model:value="deviceConfig.TimerRecordSchedule[0].StartTime"
                                                    placeholder="选择开始时间" format="HH:mm:ss" style="width: 100%" />
                                            </a-form-item>
                                        </a-col>
                                        <a-col :span="12">
                                            <a-form-item label="结束时间">
                                                <a-time-picker v-model:value="deviceConfig.TimerRecordSchedule[0].EndTime"
                                                    placeholder="选择结束时间" format="HH:mm:ss" style="width: 100%" />
                                            </a-form-item>
                                        </a-col>
                                    </a-row>

                                    <a-form-item label="重复" v-if="deviceConfig.TimerRecordSchedule[0].Enable === 1">
                                        <a-checkbox-group v-model:value="deviceConfig.TimerRecordSchedule[0].Week">
                                            <a-checkbox :value="1">周一</a-checkbox>
                                            <a-checkbox :value="2">周二</a-checkbox>
                                            <a-checkbox :value="4">周三</a-checkbox>
                                            <a-checkbox :value="8">周四</a-checkbox>
                                            <a-checkbox :value="16">周五</a-checkbox>
                                            <a-checkbox :value="32">周六</a-checkbox>
                                            <a-checkbox :value="64">周日</a-checkbox>
                                        </a-checkbox-group>
                                    </a-form-item>
                                    -->
                                </template>
                                <template v-if="currentMenu === 3">
                                    <a-form-item label="是否有电池">
                                        <a-radio-group v-model:value="deviceConfig.BatteryAbility"
                                            :options="[
                                                { label: '有', value: 1 },
                                                { label: '无', value: 0 },
                                            ]" />
                                    </a-form-item>
                                    <a-form-item label="充电状态显示电量" v-if="deviceConfig.BatteryAbility === 1">
                                        <a-radio-group v-model:value="deviceConfig.ShowPowerInChargeAbility"
                                            :options="[
                                                { label: '支持', value: 1 },
                                                { label: '不支持', value: 0 },
                                            ]" />
                                    </a-form-item>
                                </template>
                                <template v-if="currentMenu === 4">
                                    <a-form-item label="是否支持切换工作模式">
                                        <a-radio-group v-model:value="deviceConfig.SwitchWorkModeAbility"
                                            :options="[
                                                { label: '支持', value: 1 },
                                                { label: '不支持', value: 0 },
                                            ]" />
                                    </a-form-item>
                                    <a-form-item label="支持的工作模式" v-if="deviceConfig.SwitchWorkModeAbility === 1">
                                        <a-checkbox-group v-model:value="deviceConfig.SupportWorkMode"
                                            :options="[
                                                { label: '常驻', value: 1 },
                                                { label: '低功耗', value: 2 },
                                                { label: '超低功耗', value: 3 },
                                                { label: 'AOV', value: 4 },
                                            ]" />
                                    </a-form-item>
                                    <a-form-item label="默认工作模式" v-if="deviceConfig.SwitchWorkModeAbility === 1">
                                        <a-select v-model:value="deviceConfig.WorkMode"
                                            :options="deviceConfig.SupportWorkMode.map(item => ({ label: getWorkModeLabel(item), value: item }))" />
                                    </a-form-item>
                                    <a-form-item label="默认切换方式" v-if="deviceConfig.SwitchWorkModeAbility === 1">
                                        <a-radio-group v-model:value="deviceConfig.WorkModeSwitchType"
                                            :options="[
                                                { label: '按电量', value: 0 },
                                                { label: '指定模式', value: 1 },
                                                { label: '定时切换', value: 2 },
                                            ]" />
                                    </a-form-item>
                                </template>
                                <template v-if="currentMenu === 5">
                                    <a-form-item label="是否支持唤醒">
                                        <a-radio-group v-model:value="deviceConfig.AwakeAbility"
                                            :options="[
                                                { label: '不支持', value: 0 },
                                                { label: '本地唤醒', value: 1 },
                                                { label: '远程唤醒', value: 2 },
                                                { label: '本地和远程', value: 3 },
                                            ]" />
                                    </a-form-item>

                                </template>
                                <template v-if="currentMenu === 6">
                                    <a-form-item label="是否支持远程OTA">
                                        <a-radio-group v-model:value="deviceConfig.OtaAbility"
                                            :options="[
                                                { label: '支持', value: 1 },
                                                { label: '不支持', value: 0 },
                                            ]" />
                                    </a-form-item>
                                </template>
                                <template v-if="currentMenu === 7">
                                    <a-form-item label="是否有状态指示灯">
                                        <a-radio-group v-model:value="deviceConfig.IndicatorLightAbility"
                                            :options="[
                                                { label: '有', value: 1 },
                                                { label: '无', value: 0 },
                                            ]" />
                                    </a-form-item>
                                    <a-form-item label="默认打开" v-if="deviceConfig.IndicatorLightAbility === 1">
                                        <a-switch v-model:checked="deviceConfig.IndicatorLightSwitch" :un-checked-value="0"
                                            :checked-value="1"></a-switch>
                                    </a-form-item>
                                </template>
                                <template v-if="currentMenu === 8">
                                    <a-alert title="该报警配置仅针对卡录像生效" type="info" :closable="false"
                                        style="margin-bottom: 16px;" />
                                    <a-form-item label="是否打开报警录制">
                                        <a-switch v-model:checked="deviceConfig.AlarmRecordSwitch" :un-checked-value="0"
                                            :checked-value="1"></a-switch>
                                    </a-form-item>
                                    <a-form-item :label-col="{ flex: '180px' }" label="默认报警录制时长（秒）" v-if="deviceConfig.AlarmRecordSwitch == 1">
                                        <a-input-number v-model:value="deviceConfig.AlarmRecordDuration" :precision="0" :min="1" :max="60"
                                            style="width: 100%"></a-input-number>
                                    </a-form-item>
                                </template>
                                <template v-if="currentMenu === 9">
                                    <a-form-item label="4G卡槽数" v-if="show4GSlot">
                                        <a-input-number v-model:value="deviceConfig.SimSlotCnt" :precision="0" :min="1" :max="3600"
                                            style="width: 300px"></a-input-number>
                                    </a-form-item>
                                    <a-form-item label="最大关联子设备数" v-if="showMaxSubDevice">
                                        <a-input-number v-model:value="deviceConfig.ChannelCount" :min="1" :max="3600"
                                            style="width: 100%"></a-input-number>
                                    </a-form-item>
                                    <a-form-item label="默认关联产品" v-if="showMaxSubDevice">
                                        <ProductSelect v-model="form.DefaultProductID"></ProductSelect>
                                    </a-form-item>

                                </template>
                                <template v-if="currentMenu === 11">
                                    <a-form-item label="是否支持">
                                        <a-radio-group v-model:value="deviceConfig.IrcutOpenFlag"
                                            :options="[
                                                { label: '是', value: 1 },
                                                { label: '否', value: 0 },
                                            ]" />
                                    </a-form-item>
                                    <a-form-item label="红外切换模式" v-if="deviceConfig.IrcutOpenFlag === 1">
                                        <a-radio-group v-model:value="deviceConfig.IrcutType"
                                            :options="[
                                                { label: '自动', value: 1 },
                                                { label: '手动+自动', value: 2 },
                                                { label: '手动', value: 3 },
                                            ]" />
                                    </a-form-item>
                                </template>
                            </a-form>
                        </div>
                    </div>
                </div>
            </div>
        </div>
        <!-- 能力配置组件 -->
        <bindAbility :disabled="disabled" v-model:form="form" v-model:standard-table="standardTable"
            v-model:custom-table="customTable" :product-info="productInfo" @refresh="refreshAbilityList" />
        </a-spin>
    </div>
</template>

<script setup>
import ProductSelect from '@/components/select/productSelect.vue'
import bindAbility from './bindAbility.vue'
import { watch, watchEffect, ref, computed, inject } from 'vue'
import { useRoute } from 'vue-router'
import { SettingOutlined, ArrowLeftOutlined, ArrowRightOutlined, SaveOutlined } from '@antdv-next/icons'
import NetworkConf from './networkConf.vue'
import dayjs from 'dayjs'
const configType = 1
const show4GSlot = computed(e => import.meta.env.VITE_IOT_4G_CATEGORY_ID == productInfo.categoryId)
const showMaxSubDevice = computed(e => import.meta.env.VITE_IOT_HUB_CATEGORY_ID == productInfo.categoryId || import.meta.env.VITE_IOT_NVR_CATEGORY_ID === productInfo.categoryId)
// 注入全局 productDevelop（禁用状态 + API 适配层）
const productDevelopCtx = inject('productDevelop', { disabled: ref(false), showNextButton: ref(true), ready: ref(false) })
const disabled = productDevelopCtx.disabled
const showNextButton = productDevelopCtx.showNextButton
const { saveProductDevelopConfigAPI, getProductDevelopConfigAPI, ready } = productDevelopCtx

// 批量保存触发器 — 当顶部保存按钮点击时自动提交当前 tab 数据
const collectTrigger = inject("collectTrigger", ref(0))
watch(collectTrigger, () => { if (collectTrigger.value) saveConfig() })

// 已移除平台配置开关，统一为自定义配置模式

// 新增：麦克风配置相关
const deviceOption = computed(() =>
    show4GSlot.value || showMaxSubDevice.value ? [
        { label: "联网方式", value: 10 },
        { label: "对讲设置", value: 1 },
        { label: "存储设置", value: 2 },
        { label: "电池设置", value: 3 },
        { label: "唤醒能力", value: 5 },
        { label: "指示灯", value: 7 },
        { label: "报警录制", value: 8 },
        { label: "红外灯", value: 11 },
        { label: "特殊属性", value: 9 },
    ] : [
        { label: "联网方式", value: 10 },
        { label: "对讲设置", value: 1 },
        { label: "存储设置", value: 2 },
        { label: "电池设置", value: 3 },
        { label: "唤醒能力", value: 5 },
        { label: "指示灯", value: 7 },
        { label: "报警录制", value: 8 },
        { label: "红外灯", value: 11 },
    ])

const currentMenu = ref(10);

// 时间选择器数据

// 设备配置数据结构（重置默认：大部分能力为“未支持/关闭”状态）
const deviceConfig = ref({
    // 联网 / 配网相关
    SupportConfigNetMode: [],          // 支持的配置网络模式（默认空 = 不支持任何主动配置方式）
    SupportNetAccessMode: [],          // 支持的联网接入模式（默认空）

    // 对讲设置（0=不支持对讲）
    VoicePlayAbility: 0,

    // 存储设置（0=不支持本地存储）
    StreamID: 0,                       // 存储码流：0主码流, 1子码流, 2次码流
    RecordFullAbility: 0,              // 启用定时录像：0不启用, 1启用（控制是否展示定时录像开关）
    RecordFull: 0,                     // 定时录像开关：0关闭, 1开启
    RecordAbility: 0,
    SupportFileSystem: [],             // 默认不勾选任何文件系统
    StorageInfoDisplayMode: 1,         // 展示方式不是能力开关，保留一个合理默认
    RecordSoundSwitch: 0,              // 默认不录音
    TimerRecordSchedule: [{             // 修正为对象结构，模板使用 TimerRecordSchedule.Enable
        Enable: 1,
        StartTime: "00:00:00",
        EndTime: "23:59:59",
        Week: [1, 2, 4, 8, 16, 32, 64]
    }],

    // 电池（默认无）
    BatteryAbility: 0,
    ShowPowerInChargeAbility: 0,

    // 工作模式（默认不支持切换，相关数组留空）
    SwitchWorkModeAbility: 0,
    SupportWorkMode: [],
    WorkMode: 1,                       // 保留一个合法值，若开启再校正
    WorkModeSwitchType: 1,

    // 唤醒能力（0=不支持）
    AwakeAbility: 0,

    // OTA（0=不支持）
    OtaAbility: 0,

    // 指示灯（默认无 / 关闭）
    IndicatorLightAbility: 0,
    IndicatorLightSwitch: 0,

    // 报警录制（关闭）
    AlarmRecordSwitch: 0,
    AlarmRecordDuration: 30,

    // 红外灯（默认不支持）
    IrcutOpenFlag: 0,
    IrcutType: 0,

    // 其它属性
});


async function saveConfig() {
    // 深拷贝设备配置以避免修改原始数据
    const configToSave = JSON.parse(JSON.stringify(deviceConfig.value))

    // 启用定时录像关闭时，不下发定时录像开关配置（RecordFull）给 PaaS
    if (configToSave.RecordFullAbility !== 1) {
        delete configToSave.RecordFull
    }

    // 处理 TimerRecordSchedule 中的数据转换
    if (configToSave.TimerRecordSchedule && Array.isArray(configToSave.TimerRecordSchedule)) {
        configToSave.TimerRecordSchedule.forEach(schedule => {
            // 将 Week 数组中的值累加成整数
            if (Array.isArray(schedule.Week)) {
                schedule.Week = schedule.Week.reduce((sum, value) => sum + value, 0)
            }

            // 将 StartTime 和 EndTime 从 HH:mm:ss 格式转换为秒数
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

    // 构建完整的配置数据
    const configJson = {
        DeviceInfo: {
            "CloudRecordType": 1,
            "CloudRecordEnable": 0,
            "CloudStorageDays": 30, // 存储时长，单位：天
            "CloudRecordQuality": 0, // 云存录制的图像质量，0: 超高清，1: 高清，2: 标清
            "CloudAlarmMaxRecordDuration": 30, // 云端报警录制最长时长，单位：秒
            "CloudRecordSchedule": [ // 针对T卡有效
                {
                    "Enable": 0, // 是否启用
                    "StartTime": 1, // 开始时间
                    "EndTime": 86400, // 结束时间
                    "Week": 127, // 采用掩码的方式，7位二进制数，第一位表示周一，第七位表示周日
                }
            ],
            // 云抓图能力   
            // "CloudSnapEnable": 0,
            // "CloudSnapType": 1,
            // "CloudSnapInterval": 60, // 抓图时间间隔，单位：秒
            // "CloudSnapQuality": 1, // 抓图的图像质量，0: 超高清，1: 高清，2: 标清
            // "CloudSnapMaxNum": 5, //一次报警最大抓图数目，开通云存后， 默认为5
            // "CloudSnapSchedule": [], // 针对T卡有效
            // 时间配置（使用处理后的配置）
            ...configToSave,
            "DeviceSwitch": 1,
            // DevType: productInfo.categoryId,
            ProductCategory: Number(productInfo.categoryId) || 0,
            ProductType: Number(productInfo.productType) || 0,
            DevModel: productInfo.productModel,
            Events: undefined,
            Properties: undefined,
            Services: undefined,
        }
    };

    try {
        loading.value = true;

        const submitData = {
            configType,
            configJson: JSON.stringify(configJson),
            capabilitySelectedList: [
                ...(standardTable.value.selected || []),
                ...(customTable.value.selected || [])
            ]
        }

        const result = await saveProductDevelopConfigAPI(submitData);

        if (result.code === 0) {
            console.log('保存配置成功', result);
            // 保存成功后跳转到下一个tab（镜头配置）
            emit('next', '1');
        }
    } catch (error) {
        console.log(error)
    } finally {
        loading.value = false;
    }
}

// 路由和状态
const route = useRoute()
const preview = computed(() => route.query.preview)
const form = defineModel("form", { default: () => ({}) })
const { productInfo = {} } = defineProps(["productInfo"])
const emit = defineEmits(["next"])

// 新增：标准能力和自定义能力的已选项绑定（仅用于非平台配置模式）
const standardTable = ref({ optional: [], selected: [] })
const customTable = ref({ optional: [], selected: [] })

// 统一的响应式监听处理（去除平台模式分支）
watchEffect(() => {
    form.value.standardAbilities = standardTable.value.selected
    form.value.customAbilities = customTable.value.selected
    form.value.capabilitySelectedList = [
        ...standardTable.value.selected,
        ...customTable.value.selected,
    ]

    if (deviceConfig.value.SwitchWorkModeAbility === 0) {
        deviceConfig.value.SupportWorkMode = []
        deviceConfig.value.WorkMode = 1
        deviceConfig.value.WorkModeSwitchType = 0
    }
    const supportedModes = deviceConfig.value.SupportWorkMode
    if (deviceConfig.value.SwitchWorkModeAbility === 1) {
        if (supportedModes && supportedModes.length > 0) {
            if (!supportedModes.includes(deviceConfig.value.WorkMode)) {
                deviceConfig.value.WorkMode = supportedModes[0]
            }
        } else {
            deviceConfig.value.WorkMode = 1
        }
    }

    // 若无电池能力，则相关显示电量能力重置
    if (deviceConfig.value.BatteryAbility === 0) {
        deviceConfig.value.ShowPowerInChargeAbility = 0;
    }
    // 若无指示灯能力，强制关闭指示灯开关
    if (deviceConfig.value.IndicatorLightAbility === 0) {
        deviceConfig.value.IndicatorLightSwitch = 0;
    }
    // 若不录音，确保没有遗留的特殊录音相关扩展（若未来添加可在此清理）
})


// 加载状态
const loading = ref(false);
const isInitialLoad = ref(true);

// 获取配置数据
async function loadConfig() {
    try {
        loading.value = true;

        const result = await getProductDevelopConfigAPI(configType);

        if (result.code === 0 && result.data) {
            const capabilityConfigs = result.data.capabilityConfigs || []
            if (capabilityConfigs.length > 0) {
                // 只在首次加载时更新能力数据，避免覆盖用户当前选择
                if (isInitialLoad.value) {
                    standardTable.value = capabilityConfigs[0].standard || { optional: [], selected: [] }
                    customTable.value = capabilityConfigs[0].custom || { optional: [], selected: [] }
                    isInitialLoad.value = false;
                } else {
                    // 非首次加载时，只更新 optional 列表，保留用户的 selected
                    standardTable.value.optional = capabilityConfigs[0].standard?.optional || []
                    customTable.value.optional = capabilityConfigs[0].custom?.optional || []
                }
            }
            if (result.data.configJson && result.data.configJson.length > 10) {
                try {
                    const parsed = JSON.parse(result.data.configJson)
                    if (parsed.DeviceInfo) {
                        // 先赋值配置数据
                        Object.assign(deviceConfig.value, parsed.DeviceInfo)

                        // 处理 TimerRecordSchedule 中的 Week，将整数转换回数组
                        if (deviceConfig.value.TimerRecordSchedule && Array.isArray(deviceConfig.value.TimerRecordSchedule)) {
                            deviceConfig.value.TimerRecordSchedule.forEach(schedule => {
                                if (typeof schedule.Week === 'number') {
                                    // 将整数转换回数组（按位与运算提取各个位）
                                    const weekArray = []
                                    const weekValues = [1, 2, 4, 8, 16, 32, 64] // 周一到周日的位值
                                    weekValues.forEach(value => {
                                        if (schedule.Week & value) {
                                            weekArray.push(value)
                                        }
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
                    /* ignore parse error */
                }
            }
        }
    } catch (error) {
        console.log(error)

    } finally {
        loading.value = false;
    }
}

// 刷新能力列表（新增自定义能力后调用）
async function refreshAbilityList() {
    try {
        const result = await getProductDevelopConfigAPI(configType);

        if (result.code === 0 && result.data) {
            const capabilityConfigs = result.data.capabilityConfigs || []
            if (capabilityConfigs.length > 0) {
                const newStandard = capabilityConfigs[0].standard || { optional: [], selected: [] }
                const newCustom = capabilityConfigs[0].custom || { optional: [], selected: [] }

                // 更新 optional 列表（可选能力列表）
                standardTable.value.optional = newStandard.optional || []
                customTable.value.optional = newCustom.optional || []

                // 合并 selected：保留用户当前选择 + 添加后端返回的新选择（去重）
                const mergeSelected = (current, backend) => {
                    const map = new Map()
                    // 先添加当前用户选择的
                    current.forEach(item => map.set(item.capabilityId, item))
                    // 再添加后端返回的（不会覆盖已存在的）
                    backend.forEach(item => {
                        if (!map.has(item.capabilityId)) {
                            map.set(item.capabilityId, item)
                        }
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

// 获取工作模式标签
function getWorkModeLabel(value) {
    const labels = {
        1: '常驻',
        2: '低功耗',
        3: '超低功耗',
        4: 'AOV'
    };
    return labels[value] || '未知模式';
}


// 监听 ready 变化，数据就绪后加载配置
watch(ready, (val) => {
    if (val) {
        isInitialLoad.value = true;
        loadConfig();
    }
}, { immediate: true });

</script>

<style lang="scss" scoped>
/* 整体容器样式 */
.device-config-container {
    position: relative;
    width: 100%;
}

/* 保存按钮容器 */
.save-button-container {
    margin-left: auto;
    margin-bottom: 24px;
}

/* 配置区块样式 */
.config-section {
    margin-bottom: 24px;
    padding: 16px;
    background: #fafbfc;
    border-radius: 8px;
    border: 1px solid #e4e7ed;
}

/* 平台配置项样式 */
.platform-config-item {
    margin-bottom: 0;
}

.platform-config-item :deep(.ant-form-item-label) {
    font-weight: 600;
    color: #303133;
}

/* 麦克风配置样式 */
.section-title {
    font-weight: 600;
    color: #303133;
    margin-left: 8px;
}

.config-content {
    display: flex;
    gap: 20px;
    height: 530px;
}

/* 左侧菜单选项高度放大（与产品端 device.vue 一致） */
.device-menu :deep(.ant-segmented-item) {
    height: 44px;
    line-height: 44px;
    padding: 0 16px;
    font-size: 14px;
}

.device-menu :deep(.ant-segmented-item-label) {
    line-height: 44px;
    min-height: 44px;
}

.config-main {
    flex: 1;
    background: white;
    border-radius: 6px;
    border: 1px solid #e4e7ed;
    overflow: hidden;
}

.config-scrollbar {
    padding: 0;
}

.config-form-container {
    padding: 20px;
}

.config-form {
    max-width: 100%;
}

/* 平台配置模式下的能力配置样式 */
.platform-ability-config {
    background: white;
    border-radius: 6px;
    padding: 16px;
    border: 1px solid #e4e7ed;
    margin-top: 16px;
}

/* 隐藏平台配置模式下能力配置的下一步按钮 */
.platform-ability-config :deep(.ant-space) {
    display: none;
}
</style>
