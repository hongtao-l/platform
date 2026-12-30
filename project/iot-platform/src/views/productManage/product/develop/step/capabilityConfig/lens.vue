<template>
    <div class="lens-config-container flex flex-col">
        <!-- 单目（镜头）配置 -->
        <div class="config-section">
            <a-spin :spinning="switchingLoading || dataLoading">
                <!-- 配置操作区域 -->
                <div class="config-actions flex items-center mb-12">
                    <h3 v-if="cameraForm" class="mr-14">Camera_ {{ cameraForm.CamID + 1 }}</h3>
                    <a-dropdown :trigger="['click']" class="mr-auto"
                        :menu="{ items: globalConfig.CameraInfo.CamList.map(item => ({ key: `${item.CamID}`, label: `Camera_${item.CamID + 1}` })) }"
                        @menu-click="({ key }) => switchCamera(globalConfig.CameraInfo.CamList[Number(key)])">
                        <a-button type="primary" size="small">
                            <ControlOutlined />
                            切换镜头
                            <ArrowDownOutlined />
                        </a-button>
                    </a-dropdown>
                    <a-button type="link" danger class="ml-auto mr-16" v-if="cameraForm && !disabled"
                        @click="deleteCamera">
                        <template #icon><DeleteOutlined /></template>删除
                    </a-button>
                    <a-button type="link" v-if="!disabled" @click="addCamera">
                        <template #icon><PlusOutlined /></template>
                        添加镜头
                    </a-button>
                </div>

                <!-- 镜头配置平铺列表 -->
                <a-form v-if="cameraForm" :model="cameraForm" :disabled="disabled">
                    <a-table
                        class="cap-config-table"
                        :data-source="lensRows"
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
                                <!-- 二.1 PTZ控制 -->
                                <a-radio-group v-if="record.key === 'PTZAbility'" v-model:value="cameraForm.PTZAbility"
                                    :options="optSupport" />
                                <a-radio-group v-else-if="record.key === 'SetPresetAbility'"
                                    v-model:value="cameraForm.SetPresetAbility" :options="optSupport" />
                                <a-radio-group v-else-if="record.key === 'CruiseAbility'"
                                    v-model:value="cameraForm.CruiseAbility" :options="optSupport" />
                                <a-radio-group v-else-if="record.key === 'PositionAbility'"
                                    v-model:value="cameraForm.PositionAbility" :options="optPosition" />
                                <a-checkbox-group v-else-if="record.key === 'SupportPTZMode'"
                                    v-model:value="cameraForm.SupportPTZMode" :options="optPtzMode" />
                                <a-radio-group v-else-if="record.key === 'RectifyAbility'"
                                    v-model:value="cameraForm.RectifyAbility" :options="optRectify" />
                                <!-- 二.2 图像参数 -->
                                <a-radio-group v-else-if="record.key === 'InversionAbility'"
                                    v-model:value="cameraForm.InversionAbility" :options="optSupport" />
                                <a-radio-group v-else-if="record.key === 'MirrorAbility'"
                                    v-model:value="cameraForm.MirrorAbility" :options="optSupport" />
                                <a-radio-group v-else-if="record.key === 'NightVisionAbility'"
                                    v-model:value="cameraForm.NightVisionAbility" :options="optSupport" />
                                <a-checkbox-group v-else-if="record.key === 'NightVisionSupportMode'"
                                    v-model:value="cameraForm.NightVisionSupportMode" :options="nightVisionModeOptions"
                                    @change="handleNightVisionSupportChange" />
                                <a-select v-else-if="record.key === 'NightVisionMode'"
                                    v-model:value="cameraForm.NightVisionMode" style="width: 200px"
                                    :options="nightVisionDefaultOptions" />
                                <a-radio-group v-else-if="record.key === 'WDRAbility'"
                                    v-model:value="cameraForm.WDRAbility" :options="optSupport" />
                                <a-radio-group v-else-if="record.key === 'HDRAbility'"
                                    v-model:value="cameraForm.HDRAbility" :options="optSupport" />
                                <a-radio-group v-else-if="record.key === 'AntiFlickerAbility'"
                                    v-model:value="cameraForm.AntiFlickerAbility" :options="optSupport" />
                                <!-- 二.3 隐私区域 -->
                                <a-radio-group v-else-if="record.key === 'PrivacyMaskAbility'"
                                    v-model:value="cameraForm.PrivacyMaskAbility" :options="optSupport" />
                                <!-- 二.4 水印（CustomOSDAbility / ShowOSDAbility 字段名映射，合并为一个开关） -->
                                <a-radio-group v-else-if="record.key === 'OSDLogo'" v-model:value="osdLogoAbility"
                                    :options="optSupport" />
                                <!-- 二.5 高级配置项 -->
                                <a-radio-group v-else-if="record.key === 'HumanRgnAbility'"
                                    v-model:value="cameraForm.HumanRgnAbility" :options="optSupport" />
                            </template>
                        </template>
                    </a-table>
                </a-form>
                <div v-else class="empty-state">暂无镜头配置，请点击「添加镜头」</div>
            </a-spin>
        </div>

        <bindAbility v-if="cameraForm" :disabled="disabled" v-model:standard-table="cameraForm.standard"
            v-model:custom-table="cameraForm.custom" :product-info="productInfo" @refresh="refreshAbilityList" />
    </div>
</template>

<script setup>
import { PlusOutlined, ControlOutlined, ArrowDownOutlined, DeleteOutlined } from "@antdv-next/icons"
import { App } from 'antdv-next'
import { ref, watch, inject, computed } from "vue"
import bindAbility from './bindAbility.vue'

const { message } = App.useApp()

const { saveProductDevelopConfigAPI, getProductDevelopConfigAPI, ready } = inject('productDevelop')
const configType = 2

const optSupport = [
    { value: 1, label: '支持' },
    { value: 0, label: '不支持' },
]
const optPosition = [
    { value: 0, label: '不支持' },
    { value: 1, label: '支持3D居中' },
    { value: 2, label: '支持3D定位' },
]
const optPtzMode = [
    { value: 1, label: '平移' },
    { value: 2, label: '倾斜' },
    { value: 4, label: '变焦' },
]
const optRectify = [
    { value: 1, label: '设备矫正' },
    { value: 0, label: 'App矫正' },
]
// 夜视能力枚举
const nightVisionModeOptions = [
    { value: 0, label: '智能模式' },
    { value: 1, label: '黑白模式' },
    { value: 2, label: '全彩模式' },
    { value: 3, label: '星光夜视' },
    { value: 4, label: '红外模式' },
]

// 平铺列表列定义：能力项 / 配置
const columns = [
    { title: '能力项', dataIndex: 'name', key: 'name', width: 320 },
    { title: '配置', key: 'control', width: 380 },
]

// 镜头（单目）配置项 —— 按「能力集」保留：PTZ控制 / 图像参数 / 隐私区域 / 水印 / 高级配置项
// 联动项：夜视能力选中后才展示支持的夜视能力；勾选支持模式后才展示默认夜视能力（不置灰）
const lensRows = computed(() => {
    const rows = [
        { key: 'PTZAbility', group: '二.1 PTZ控制', name: '是否支持PTZ', externalField: 'Prop.PTZAbility', ecoField: 'CamList[0].PTZAbility（位掩码原值透传）' },
        { key: 'SetPresetAbility', group: '二.1 PTZ控制', name: '预置位支持', externalField: 'Prop.SetPresetAbility', ecoField: 'CamList[0].SetPresetAbility' },
        { key: 'CruiseAbility', group: '二.1 PTZ控制', name: '自动巡航支持', externalField: 'Prop.CruiseAbility', ecoField: 'CamList[0].CruiseAbility' },
        { key: 'PositionAbility', group: '二.1 PTZ控制', name: '空间定位能力', externalField: 'Prop.CamList[].PositionAbility', ecoField: 'CamList[i].PositionAbility' },
        { key: 'SupportPTZMode', group: '二.1 PTZ控制', name: 'PTZ能力（平移/倾斜/变焦）', externalField: 'Prop.CamList[].Sensor.ZoomAbility', ecoField: 'CamList[i].SupportPTZMode 位掩码含 4(Z) 推导' },
        { key: 'RectifyAbility', group: '二.1 PTZ控制', name: '鱼眼矫正能力', externalField: 'Prop.CamList[].Sensor.RectifyAbility', ecoField: 'CamList[i].RectifyAbility' },
        { key: 'InversionAbility', group: '二.2 图像参数', name: '翻转', externalField: 'Prop.CamList[] 透传', ecoField: 'CamList[i].InversionAbility' },
        { key: 'MirrorAbility', group: '二.2 图像参数', name: '镜像', externalField: 'Prop.CamList[] 透传', ecoField: 'CamList[i].MirrorAbility' },
        { key: 'NightVisionAbility', group: '二.2 图像参数', name: '夜视', externalField: 'Prop.CamList[] 透传', ecoField: 'CamList[i].NightVisionAbility' },
    ]
    if (Number(cameraForm.value?.NightVisionAbility) === 1) {
        rows.push({ key: 'NightVisionSupportMode', group: '二.2 图像参数', name: '支持的夜视能力', externalField: 'Prop.CamList[] 透传', ecoField: 'CamList[i].NightVisionSupportMode' })
        if (cameraForm.value?.NightVisionSupportMode?.length > 0) {
            rows.push({ key: 'NightVisionMode', group: '二.2 图像参数', name: '默认的夜视能力', externalField: 'Prop.CamList[] 透传', ecoField: 'CamList[i].NightVisionMode' })
        }
    }
    rows.push(
        { key: 'WDRAbility', group: '二.2 图像参数', name: 'WDR', externalField: 'Prop.CamList[] 透传', ecoField: 'CamList[i].WDRAbility' },
        { key: 'HDRAbility', group: '二.2 图像参数', name: 'HDR', externalField: 'Prop.CamList[] 透传', ecoField: 'CamList[i].HDRAbility' },
        { key: 'AntiFlickerAbility', group: '二.2 图像参数', name: '抗闪烁', externalField: 'Prop.CamList[] 透传', ecoField: 'CamList[i].AntiFlickerAbility' },
        { key: 'PrivacyMaskAbility', group: '二.3 隐私区域', name: '是否支持隐私区域', externalField: 'Prop.CamList[] 透传', ecoField: 'CamList[i].PrivacyMaskAbility' },
        { key: 'OSDLogo', group: '二.4 水印', name: 'OSD LOGO显示开关能力', externalField: 'Prop.CamList[].OSDSetAbility/OSDAblity', ecoField: 'CamList[i].CustomOSDAbility/ShowOSDAbility（字段名映射）' },
        { key: 'HumanRgnAbility', group: '二.5 高级配置项', name: '人形坐标能力', externalField: 'Prop.CamList[].HumanRgnAblity（注意拼写）', ecoField: 'CamList[i].HumanRgnAbility' },
    )
    return rows
})

const ResolutionListSource = [
    { label: "320*240", ResolutionType: 1, ResolutionName: "" },
    { label: "640*360", ResolutionType: 2, ResolutionName: "" },
    { label: "640*480", ResolutionType: 3, ResolutionName: "" },
    { label: "1280*720", ResolutionType: 4, ResolutionName: "" },
    { label: "1280*960", ResolutionType: 5, ResolutionName: "" },
    { label: "1920*1080", ResolutionType: 6, ResolutionName: "" },
    { label: "1600*1200", ResolutionType: 7, ResolutionName: "" },
    { label: "2048*1536", ResolutionType: 8, ResolutionName: "" },
    { label: "2560*1440", ResolutionType: 9, ResolutionName: "" },
    { label: "2688*1520", ResolutionType: 10, ResolutionName: "" },
    { label: "2560*1920", ResolutionType: 11, ResolutionName: "" },
]

const globalConfig = ref({
    CameraInfo: {
        CamWorkType: 1, // 摄像机工作模式 0 普通模式 1 NVR模式（界面不配置，保留字段）
        CamList: [],
    },
})
const cameraForm = ref();
const switchingLoading = ref(false);
const baseCameraAbility = ref({
    standard: { optional: [], selected: [] },
    custom: { optional: [], selected: [] }
});

const { productInfo = {} } = defineProps(["productInfo"])

const productDevelopCtx = inject('productDevelop', { disabled: ref(false) })
const disabled = productDevelopCtx.disabled

const loading = ref(false);
const dataLoading = ref(false);

// 默认的夜视能力：仅可选项来自已勾选的「支持的夜视能力」
const nightVisionDefaultOptions = computed(() => {
    const modes = cameraForm.value?.NightVisionSupportMode || []
    if (modes.length === 0) return nightVisionModeOptions
    return modes.map(mode => nightVisionModeOptions.find(opt => opt.value === mode) || { value: mode, label: String(mode) })
})

// 调整支持模式后，若默认模式不在其中则回落到第一个可选项
function handleNightVisionSupportChange(modes) {
    if (!cameraForm.value) return
    const list = modes || []
    if (list.length > 0 && !list.includes(cameraForm.value.NightVisionMode)) {
        cameraForm.value.NightVisionMode = list[0]
    }
}

// OSD LOGO 显示开关能力：对外 OSDSetAbility/OSDAblity → 生态 CustomOSDAbility / ShowOSDAbility（字段名映射）
const osdLogoAbility = computed({
    get() {
        const cam = cameraForm.value
        if (!cam) return 0
        return (Number(cam.ShowOSDAbility) === 1 || Number(cam.CustomOSDAbility) === 1) ? 1 : 0
    },
    set(val) {
        if (!cameraForm.value) return
        cameraForm.value.ShowOSDAbility = val
        cameraForm.value.CustomOSDAbility = val
    }
})

function addCamera() {
    if (disabled.value) return;
    const item = {
        CamID: globalConfig.value.CameraInfo.CamList.length,
        Lens: [],
        SnapPicAbility: 0,
        HumanRgnAbility: 0,
        CombineFlag: 0, // 是否是合成流
        RectifyAbility: 1, // 鱼眼矫正 0 App矫正 1 设备矫正
        PTZAbility: 0, // 是否支持PTZ
        SupportPTZMode: [], // 支持的PTZ模式
        PositionAbility: 0, // 空间定位能力 0 不支持 1 支持3D居中 2 支持3D定位
        SetPresetAbility: 0, // 是否支持预置位
        CruiseAbility: 0, // 是否支持自动巡航
        PTZSpeedAbility: 0, // PTZ速度设置能力
        StreamList: [], // 码流列表
        MirrorAbility: 0,
        MaxZoomValue: 0,
        MinZoomValue: 0,
        ZoomValue: 0,
        InversionAbility: 0,
        InversionType: 1, // 放置方式 1 正放 2倒放
        MirrorType: 8,
        NightVisionAbility: 0,
        NightVisionSupportMode: [], // 支持的夜视模式
        NightVisionMode: 0, // 默认的夜视模式
        WDRAbility: 0,
        WDRMode: 0,
        HDRAbility: 0,
        HDRMode: 0,
        AntiFlickerAbility: 0,
        ScanFrequery: 50,
        PrivacyMaskAbility: 0, // 是否支持隐私区域
        // =========================================== 水印=
        ShowOSDAbility: 0,
        CustomOSDAbility: 0,
        CustomOSDName: "",
        CustomOSDPosition: 0,
        CustomOSDSwitch: 0,
        OSDLogoSwitchAbility: 0, // LOGO水印开关能力
        // 鱼眼圆形区域设置
        Circle: {
            Radius: 0,
            Angle: 0,
            C1X: 0,
            C1Y: 0,
            C2X: 0,
            C2Y: 0,
        },
        // =============================================
        // 缺省默认字段，不需要表单填写, 一般可能是客户端APP去完善
        WatchPoint: {
            PresetID: 0,
            WatchTime: 0,
        },
        Cruises: [], //轮询配置
        Presets: [], // 预置点
        standard: { optional: JSON.parse(JSON.stringify(baseCameraAbility.value.standard.optional || [])), selected: [] },
        custom: { optional: JSON.parse(JSON.stringify(baseCameraAbility.value.custom.optional || [])), selected: [] }
    }
    cameraForm.value = item;
    globalConfig.value.CameraInfo.CamList.push(item)
}
const currentCameraIndex = ref(0);
function switchCamera(item) {
    switchingLoading.value = true;
    currentCameraIndex.value = item.CamID;
    cameraForm.value = globalConfig.value.CameraInfo.CamList[currentCameraIndex.value];
    setTimeout(() => { switchingLoading.value = false; }, 300);
}
function deleteCamera() {
    if (disabled.value) return;
    globalConfig.value.CameraInfo.CamList.splice(currentCameraIndex.value, 1)
    if (globalConfig.value.CameraInfo.CamList.length > 0) {
        currentCameraIndex.value = 0
        globalConfig.value.CameraInfo.CamList.forEach((e, i) => {
            e.CamID = i
        })
        cameraForm.value = globalConfig.value.CameraInfo.CamList[currentCameraIndex.value]
    } else {
        cameraForm.value = undefined
    }
}

// 获取产品开发配置数据
const getConfigData = async () => {
    try {
        dataLoading.value = true;
        const result = await getProductDevelopConfigAPI(configType);

        if (result.code === 0 && result.data) {
            const configData = result.data;
            if (configData.configJson) {
                try {
                    const parsedConfig = JSON.parse(configData.configJson);
                    if (parsedConfig.CameraInfo) {
                        globalConfig.value.CameraInfo = parsedConfig.CameraInfo;
                    }
                } catch (e) { /* JSON parse ignore */ }
            }
            if (Array.isArray(configData.capabilityConfigs)) {
                const capabilityConfigs = configData.capabilityConfigs;
                const firstCfg = capabilityConfigs[0] || {};
                const defaultStandardOptional = Array.from(new Set([
                    ...((firstCfg.standard && Array.isArray(firstCfg.standard.optional)) ? firstCfg.standard.optional : []),
                    ...((firstCfg.standard && Array.isArray(firstCfg.standard.selected)) ? firstCfg.standard.selected : []),
                ]));
                const defaultCustomOptional = Array.from(new Set([
                    ...((firstCfg.custom && Array.isArray(firstCfg.custom.optional)) ? firstCfg.custom.optional : []),
                    ...((firstCfg.custom && Array.isArray(firstCfg.custom.selected)) ? firstCfg.custom.selected : []),
                ]));

                baseCameraAbility.value.standard.optional = JSON.parse(JSON.stringify(defaultStandardOptional));
                baseCameraAbility.value.custom.optional = JSON.parse(JSON.stringify(defaultCustomOptional));

                globalConfig.value.CameraInfo.CamList.forEach(cam => {
                    const matched = capabilityConfigs.find(c => c.subId === cam.CamID);
                    if (matched) {
                        cam.standard = matched.standard || { optional: [], selected: [] };
                        cam.custom = matched.custom || { optional: [], selected: [] };
                    } else {
                        cam.standard = { optional: JSON.parse(JSON.stringify(defaultStandardOptional)), selected: [] };
                        cam.custom = { optional: JSON.parse(JSON.stringify(defaultCustomOptional)), selected: [] };
                    }

                    // 重组每个摄像头的码流分辨率数据（界面不配置码流，保留数据兼容）
                    if (Array.isArray(cam.StreamList)) {
                        cam.StreamList.forEach(stream => {
                            stream.WebSiteOtherParmas = stream.WebSiteOtherParmas || {};
                            stream.WebSiteOtherParmas.ResolutionList = JSON.parse(JSON.stringify(ResolutionListSource));

                            if (!Array.isArray(stream.SupportResolutionType)) {
                                stream.SupportResolutionType = [];
                            }
                        });
                    }
                });
            }
            if (globalConfig.value.CameraInfo.CamList.length > 0) {
                cameraForm.value = globalConfig.value.CameraInfo.CamList[0];
                currentCameraIndex.value = 0;
            }
        }
    } catch (error) {
        console.error('获取配置数据失败:', error);
        message.error('获取配置数据失败');
    } finally {
        dataLoading.value = false;
    }
};

// 刷新能力列表（新增自定义能力后调用）
const refreshAbilityList = async () => {
    try {
        const result = await getProductDevelopConfigAPI(configType);
        if (result.code === 0 && result.data) {
            const configData = result.data;
            const mergeSelected = (current, backend) => {
                const map = new Map()
                current.forEach(item => map.set(item.capabilityId, item))
                backend.forEach(item => {
                    if (!map.has(item.capabilityId)) map.set(item.capabilityId, item)
                })
                return Array.from(map.values())
            }
            if (Array.isArray(configData.capabilityConfigs)) {
                const capabilityConfigs = configData.capabilityConfigs;
                const firstCfg = capabilityConfigs[0] || {};
                const defaultStandardOptional = Array.from(new Set([
                    ...((firstCfg.standard && Array.isArray(firstCfg.standard.optional)) ? firstCfg.standard.optional : []),
                    ...((firstCfg.standard && Array.isArray(firstCfg.standard.selected)) ? firstCfg.standard.selected : []),
                ]));
                const defaultCustomOptional = Array.from(new Set([
                    ...((firstCfg.custom && Array.isArray(firstCfg.custom.optional)) ? firstCfg.custom.optional : []),
                    ...((firstCfg.custom && Array.isArray(firstCfg.custom.selected)) ? firstCfg.custom.selected : []),
                ]));

                baseCameraAbility.value.standard.optional = JSON.parse(JSON.stringify(defaultStandardOptional));
                baseCameraAbility.value.custom.optional = JSON.parse(JSON.stringify(defaultCustomOptional));

                globalConfig.value.CameraInfo.CamList.forEach(cam => {
                    const matched = capabilityConfigs.find(c => c.subId === cam.CamID);
                    if (matched) {
                        cam.standard.optional = matched.standard?.optional || [];
                        cam.custom.optional = matched.custom?.optional || [];
                        cam.standard.selected = mergeSelected(cam.standard.selected, matched.standard?.selected || []);
                        cam.custom.selected = mergeSelected(cam.custom.selected, matched.custom?.selected || []);
                    } else {
                        cam.standard.optional = JSON.parse(JSON.stringify(defaultStandardOptional));
                        cam.custom.optional = JSON.parse(JSON.stringify(defaultCustomOptional));
                    }
                });
            }
        }
    } catch (error) {
        console.error('刷新能力列表失败:', error);
    }
};

watch(ready, (val) => {
    if (val) getConfigData();
}, { immediate: true });

const saveConfig = async () => {
    if (loading.value || disabled.value) return;

    loading.value = true;
    try {
        const submitData = {
            configType: configType,
            configJson: "",
            capabilitySelectedList: []
        };

        // 清理数据
        const cleanedConfig = JSON.parse(JSON.stringify(globalConfig.value))
        if (cleanedConfig.CameraInfo && cleanedConfig.CameraInfo.CamList) {
            cleanedConfig.CameraInfo.CamList = cleanedConfig.CameraInfo.CamList.map(camera => {
                const { standard, custom, ...cameraWithoutCapabilities } = camera;
                if (cameraWithoutCapabilities.StreamList) {
                    cameraWithoutCapabilities.StreamList.forEach(stream => { delete stream.WebSiteOtherParmas })
                }
                return cameraWithoutCapabilities;
            })
        }
        // *********重构所有ID************* //
        cleanedConfig.CameraInfo.CamList.forEach((camera, i) => {
            camera.CamID = i
            camera.Lens?.forEach((lens, idx) => {
                lens.LenID = idx
            })
            const recordStreamIndex = camera.StreamList?.findIndex(stream => stream.StreamID === camera.RecordStreamID);
            camera.StreamList?.forEach((stream, idx) => {
                stream.StreamID = idx
            });
            if (recordStreamIndex !== -1 && recordStreamIndex !== undefined) {
                camera.RecordStreamID = camera.StreamList?.[recordStreamIndex].StreamID;
            } else {
                camera.RecordStreamID = undefined
            }
        });
        // *********重构所有ID end************* //
        submitData.configJson = JSON.stringify(cleanedConfig)

        // 聚合能力，并写入 subId 为镜头 CamID
        const allSelectedCapabilities = [];
        globalConfig.value.CameraInfo.CamList.forEach(camera => {
            const camId = camera.CamID;
            const pushWithSubId = (arr) => {
                if (!Array.isArray(arr)) return;
                arr.forEach(item => {
                    if (item == null) return;
                    if (typeof item === 'object') {
                        allSelectedCapabilities.push({ ...item, subId: camId });
                    } else {
                        allSelectedCapabilities.push({ value: item, subId: camId });
                    }
                });
            };
            pushWithSubId(camera.standard?.selected);
            pushWithSubId(camera.custom?.selected);
        });
        submitData.capabilitySelectedList = allSelectedCapabilities;

        const result = await saveProductDevelopConfigAPI(submitData);
        if (result?.code !== 0) {
            message.error(result?.message || '镜头配置保存失败')
        }
    } catch (error) {
        console.error('保存失败:', error);
        message.error('保存失败，请重试');
    } finally {
        loading.value = false;
    }
}

defineExpose({ saveConfig })
</script>

<style scoped>
.lens-config-container {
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

.empty-state {
    padding: 24px;
    text-align: center;
    color: #94a3b8;
    font-size: 13px;
}
</style>
