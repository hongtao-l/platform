<script setup>
import { PlusOutlined, SettingOutlined, ArrowDownOutlined, ControlOutlined, ArrowRightOutlined, SaveOutlined, DeleteOutlined } from "@antdv-next/icons"
import { App } from 'antdv-next'
import { ref, watch, inject } from "vue"
import bindAbility from './bindAbility.vue'

const { message } = App.useApp()

const { saveProductDevelopConfigAPI, getProductDevelopConfigAPI, ready } = inject('productDevelop')

// 批量保存触发器 — 当顶部保存按钮点击时自动提交当前 tab 数据
const collectTrigger = inject("collectTrigger", ref(0))
watch(collectTrigger, () => { if (collectTrigger.value) saveConfig() })
const configType = 3

const microphoneOption = [
    {
        label: "麦克风参数配置",
        value: 1
    },
    {
        label: "音频码流配置",
        value: 2
    }
]

const AudioEncTypeOptions = {
    1: "PCM",
    2: "G711A",
    4: "G711U",
    8: "AAC",
    16: "MP3"
}

const currentMenu = ref(1);

const globalConfig = ref({
    MicphoneInfo: {
        MicList: [],
    },
    // 新增：能力配置
    standardAbilities: [], // 标准能力列表
    customAbilities: [], // 自定义能力列表
})
const microphoneForm = ref();
// 切换麦克风 Loading（提升切换感知）
const switchingLoading = ref(false);
// 基线能力（用于新添加 Microphone 时克隆）
const baseMicrophoneAbility = ref({
    standard: { optional: [], selected: [] },
    custom: { optional: [], selected: [] }
});


// 统一能力：直接放在每个麦克风的 standard/custom 中；无需全局非平台表
const bindAbilityRef = ref()
const { productInfo = {} } = defineProps(["productInfo"])
const emit = defineEmits(["next"])
// 注入上层提供的禁用状态对象（productDevelop.disabled），默认 false
const productDevelopCtx = inject('productDevelop', { disabled: ref(false), showNextButton: ref(true) })
const disabled = productDevelopCtx?.disabled || ref(false)
const showNextButton = productDevelopCtx?.showNextButton || ref(true)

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
                    globalConfig.value = { ...globalConfig.value, ...parsedConfig };
                } catch (e) { /* ignore */ }
            }
            // 分配能力（按 subId 匹配 MicID，不匹配使用首个配置 optional∪selected 做 fallback optional，selected 置空）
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

                // 保存基线（每次获取都覆盖）
                baseMicrophoneAbility.value.standard.optional = JSON.parse(JSON.stringify(defaultStandardOptional));
                baseMicrophoneAbility.value.custom.optional = JSON.parse(JSON.stringify(defaultCustomOptional));

                globalConfig.value.MicphoneInfo.MicList.forEach(mic => {
                    const matched = capabilityConfigs.find(c => c.subId === mic.MicID);
                    if (matched) {
                        mic.standard = matched.standard || { optional: [], selected: [] };
                        mic.custom = matched.custom || { optional: [], selected: [] };
                    } else {
                        mic.standard = { optional: JSON.parse(JSON.stringify(defaultStandardOptional)), selected: [] };
                        mic.custom = { optional: JSON.parse(JSON.stringify(defaultCustomOptional)), selected: [] };
                    }
                });
            }
            if (globalConfig.value.MicphoneInfo.MicList.length > 0) {
                microphoneForm.value = globalConfig.value.MicphoneInfo.MicList[0];
                currentMicrophoneIndex.value = 0;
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
                baseMicrophoneAbility.value.standard.optional = JSON.parse(JSON.stringify(defaultStandardOptional));
                baseMicrophoneAbility.value.custom.optional = JSON.parse(JSON.stringify(defaultCustomOptional));

                // 只更新每个麦克风的能力 optional 和 selected，不覆盖其他配置
                globalConfig.value.MicphoneInfo.MicList.forEach(mic => {
                    const matched = capabilityConfigs.find(c => c.subId === mic.MicID);
                    if (matched) {
                        // 更新 optional 列表
                        mic.standard.optional = matched.standard?.optional || [];
                        mic.custom.optional = matched.custom?.optional || [];
                        // 合并 selected：保留用户选择 + 后端新增
                        mic.standard.selected = mergeSelected(
                            mic.standard.selected,
                            matched.standard?.selected || []
                        );
                        mic.custom.selected = mergeSelected(
                            mic.custom.selected,
                            matched.custom?.selected || []
                        );
                    } else {
                        // 无匹配时更新 optional，保留用户已选择的 selected
                        mic.standard.optional = JSON.parse(JSON.stringify(defaultStandardOptional));
                        mic.custom.optional = JSON.parse(JSON.stringify(defaultCustomOptional));
                    }
                });
            }
        }
    } catch (error) {
        console.error('刷新能力列表失败:', error);
    }
};

// 加载状态
const loading = ref(false)
const dataLoading = ref(false)

function addMicrophone() {
    if (disabled.value) return;
    const item = {
        MicID: globalConfig.value.MicphoneInfo.MicList.length,
        SetVolumeAbility: 0,
        MicStatus: 0,
        Volume: 0,
        SampleRate: 8000,
        Channel: 1,
        Depth: 16,
        StreamList: [],
        standard: { optional: JSON.parse(JSON.stringify(baseMicrophoneAbility.value.standard.optional || [])), selected: [] },
        custom: { optional: JSON.parse(JSON.stringify(baseMicrophoneAbility.value.custom.optional || [])), selected: [] }
    }
    microphoneForm.value = item;
    globalConfig.value.MicphoneInfo.MicList.push(item);
}

function addStream() {
    if (disabled.value) return;
    microphoneForm.value.StreamList.push({
        StreamID: microphoneForm.value.StreamList.length,
        SupportEncType: [], // 编码能力类型 1: pcm, 2: G711A, 4: g711u, 8: AAC, 16: MP3
        EncType: undefined, // 当前编码类型
    })
}

// 处理编码类型选择变化
function onEncTypeChange(stream, encType, checked) {
    if (!checked) {
        // 如果取消勾选的编码类型和当前默认编码类型一致，则清除默认编码类型
        if (stream.EncType === encType) {
            stream.EncType = undefined
        }
    }
}

const currentMicrophoneIndex = ref(0);
function switchMicrophone(item) {
    switchingLoading.value = true;
    currentMicrophoneIndex.value = item.MicID;
    microphoneForm.value = globalConfig.value.MicphoneInfo.MicList[currentMicrophoneIndex.value];
    setTimeout(() => { switchingLoading.value = false; }, 300);
}

function deleteMicrophone() {
    if (disabled.value) return;
    globalConfig.value.MicphoneInfo.MicList.splice(currentMicrophoneIndex.value, 1)
    if (globalConfig.value.MicphoneInfo.MicList.length > 0) {
        currentMicrophoneIndex.value = 0
        globalConfig.value.MicphoneInfo.MicList.forEach((e,i)=>{
            e.MicID = i
        })
        microphoneForm.value = globalConfig.value.MicphoneInfo.MicList[currentMicrophoneIndex.value]
    } else {
        microphoneForm.value = undefined
    }
}

const saveConfig = async () => {
    if (loading.value || disabled.value) return;

    loading.value = true;
    try {
        const submitData = {
            configType: configType,
            configJson: "",
            capabilitySelectedList: []
        };

        const cleanedConfig = JSON.parse(JSON.stringify(globalConfig.value));
        if (cleanedConfig.MicphoneInfo && cleanedConfig.MicphoneInfo.MicList) {
            cleanedConfig.MicphoneInfo.MicList = cleanedConfig.MicphoneInfo.MicList.map(mic => {
                const { standard, custom, ...micWithoutCapabilities } = mic;
                return micWithoutCapabilities;
            });
        }
        cleanedConfig.MicphoneInfo.MicList.forEach((camera, i) => {
            camera.MicID = i
            camera.StreamList.forEach((stream, i) => {
                stream.StreamID = i
            });
        });
        submitData.configJson = JSON.stringify(cleanedConfig);

        const allSelectedCapabilities = [];
        globalConfig.value.MicphoneInfo.MicList.forEach(mic => {
            const micId = mic.MicID;
            const pushWithSubId = (arr) => {
                if (!Array.isArray(arr)) return;
                arr.forEach(item => {
                    if (item == null) return;
                    if (typeof item === 'object') {
                        allSelectedCapabilities.push({ ...item, subId: micId });
                    } else {
                        allSelectedCapabilities.push({ value: item, subId: micId });
                    }
                });
            };
            pushWithSubId(mic.standard?.selected);
            pushWithSubId(mic.custom?.selected);
        });
        submitData.capabilitySelectedList = allSelectedCapabilities;

        await saveProductDevelopConfigAPI(submitData);
        // 保存成功后跳转到下一个tab（屏显配置）
        emit('next', '3');
    } catch (error) {
        console.error('保存失败:', error);
        message.error('保存失败，请重试');
    } finally {
        loading.value = false;
    }
}

// 获取音频编码类型选项
function getAudioEncTypeOptions() {
    return Object.keys(AudioEncTypeOptions).map(key => ({
        value: parseInt(key),
        label: AudioEncTypeOptions[key]
    }))
}

// 监听 ready 变化，数据就绪后获取配置
watch(ready, (val) => {
    if (val) getConfigData();
}, { immediate: true });

</script>

<template>
    <div class="microphone-config-container flex flex-col">
        <a-spin :spinning="dataLoading">
        <!-- 顶部操作按钮 -->
        <div v-if="showNextButton" class="mb-16 pb-6 flex justify-center items-center gap-4">
            <a-button class="w-160" @click="emit('next', '3')"><template #icon><ArrowRightOutlined /></template>跳过</a-button>
            <a-button type="primary" class="w-160" v-if="!disabled" @click="saveConfig"
                :loading="loading">
                <template #icon><SaveOutlined /></template>
                {{ loading ? '保存中...' : '保存,下一步' }}
            </a-button>
        </div>

        <!-- Microphone配置 -->
        <div class="config-section">
            <a-spin :spinning="switchingLoading">
                <a-divider title-placement="start">
                    <SettingOutlined />
                    <span class="section-title">Microphone配置</span>
                </a-divider>

                <!-- 配置操作区域 -->
                <div class="config-actions flex items-center">
                    <h3 v-if="microphoneForm" class="mr-14">Microphone_ {{ microphoneForm.MicID + 1 }}</h3>
                    <a-dropdown :trigger="['click']" class="mr-auto" :menu="{ items: globalConfig.MicphoneInfo.MicList.map(item => ({ key: `${item.MicID}`, label: `Microphone_${item.MicID + 1}` })) }" @menu-click="({ key }) => switchMicrophone(globalConfig.MicphoneInfo.MicList[Number(key)])">
                        <a-button type="primary" size="small">
                            <ControlOutlined />
                            切换Microphone
                            <ArrowDownOutlined />
                        </a-button>
                    </a-dropdown>
                    <a-button type="link" danger class="ml-auto mr-16" v-if="microphoneForm && !disabled"
                        @click="deleteMicrophone"><template #icon><DeleteOutlined /></template>删除</a-button>
                    <a-button type="link" v-if="!disabled" @click="addMicrophone">
                        <template #icon><PlusOutlined /></template>
                        添加Microphone
                    </a-button>
                </div>

                <!-- 配置内容区域 -->
                <div class="config-content" v-if="microphoneForm">
                    <a-segmented class="microphone-menu h-130" v-model:value="currentMenu" orientation="vertical" :options="microphoneOption"
                        size="middle" />

                    <div class="config-main">
                        <div class="config-scrollbar" style="height: 500px; overflow-y: auto">
                            <div class="config-form-container">
                                <a-form :label-col="{ flex: '140px' }" class="microphone-form" :model="microphoneForm"
                                    :disabled="disabled">
                                    <template v-if="currentMenu === 1">
                                        <a-form-item label="麦克风开关:">
                                            <a-switch v-model:checked="microphoneForm.MicStatus" :checked-value="1"
                                                :un-checked-value="0" />
                                        </a-form-item>

                                        <a-form-item label="音量调节:">
                                            <a-radio-group v-model:value="microphoneForm.SetVolumeAbility"
                                                :options="[
                                                    { value: 1, label: '支持' },
                                                    { value: 0, label: '不支持' },
                                                ]" />
                                        </a-form-item>

                                        <a-form-item label="采集音量:">
                                            <a-input-number v-model:value="microphoneForm.Volume" :precision="0" :min="0" :max="100"
                                                style="width: 100%" />
                                        </a-form-item>

                                        <a-form-item label="采样位深:">
                                            <a-radio-group v-model:value="microphoneForm.Depth"
                                                :options="[
                                                    { value: 16, label: '16bit' },
                                                    { value: 24, label: '24bit' },
                                                ]" />
                                        </a-form-item>

                                        <a-form-item label="采样率:">
                                            <a-radio-group v-model:value="microphoneForm.SampleRate"
                                                :options="[
                                                    { value: 8000, label: '8000 (电话音质)' },
                                                    { value: 16000, label: '16000 (语音识别常用)' },
                                                    { value: 44100, label: '44100 (CD音质)' },
                                                    { value: 48000, label: '48000 (专业音频常用)' },
                                                ]" />
                                        </a-form-item>

                                        <a-form-item label="声道数:">
                                            <a-radio-group v-model:value="microphoneForm.Channel"
                                                :options="[
                                                    { value: 1, label: '单声道' },
                                                    { value: 2, label: '双声道' },
                                                ]" />
                                        </a-form-item>
                                    </template>

                                    <template v-if="currentMenu === 2">
                                        <div class="add-item-section">
                                            <a-button type="primary" v-if="!disabled" @click="addStream"
                                                size="small">
                                                <template #icon><PlusOutlined /></template>
                                                添加音频码流
                                            </a-button>
                                        </div>

                                        <template v-for="(item, index) in microphoneForm.StreamList" :key="index">
                                            <a-card class="stream-item-card" hoverable>
                                                <template #title>
                                                    <div class="stream-header">
                                                        <span class="stream-title">码流 {{ index + 1 }}</span>
                                                        <a-button class="ml-auto" type="danger" size="small"
                                                            v-if="!disabled" @click="() => {
                                                                microphoneForm.StreamList.splice(index, 1)
                                                            }"><template #icon><DeleteOutlined /></template>删除</a-button>
                                                    </div>
                                                </template>

                                                <a-form-item label="支持的编码类型">
                                                    <a-checkbox-group v-model:value="item.SupportEncType"
                                                        :options="getAudioEncTypeOptions()"
                                                        @change="(vals) => { item.SupportEncType = vals; item.EncType = undefined }" />
                                                </a-form-item>

                                                <a-form-item label="默认编码类型">
                                                    <a-select v-model:value="item.EncType" placeholder="请选择"
                                                        :options="item.SupportEncType.map(encKey => ({ value: parseInt(`${encKey}`), label: AudioEncTypeOptions[encKey] }))" />
                                                </a-form-item>
                                            </a-card>
                                        </template>
                                    </template>
                                </a-form>
                            </div>
                        </div>
                    </div>

                </div>
                <bindAbility v-if="microphoneForm" :disabled="disabled" v-model:standard-table="microphoneForm.standard"
                    v-model:custom-table="microphoneForm.custom" :product-info="productInfo"
                    @refresh="refreshAbilityList" />
            </a-spin>
        </div>
        </a-spin>
    </div>
</template>

<style scoped>
/* 整体容器样式 */
.microphone-config-container {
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
    display: none;
}

/* 区块标题样式 */
.section-title {
    font-size: 16px;
    font-weight: 600;
    color: #303133;
    margin-left: 8px;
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
    /* align-items: flex-start; */
}

/* 左侧菜单选项高度放大（与产品端 device.vue 一致） */
.microphone-menu :deep(.ant-segmented-item) {
    height: 44px;
    line-height: 44px;
    padding: 0 16px;
    font-size: 14px;
}

.microphone-menu :deep(.ant-segmented-item-label) {
    line-height: 44px;
    min-height: 44px;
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

/* 码流项目卡片 */
.stream-item-card {
    margin-bottom: 16px;
    border-radius: 8px;
    transition: all 0.3s ease;
}

.stream-item-card:hover {
    transform: translateY(-2px);
    box-shadow: 0 8px 24px rgba(0, 0, 0, 0.12);
}

.stream-header {
    display: flex;
    align-items: center;
}

.stream-title {
    font-size: 16px;
    font-weight: 600;
    color: #303133;
}

/* 保存按钮样式 */
.save-btn {
    display: flex;
    justify-content: center;
    margin-top: 20px;
    padding: 20px 0;
}
</style>
