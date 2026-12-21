<script setup>
import { PlusOutlined, SettingOutlined, CameraOutlined, ArrowDownOutlined, ControlOutlined, ArrowRightOutlined, SaveOutlined, DeleteOutlined } from "@antdv-next/icons"
import { App } from 'antdv-next'
import { ref, watch, inject } from "vue"
import bindAbility from './bindAbility.vue'

const { message } = App.useApp()

const { saveProductDevelopConfigAPI, getProductDevelopConfigAPI, ready } = inject('productDevelop')

// 批量保存触发器 — 当顶部保存按钮点击时自动提交当前 tab 数据
const collectTrigger = inject("collectTrigger", ref(0))
watch(collectTrigger, () => { if (collectTrigger.value) saveConfig() })
const configType = 2
const cameraOption = [
    {
        label: "多目配置",
        value: 1
    }, {
        label: "PTZ控制",
        value: 2
    }, {
        label: "视频码流",
        value: 3
    }, {
        label: "图像参数",
        value: 4
    }, {
        label: "隐私区域",
        value: 5
    }, {
        label: "水印",
        value: 6
    }, {
        label: "鱼眼矫正",
        value: 7
    }, {
        label: "高级配置项",
        value: 8
    }
]
const EncTypeOptions = {
    2: "H.264",
    4: "H.265",
    1: "MJPEG",
    32: "SVAC",
    64: "SVAC3",
}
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

// 夜视能力枚举
const NightVisionModeOptions = [
    { value: 0, label: "智能模式" },
    { value: 1, label: "黑白模式" },
    { value: 2, label: "全彩模式" },
    { value: 3, label: "星光夜视" },
    { value: 4, label: "红外模式" },
]
const currentMenu = ref(1);

const globalConfig = ref({
    CameraInfo: {
        CamWorkType: 1, // 摄像机工作模式 0 普通模式 1 NVR模式
        CamList: [],
    },
})
const cameraForm = ref();
// 镜头切换 Loading（提升用户感知）
const switchingLoading = ref(false);
// 基线能力（用于新添加镜头时克隆）
const baseCameraAbility = ref({
    standard: { optional: [], selected: [] },
    custom: { optional: [], selected: [] }
});

// 统一的能力配置数据结构

const { productInfo = {} } = defineProps(["productInfo"])
const emit = defineEmits(["next"])

// 注入全局禁用状态（产品已锁定时禁止编辑）
const productDevelopCtx = inject('productDevelop', { disabled: ref(false), showNextButton: ref(true) })
const disabled = productDevelopCtx.disabled
const showNextButton = productDevelopCtx.showNextButton

// 加载状态
const loading = ref(false)
const dataLoading = ref(false)
function addStream() {
    if (disabled.value) return;
    const isFirstStream = cameraForm.value.StreamList.length === 0;
    
    // 找到当前所有StreamID中的最大值，避免删除后重新添加时ID重复
    const maxStreamId = cameraForm.value.StreamList.length > 0
        ? Math.max(...cameraForm.value.StreamList.map(s => s.StreamID))
        : -1;
    const streamId = maxStreamId + 1;
    
    cameraForm.value.StreamList.push({
        StreamID: streamId,
        SupportResolutionType: [], // 支持的分辨率类型 - 对象数组
        CurrentResolutionType: undefined, // 默认分辨率类型
        SupportEncType: [], //1:mJpg,2:H264,4:h265,32:SVAC,64:SVAC3，
        EncType: undefined,         // 真实编码类型           
        SmartEncFlag: 0,  // 智能编码开关
        FrameRate: 0, // 帧率
        KeyFrameInterval: 0, // 关键帧间隔，单位FPS
        RateType: 0, // 0 :CBR，1：VBR
        BiteRate: 0, // kbps
        WebSiteOtherParmas: {
            ResolutionList: JSON.parse(JSON.stringify(ResolutionListSource))
        },
    })
    
    // 默认第一个码流为存储码流
    if (isFirstStream) {
        cameraForm.value.RecordStreamID = streamId;
    }
}
function addLen() {
    if (disabled.value) return;
    cameraForm.value.Lens.push({
        LenID: cameraForm.value.Lens.length,
        LensType: 0, // 镜头类型 0 普通镜头 1 180°镜头 2 360°镜头
        MaxFocalLenth: 0, // 最大焦距
        MinFocalLenth: 0, // 最小焦距
    })
}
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
        MirrorType: 8, //
        NightVisionAbility: 0,//
        NightVisionSupportMode: [], // 支持的夜视模式
        NightVisionMode: 0, // 默认的夜视模式
        WDRAbility: 0,//
        WDRMode: 0, //
        HDRAbility: 0,//
        HDRMode: 0,//
        AntiFlickerAbility: 0,//
        ScanFrequery: 50,//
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
            Radius: 0,  //半径
            Angle: 0, //旋转角度
            C1X: 0, //圆心1坐标x
            C1Y: 0, // 圆心1坐标y
            C2X: 0, // 圆心2坐标x
            C2Y: 0, // 圆心2坐标y
        },
        // =============================================
        // 缺省默认字段，不需要表单填写, 一般可能是客户端APP去完善
        WatchPoint: {
            PresetID: 0, // 表示没有设置", 
            WatchTime: 0, // "回归等待时间，单位s"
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
    // 虚假延迟，增强切换感知（可按需调整时长或改为真正异步加载）
    setTimeout(() => { switchingLoading.value = false; }, 300);
}
function deleteCamera() {
    if (disabled.value) return;
    globalConfig.value.CameraInfo.CamList.splice(currentCameraIndex.value, 1)
    if (globalConfig.value.CameraInfo.CamList.length > 0) {
        currentCameraIndex.value = 0
        globalConfig.value.CameraInfo.CamList.forEach((e,i)=>{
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
        const result = await getProductDevelopConfigAPI(
            configType
        );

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
            // 处理 capabilityConfigs 数据（反向遍历 CamList）：
            // 对每个摄像头按 CamID 匹配 capabilityConfigs.subId；无匹配则使用首个配置 optional∪selected 作为默认 optional（selected 为空）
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

                // 保存基线能力（每次获取都覆盖）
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

                    // 重组每个摄像头的码流分辨率数据
                    if (Array.isArray(cam.StreamList)) {
                        cam.StreamList.forEach(stream => {
                            // 重新构建 WebSiteOtherParmas.ResolutionList，基于 ResolutionListSource
                            stream.WebSiteOtherParmas = stream.WebSiteOtherParmas || {};
                            stream.WebSiteOtherParmas.ResolutionList = JSON.parse(JSON.stringify(ResolutionListSource));

                            // 确保 SupportResolutionType 是数组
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
            // originalConfigSnapshot 已移除（确定无需保留快照）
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
            
            // 合并选择的辅助函数
            const mergeSelected = (current, backend) => {
                const map = new Map()
                current.forEach(item => map.set(item.capabilityId, item))
                backend.forEach(item => {
                    if (!map.has(item.capabilityId)) {
                        map.set(item.capabilityId, item)
                    }
                })
                return Array.from(map.values())
            }
            
            // 只更新能力列表数据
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

                // 更新基线能力
                baseCameraAbility.value.standard.optional = JSON.parse(JSON.stringify(defaultStandardOptional));
                baseCameraAbility.value.custom.optional = JSON.parse(JSON.stringify(defaultCustomOptional));

                // 只更新每个摄像头的能力 optional 和 selected，不覆盖其他配置
                globalConfig.value.CameraInfo.CamList.forEach(cam => {
                    const matched = capabilityConfigs.find(c => c.subId === cam.CamID);
                    if (matched) {
                        // 更新 optional 列表
                        cam.standard.optional = matched.standard?.optional || [];
                        cam.custom.optional = matched.custom?.optional || [];
                        // 合并 selected：保留用户选择 + 后端新增
                        cam.standard.selected = mergeSelected(
                            cam.standard.selected,
                            matched.standard?.selected || []
                        );
                        cam.custom.selected = mergeSelected(
                            cam.custom.selected,
                            matched.custom?.selected || []
                        );
                    } else {
                        // 无匹配时更新 optional，保留用户已选择的 selected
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

// 监听 ready 变化，数据就绪后获取配置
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
            console.log(JSON.parse(JSON.stringify(camera)))
            camera.Lens?.forEach((lens, i) => {
                lens.LenID = i
            })
            const recordStreamIndex = camera.StreamList?.findIndex(stream => stream.StreamID === camera.RecordStreamID);
            camera.StreamList?.forEach((stream, i) => {
                stream.StreamID = i
            });
            if(recordStreamIndex !== -1){
                camera.RecordStreamID = camera.StreamList?.[recordStreamIndex].StreamID;
            }else{
                camera.RecordStreamID = undefined
            }
        });
        console.log(cleanedConfig)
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

        await saveProductDevelopConfigAPI(submitData);
        // 保存成功后跳转到下一个tab（麦克风配置）
        emit('next', '2');
    } catch (error) {
        console.error('保存失败:', error);
        message.error('保存失败，请重试');
    } finally {
        loading.value = false;
    }
}

// 处理分辨率选择变化
function onResolutionChange(stream, resolutionType, checked) {
    if (checked) {
        // 添加分辨率
        const resolution = stream.WebSiteOtherParmas.ResolutionList.find(r => r.ResolutionType === resolutionType)
        if (resolution && !stream.SupportResolutionType.find(r => r.ResolutionType === resolutionType)) {
            stream.SupportResolutionType.push({
                ResolutionType: resolutionType,
                ResolutionName: ""
            })
        }
    } else {
        // 移除分辨率
        stream.SupportResolutionType = stream.SupportResolutionType.filter(r => r.ResolutionType !== resolutionType)

        // 检查被移除的分辨率是否是当前默认分辨率，如果是则清除默认分辨率
        if (stream.CurrentResolutionType === resolutionType) {
            stream.CurrentResolutionType = undefined

        }
    }
}

// 设置默认分辨率
function setDefaultResolution(stream, resolutionType) {
    stream.CurrentResolutionType = resolutionType
}

// 检查分辨率是否被选择
function isResolutionSelected(stream, resolutionType) {
    return stream.SupportResolutionType.some(r => r.ResolutionType === resolutionType)
}

// 获取编码类型选项（供 a-select 使用）
function getEncTypeOptions() {
    return Object.keys(EncTypeOptions).map(key => ({
        value: parseInt(key),
        label: EncTypeOptions[key]
    }))
}

// 移除非平台 userConfig 结构

</script>

<template>
    <div class="lens-config-container flex flex-col">
        <a-spin :spinning="dataLoading">
        <!-- 顶部操作按钮 -->
        <div v-if="showNextButton" class="mb-16 pb-6 flex justify-center items-center gap-4">
            <a-button class="w-160" @click="emit('next', '2')">
                <template #icon><ArrowRightOutlined /></template>
                跳过
            </a-button>
            <a-button type="primary" class="w-160" v-if="!disabled" @click="saveConfig" :loading="loading">
                <template #icon><SaveOutlined /></template>
                {{ loading ? '保存中...' : '保存,下一步' }}
            </a-button>
        </div>

        <!-- 全局配置：仅在已添加至少一个摄像头时显示 -->
        <div class="config-section" v-if="globalConfig.CameraInfo.CamList && globalConfig.CameraInfo.CamList.length > 0">
            <a-spin :spinning="switchingLoading">
                <a-divider title-placement="start">
                    <SettingOutlined />
                    <span class="section-title">全局配置</span>
                </a-divider>
                <a-form-item label="摄像机工作模式" class="camera-work-mode">
                    <a-radio-group v-model:value="globalConfig.CameraInfo.CamWorkType" :disabled="disabled"
                        :options="[
                            { value: 1, label: '独立工作' },
                            { value: 0, label: '联动工作' },
                        ]" />
                </a-form-item>
            </a-spin>
        </div>

        <!-- 单目配置 -->
        <div class="config-section">
            <a-spin :spinning="switchingLoading">
                <a-divider title-placement="start">
                    <CameraOutlined />
                    <span class="section-title">单目配置</span>
                </a-divider>

                <!-- 配置操作区域 -->
                <div class="config-actions flex items-center">
                    <h3 v-if="cameraForm" class="mr-14">Camera_ {{ cameraForm.CamID + 1 }}</h3>
                    <a-dropdown :trigger="['click']" class="mr-auto" :menu="{ items: globalConfig.CameraInfo.CamList.map(item => ({ key: `${item.CamID}`, label: `Camera_${item.CamID + 1}` })) }" @menu-click="({ key }) => switchCamera(globalConfig.CameraInfo.CamList[Number(key)])">
                        <a-button type="primary" size="small">
                            <ControlOutlined />
                            切换镜头
                            <ArrowDownOutlined />
                        </a-button>
                    </a-dropdown>
                    <a-button type="link" danger class="ml-auto mr-16" v-if="cameraForm && !disabled"
                        @click="deleteCamera"><template #icon><DeleteOutlined /></template>删除</a-button>
                    <a-button type="link" v-if="!disabled" @click="addCamera">
                        <template #icon><PlusOutlined /></template>
                        添加镜头
                    </a-button>
                </div>

                <!-- 配置内容区域 -->
                <div class="config-content" v-if="cameraForm">
                    <a-segmented class="camera-menu" v-model:value="currentMenu" orientation="vertical" :options="cameraOption" size="middle" />

                    <div class="config-main">
                        <div class="config-scrollbar" style="height: 500px; overflow-y: auto">
                            <div class="config-form-container">
                                <a-form :label-col="{ flex: '140px' }" class="camera-form" :model="cameraForm" :disabled="disabled">
                                    <template v-if="currentMenu === 1">
                                        <div class="add-item-section" v-if="!disabled">
                                            <a-button type="primary" @click="addLen" size="small">
                                                <template #icon><PlusOutlined /></template>
                                                添加镜头
                                            </a-button>
                                        </div>

                                        <template v-for="(item, index) in cameraForm.Lens" :key="index">
                                            <a-card class="lens-item-card" hoverable>
                                                <template #title>
                                                    <div class="lens-header">
                                                        <span class="lens-title mr-auto">镜头 {{ index + 1 }}</span>
                                                        <a-button v-if="!disabled" type="danger" size="small"
                                                            @click="() => { cameraForm.Lens.splice(index, 1) }"><template #icon><DeleteOutlined /></template>删除</a-button>
                                                    </div>
                                                </template>
                                                <a-form-item label="镜头类型">
                                                    <a-select v-model:value="item.LensType" placeholder="请选择镜头类型"
                                                        :options="[
                                                            { value: 0, label: '普通镜头' },
                                                            { value: 1, label: '180°镜头' },
                                                            { value: 2, label: '360°镜头' },
                                                        ]" />
                                                </a-form-item>
                                                <a-row :gutter="16">
                                                    <a-col :span="12">
                                                        <a-form-item label="最大焦距">
                                                            <a-input-number v-model:value="item.MaxFocalLenth"
                                                                style="width: 100%" />
                                                        </a-form-item>
                                                    </a-col>
                                                    <a-col :span="12">
                                                        <a-form-item label="最小焦距">
                                                            <a-input-number v-model:value="item.MinFocalLenth"
                                                                style="width: 100%" />
                                                        </a-form-item>
                                                    </a-col>
                                                </a-row>
                                            </a-card>
                                        </template>
                                    </template>
                                    <template v-if="currentMenu === 2">
                                        <a-form-item label="是否支持PTZ">
                                            <a-radio-group v-model:value="cameraForm.PTZAbility"
                                                :options="[
                                                    { value: 1, label: '支持' },
                                                    { value: 0, label: '不支持' },
                                                ]" />
                                        </a-form-item>
                                        <a-form-item label="PTZ能力">
                                            <a-checkbox-group v-model:value="cameraForm.SupportPTZMode"
                                                :options="[
                                                    { value: 1, label: '平移' },
                                                    { value: 2, label: '倾斜' },
                                                    { value: 4, label: '变焦' },
                                                ]" />
                                        </a-form-item>
                                        <a-row
                                            v-if="Array.isArray(cameraForm.SupportPTZMode) && cameraForm.SupportPTZMode.includes(4)">
                                            <a-col :span="8">
                                                <a-form-item label="最大放大倍数">
                                                    <a-input-number
                                                        v-model:value="cameraForm.MaxZoomValue" />
                                                </a-form-item>
                                            </a-col>
                                            <a-col :span="8">
                                                <a-form-item label="最小放大倍数">
                                                    <a-input-number
                                                        v-model:value="cameraForm.MinZoomValue" />
                                                </a-form-item>
                                            </a-col>
                                            <a-col :span="8">
                                                <a-form-item label="默认放大倍数">
                                                    <a-input-number
                                                        v-model:value="cameraForm.ZoomValue" />
                                                </a-form-item>
                                            </a-col>
                                        </a-row>
                                        <a-form-item label="是否支持预置位">
                                            <a-radio-group v-model:value="cameraForm.SetPresetAbility"
                                                :options="[
                                                    { value: 1, label: '支持' },
                                                    { value: 0, label: '不支持' },
                                                ]" />
                                        </a-form-item>
                                        <a-form-item label="是否支持自动巡航">
                                            <a-radio-group v-model:value="cameraForm.CruiseAbility"
                                                :options="[
                                                    { value: 1, label: '支持' },
                                                    { value: 0, label: '不支持' },
                                                ]" />
                                        </a-form-item>
                                        <a-form-item label="空间定位能力">
                                            <a-radio-group v-model:value="cameraForm.PositionAbility"
                                                :options="[
                                                    { value: 0, label: '不支持' },
                                                    { value: 1, label: '支持3D居中' },
                                                    { value: 2, label: '支持3D定位' },
                                                ]" />
                                        </a-form-item>
                                        <a-form-item label="PTZ转速">
                                            <a-radio-group v-model:value="cameraForm.PTZSpeedAbility"
                                                :options="[
                                                    { value: 1, label: '支持' },
                                                    { value: 0, label: '不支持' },
                                                ]" />
                                        </a-form-item>
                                    </template>
                                    <template v-if="currentMenu === 3">
                                        <div class="add-item-section" v-if="!disabled">
                                            <a-button type="primary" @click="addStream" size="small">
                                                <template #icon><PlusOutlined /></template>
                                                添加码流
                                            </a-button>
                                        </div>

                                        <template v-for="(item, index) in cameraForm.StreamList" :key="index">
                                            <a-card class="stream-item-card" hoverable>
                                                <template #title>
                                                    <div class="stream-header">
                                                        <span class="stream-title">码流 {{ index + 1 }}</span>
                                                        <a-tag v-if="cameraForm.RecordStreamID === item.StreamID" color="success" class="ml-8">存储码流</a-tag>
                                                        <a-button v-if="!disabled" class="mr-auto" type="primary"
                                                            size="small"
                                                            @click="cameraForm.RecordStreamID = item.StreamID; message.success('已设为存储码流');"><template #icon><SettingOutlined /></template>设为存储码流</a-button>
                                                        <a-button v-if="!disabled" class="ml-auto" type="danger"
                                                            size="small"
                                                            @click="() => { cameraForm.StreamList.splice(index, 1) }"><template #icon><DeleteOutlined /></template>删除</a-button>
                                                    </div>
                                                </template>
                                                <a-form-item label="支持的分辨率及描述">
                                                    <div class="resolution-list">
                                                        <div v-for="option in item.WebSiteOtherParmas.ResolutionList"
                                                            :key="option.ResolutionType" class="resolution-item">
                                                            <a-checkbox
                                                                :checked="isResolutionSelected(item, option.ResolutionType)"
                                                                @change="(e) => onResolutionChange(item, option.ResolutionType, e.target.checked)">
                                                                <div class="flex items-center">
                                                                    <div class="w-80 flex items-center">{{ option.label
                                                                    }}</div>
                                                                    <a-input
                                                                        v-if="isResolutionSelected(item, option.ResolutionType)"
                                                                        class="w-120 ml-8"
                                                                        v-model:value="item.SupportResolutionType.find(r => r.ResolutionType === option.ResolutionType).ResolutionName"
                                                                        placeholder="分辨率描述" />
                                                                </div>
                                                            </a-checkbox>
                                                        </div>
                                                    </div>
                                                </a-form-item>
                                                <a-form-item label="默认分辨率">
                                                    <a-select placeholder="请选择默认分辨率" v-model:value="item.CurrentResolutionType"
                                                        @change="(value) => setDefaultResolution(item, value)"
                                                        :options="item.SupportResolutionType.map(resolution => ({ value: resolution.ResolutionType, label: item.WebSiteOtherParmas.ResolutionList.find(r => r.ResolutionType === resolution.ResolutionType)?.label }))" />
                                                </a-form-item>
                                                <a-row :gutter="16">
                                                    <a-col :span="12">
                                                        <a-form-item label="码率控制类型">
                                                            <a-radio-group v-model:value="item.RateType"
                                                                :options="[
                                                                    { value: 0, label: 'CBR' },
                                                                    { value: 1, label: 'VBR' },
                                                                ]" />
                                                        </a-form-item>
                                                    </a-col>
                                                    <a-col :span="12">
                                                        <a-form-item label="码率值kbps">
                                                            <a-input-number
                                                                v-model:value="item.BiteRate" :precision="0"
                                                                style="width: 100%"></a-input-number>
                                                        </a-form-item>
                                                    </a-col>
                                                </a-row>
                                                <a-form-item label="支持码率类型">
                                                    <a-checkbox-group v-model:value="item.SupportEncType"
                                                        :options="getEncTypeOptions()" />
                                                </a-form-item>
                                                <a-form-item label="默认编码类型">
                                                    <a-select v-model:value="item.EncType"
                                                        :options="item.SupportEncType.map(encKey => ({ value: parseInt(`${encKey}`), label: EncTypeOptions[encKey] }))" />
                                                </a-form-item>
                                                <a-form-item label="智能编码">
                                                    <a-switch v-model:checked="item.SmartEncFlag" :checked-value="1"
                                                        :un-checked-value="0" />
                                                </a-form-item>

                                                <a-row :gutter="16">
                                                    <a-col :span="12">
                                                        <a-form-item label="关键帧间隔">
                                                            <a-input-number v-model:value="item.KeyFrameInterval" :precision="0"
                                                                style="width: 100%">
                                                                <template #suffix>fps</template>
                                                            </a-input-number>
                                                        </a-form-item>
                                                    </a-col>
                                                    <a-col :span="12">
                                                        <a-form-item label="帧率">
                                                            <a-input-number
                                                                v-model:value="item.FrameRate" style="width: 100%">
                                                                <template #suffix>FPS</template>
                                                            </a-input-number>
                                                        </a-form-item>
                                                    </a-col>
                                                </a-row>
                                            </a-card>
                                        </template>
                                    </template>


                                    <template v-if="currentMenu === 4">

                                        <a-form-item label="图像翻转">
                                            <a-radio-group v-model:value="cameraForm.InversionAbility"
                                                :options="[
                                                    { value: 1, label: '支持' },
                                                    { value: 0, label: '不支持' },
                                                ]" />
                                        </a-form-item>
                                        <a-form-item label="默认状态" v-if="cameraForm.InversionAbility === 1">
                                            <a-radio-group v-model:value="cameraForm.InversionType"
                                                :options="[
                                                    { value: 1, label: '正放' },
                                                    { value: 2, label: '倒置' },
                                                ]" />
                                        </a-form-item>
                                        <a-form-item label="镜像能力">
                                            <a-radio-group v-model:value="cameraForm.MirrorAbility"
                                                :options="[
                                                    { value: 1, label: '支持' },
                                                    { value: 0, label: '不支持' },
                                                ]" />
                                        </a-form-item>
                                        <a-form-item label="图像镜像" v-if="cameraForm.MirrorAbility">
                                            <a-radio-group v-model:value="cameraForm.MirrorType"
                                                :options="[
                                                    { value: 4, label: '打开' },
                                                    { value: 8, label: '关闭' },
                                                ]" />
                                        </a-form-item>
                                        <a-form-item label="是否支持夜视能力">
                                            <a-radio-group v-model:value="cameraForm.NightVisionAbility"
                                                :options="[
                                                    { value: 0, label: '不支持' },
                                                    { value: 1, label: '支持' },
                                                ]" />
                                        </a-form-item>
                                        <a-form-item label="支持的夜视能力" v-if="cameraForm.NightVisionAbility">
                                            <a-checkbox-group v-model:value="cameraForm.NightVisionSupportMode"
                                                :options="NightVisionModeOptions" />
                                        </a-form-item>
                                        <a-form-item label="默认的夜视能力"
                                            v-if="cameraForm.NightVisionAbility && cameraForm.NightVisionSupportMode && cameraForm.NightVisionSupportMode.length > 0">
                                            <a-select v-model:value="cameraForm.NightVisionMode"
                                                :options="cameraForm.NightVisionSupportMode.map(supportedMode => ({ value: supportedMode, label: NightVisionModeOptions.find(opt => opt.value === supportedMode)?.label }))" />
                                        </a-form-item>
                                        <a-form-item label="宽动态">
                                            <a-radio-group v-model:value="cameraForm.WDRAbility"
                                                :options="[
                                                    { value: 1, label: '支持' },
                                                    { value: 0, label: '不支持' },
                                                ]" />
                                        </a-form-item>
                                        <a-form-item label="默认状态" v-if="cameraForm.WDRAbility === 1">
                                            <a-switch v-model:checked="cameraForm.WDRMode" :checked-value="1"
                                                :un-checked-value="0"></a-switch>
                                        </a-form-item>
                                        <a-form-item label="高动态">
                                            <a-radio-group v-model:value="cameraForm.HDRAbility"
                                                :options="[
                                                    { value: 1, label: '支持' },
                                                    { value: 0, label: '不支持' },
                                                ]" />
                                        </a-form-item>
                                        <a-form-item label="默认状态" v-if="cameraForm.HDRAbility === 1">
                                            <a-switch v-model:checked="cameraForm.HDRMode" :checked-value="1"
                                                :un-checked-value="0"></a-switch>
                                        </a-form-item>
                                        <a-form-item label="抗闪烁">
                                            <a-radio-group v-model:value="cameraForm.AntiFlickerAbility"
                                                :options="[
                                                    { value: 1, label: '支持' },
                                                    { value: 0, label: '不支持' },
                                                ]" />
                                        </a-form-item>
                                        <a-form-item label="默认扫描频率" v-if="cameraForm.AntiFlickerAbility === 1">
                                            <a-radio-group v-model:value="cameraForm.ScanFrequery"
                                                :options="[
                                                    { value: 50, label: '50' },
                                                    { value: 60, label: '60' },
                                                ]" />
                                        </a-form-item>
                                    </template>
                                    <template v-if="currentMenu === 5">
                                        <a-form-item label="是否支持隐私区域">
                                            <a-radio-group v-model:value="cameraForm.PrivacyMaskAbility"
                                                :options="[
                                                    { value: 1, label: '支持' },
                                                    { value: 0, label: '不支持' },
                                                ]" />
                                        </a-form-item>
                                    </template>
                                    <template v-if="currentMenu === 6">
                                        <a-form-item label="水印能力">
                                            <a-radio-group v-model:value="cameraForm.ShowOSDAbility"
                                                :options="[
                                                    { value: 1, label: '设备水印' },
                                                    { value: 0, label: 'App水印' },
                                                ]" />
                                        </a-form-item>
                                        <a-form-item label="是否支持自定义水印">
                                            <a-radio-group v-model:value="cameraForm.CustomOSDAbility"
                                                :options="[
                                                    { value: 1, label: '支持' },
                                                    { value: 0, label: '不支持' },
                                                ]" />
                                        </a-form-item>
                                        <a-form-item label="水印内容" v-if="cameraForm.CustomOSDAbility === 1">
                                            <a-input v-model:value="cameraForm.CustomOSDName" />
                                        </a-form-item>
                                        <a-form-item label="水印位置" v-if="cameraForm.CustomOSDAbility === 1">
                                            <a-radio-group v-model:value="cameraForm.CustomOSDPosition"
                                                :options="[
                                                    { value: 0, label: '设备默认' },
                                                    { value: 1, label: '左上' },
                                                    { value: 2, label: '左下' },
                                                    { value: 3, label: '右上' },
                                                    { value: 4, label: '右下' },
                                                ]" />
                                        </a-form-item>
                                        <a-form-item label="是否默认打开水印" v-if="cameraForm.CustomOSDAbility === 1">
                                            <a-switch v-model:checked="cameraForm.CustomOSDSwitch" :checked-value="1"
                                                :un-checked-value="0"></a-switch>
                                        </a-form-item>
                                        <a-form-item label="LOGO水印开关能力">
                                            <a-radio-group v-model:value="cameraForm.OSDLogoSwitchAbility"
                                                :options="[
                                                    { value: 1, label: '支持' },
                                                    { value: 0, label: '不支持' },
                                                ]" />
                                        </a-form-item>
                                    </template>
                                    <template v-if="currentMenu === 7">
                                        <a-form-item label="鱼眼矫正">
                                            <div class="flex flex-col">
                                                <a-radio-group v-model:value="cameraForm.RectifyAbility"
                                                    :options="[
                                                        { value: 1, label: '设备矫正' },
                                                        { value: 0, label: 'App矫正' },
                                                    ]" />
                                                <div class="form-tip">如设备不支持此能力，则APP会进行矫正处理</div>
                                            </div>
                                        </a-form-item>
                                        <a-form-item label="鱼眼参数设置" v-if="cameraForm.RectifyAbility === 0">
                                            <a-divider>有效圆形区域</a-divider>
                                            <a-row :gutter="24">
                                                <a-col :span="12">
                                                    <a-form-item label="半径">
                                                        <a-input-number
                                                            v-model:value="cameraForm.Circle.Radius" />
                                                    </a-form-item>
                                                </a-col>
                                                <a-col :span="12">
                                                    <a-form-item label="旋转角度">
                                                        <a-input-number
                                                            v-model:value="cameraForm.Circle.Angle" />
                                                    </a-form-item>
                                                </a-col>
                                                <a-col :span="12" class="mt-12">
                                                    <a-form-item label="圆心1坐标X">
                                                        <a-input-number
                                                            v-model:value="cameraForm.Circle.C1X" />
                                                    </a-form-item>
                                                </a-col>
                                                <a-col :span="12" class="mt-12">
                                                    <a-form-item label="圆心1坐标Y">
                                                        <a-input-number
                                                            v-model:value="cameraForm.Circle.C1Y" />
                                                    </a-form-item>
                                                </a-col>
                                                <a-col :span="12" class="mt-12">
                                                    <a-form-item label="圆心2坐标X">
                                                        <a-input-number
                                                            v-model:value="cameraForm.Circle.C2X" />
                                                    </a-form-item>
                                                </a-col>
                                                <a-col :span="12" class="mt-12">
                                                    <a-form-item label="圆心2坐标Y">
                                                        <a-input-number
                                                            v-model:value="cameraForm.Circle.C2Y" />
                                                    </a-form-item>
                                                </a-col>
                                            </a-row>
                                            <a-divider>畸变参数</a-divider>

                                            <a-row :gutter="24">
                                                <a-col :span="12">
                                                    <a-form-item label="内参焦距fx">
                                                        <a-input-number
                                                            v-model:value="cameraForm.Circle.Radius" />
                                                    </a-form-item>
                                                </a-col>
                                                <a-col :span="12">
                                                    <a-form-item label="内参焦距fy">
                                                        <a-input-number
                                                            v-model:value="cameraForm.Circle.Angle" />
                                                    </a-form-item>
                                                </a-col>
                                                <a-col :span="24" class="mt-12">
                                                    <a-form-item label="经向畸变系数k1">
                                                        <a-input-number
                                                            v-model:value="cameraForm.Circle.C1X" />
                                                    </a-form-item>
                                                </a-col>
                                                <a-col :span="24" class="mt-12">
                                                    <a-form-item label="经向畸变系数k2">
                                                        <a-input-number
                                                            v-model:value="cameraForm.Circle.C1Y" />
                                                    </a-form-item>
                                                </a-col>
                                                <a-col :span="24" class="mt-12">
                                                    <a-form-item label="缩放因子">
                                                        <a-input-number
                                                            v-model:value="cameraForm.Circle.C2X" />
                                                    </a-form-item>
                                                </a-col>
                                            </a-row>

                                        </a-form-item>
                                    </template>

                                    <template v-if="currentMenu === 8">
                                        <a-form-item label="抓图能力">
                                            <a-radio-group v-model:value="cameraForm.SnapPicAbility"
                                                :options="[
                                                    { value: 1, label: '支持' },
                                                    { value: 0, label: '不支持' },
                                                ]" />
                                        </a-form-item>
                                        <a-form-item label="人形坐标写入">
                                            <a-radio-group v-model:value="cameraForm.HumanRgnAbility"
                                                :options="[
                                                    { value: 1, label: '支持' },
                                                    { value: 0, label: '不支持' },
                                                ]" />
                                        </a-form-item>
                                        <a-form-item label="是否是合成流">
                                            <a-radio-group v-model:value="cameraForm.CombineFlag"
                                                :options="[
                                                    { value: 1, label: '支持' },
                                                    { value: 0, label: '不支持' },
                                                ]" />
                                            <div class="form-tip">如果app上需要画中画功能，设备需要支持合成流</div>
                                        </a-form-item>

                                    </template>
                                </a-form>
                            </div>
                        </div>
                    </div>
                </div>
            </a-spin>
        </div>

        <bindAbility v-if="cameraForm" :disabled="disabled" v-model:standard-table="cameraForm.standard"
            v-model:custom-table="cameraForm.custom" :product-info="productInfo" @refresh="refreshAbilityList" />
        </a-spin>
    </div>
</template>

<style scoped>
/* 整体容器样式 */
.lens-config-container {
    position: relative;
    width: 100%;
}

/* 保存按钮容器 */
.save-button-container {
    margin-left: auto;
    margin-bottom: 24px;
}

/* 主容器样式 */
.camera-config-card {
    border-radius: 12px;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
}

/* 配置区块样式 */
.config-section {
    margin-bottom: 24px;
    padding: 16px;
    background: #fafbfc;
    border-radius: 8px;
    border: 1px solid #e4e7ed;
}

/* 区块标题样式 */
.section-title {
    font-size: 16px;
    font-weight: 600;
    color: #303133;
    margin-left: 8px;
}

/* 摄像机工作模式样式 */
.camera-work-mode {
    margin-bottom: 0;
}

/* 配置操作区域 */
.config-actions {
    margin-bottom: 16px;
    padding: 12px;
    background: #ffffff;
    border-radius: 6px;
    border: 1px solid #dcdfe6;
}

/* 配置内容布局 */
.config-content {
    display: flex;
    gap: 16px;
    background: #ffffff;
    border-radius: 8px;
    border: 1px solid #dcdfe6;
    overflow: hidden;
}

/* 左侧菜单选项高度放大（与产品端 device.vue 一致） */
.camera-menu :deep(.ant-segmented-item) {
    height: 44px;
    line-height: 44px;
    padding: 0 16px;
    font-size: 14px;
}

.camera-menu :deep(.ant-segmented-item-label) {
    line-height: 44px;
    min-height: 44px;
}

/* 侧边栏样式 */
.config-sidebar {
    width: 200px;
    background: #f5f7fa;
    border-right: 1px solid #e4e7ed;
}

.config-menu {
    height: 500px;
    background: transparent;
}

/* 主内容区域 */
.config-main {
    flex: 1;
    min-width: 0;
}

.config-scrollbar {
    background: #ffffff;
}

.config-form-container {
    padding: 24px;
}

/* 添加项目区域 */
.add-item-section {
    margin-bottom: 20px;
    padding: 16px;
    background: #f0f9ff;
    border: 2px dashed #409eff;
    border-radius: 8px;
    text-align: center;
    position: sticky;
    top: 24px;
    z-index: 10;
}

/* 镜头项目卡片 */
.lens-item-card,
.stream-item-card {
    margin-bottom: 16px;
    border-radius: 8px;
    transition: all 0.3s ease;
}

.lens-item-card:hover,
.stream-item-card:hover {
    transform: translateY(-2px);
    box-shadow: 0 8px 24px rgba(0, 0, 0, 0.12);
}

.lens-header,
.stream-header {
    display: flex;
    /* justify-content: space-between; */
    align-items: center;
}

.lens-title,
.stream-title {
    font-size: 16px;
    font-weight: 600;
    color: #303133;
}

/* 提示文本样式 */
.form-tip {
    font-size: 12px;
    color: #909399;
    margin-top: 4px;
    line-height: 1.4;
}

/* 分辨率列表样式 */
.resolution-list {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
    gap: 12px;
    width: 100%;
}

.resolution-item {
    margin-bottom: 12px;
}

/* 保存按钮样式 */
.save-btn {
    display: flex;
    justify-content: center;
    margin-top: 20px;
    padding: 20px 0;
}
</style>
