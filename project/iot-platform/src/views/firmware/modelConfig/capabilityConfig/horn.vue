<!--  -->
<script setup>
import { ref, watch, inject, h } from "vue"
import { App } from "antdv-next"
import { CheckOutlined, ArrowLeftOutlined, ArrowRightOutlined } from "@antdv-next/icons"
import bindAbility from './bindAbility.vue'

const { message } = App.useApp()

const { saveProductDevelopConfigAPI, getProductDevelopConfigAPI, ready } = inject('productDevelop')

// 批量保存触发器 — 当顶部保存按钮点击时自动提交当前 tab 数据
const collectTrigger = inject("collectTrigger", ref(0))
watch(collectTrigger, () => { if (collectTrigger.value) saveConfig() })

const configType = 5 // 喇叭配置类型

// 是否有喇叭配置
const hasHornConfig = ref(1) // 1-是, 0-否

const globalConfig = ref({
    SupportDecType: [], // 支持的编码方式
    SetVolumeAbility: 0, // 音量调节：支持/不支持
    Volume: 0, // 音量
    RingToneAbility: 0, // 自定义铃声：支持/不支持
    Depth: 16, // 采样位深
    SampleRate: 8000, // 采样率
    Channel: 1, // 声道数
})

// 统一的能力配置数据结构
const standardTable = ref({ optional: [], selected: [] })
const customTable = ref({ optional: [], selected: [] })
const bindAbilityRef = ref()

// 加载状态
const loading = ref(false)
const dataLoading = ref(false)

const { productInfo = {} } = defineProps(["productInfo"])
const emit = defineEmits(["next"])

// 注入全局禁用状态（产品已锁定时不允许编辑）
const productDevelopCtx = inject('productDevelop', { disabled: ref(false), showNextButton: ref(true) })
const disabled = productDevelopCtx.disabled
const showNextButton = productDevelopCtx.showNextButton

// 获取产品开发配置数据
const getConfigData = async () => {

    try {
        dataLoading.value = true;
        const result = await getProductDevelopConfigAPI(
            configType
        );

        if (result.code === 0 && result.data) {
            const configData = result.data;
            if (configData.capabilityConfigs && configData.capabilityConfigs.length > 0) {
                const capability = configData.capabilityConfigs[0];
                standardTable.value = capability.standard || { optional: [], selected: [] };
                customTable.value = capability.custom || { optional: [], selected: [] };
            }
            if (configData.configJson && configData.configJson.trim() !== '') {
                hasHornConfig.value = 1;
                try {
                    const parsedConfig = JSON.parse(configData.configJson);
                    if (parsedConfig.SpeakerInfo) {
                        globalConfig.value = { ...globalConfig.value, ...parsedConfig.SpeakerInfo };
                    } else {
                        globalConfig.value = { ...globalConfig.value, ...parsedConfig };
                    }
                } catch (e) { /* ignore */ }
            } else {
                hasHornConfig.value = 0;
            }
        }
    } catch (error) {
        console.error('获取配置数据失败:', error);
        message.error('获取配置数据失败');
    } finally {
        dataLoading.value = false;
    }
};

const saveConfig = async () => {
    if (loading.value || disabled.value) return;

    loading.value = true;
    try {
        const submitData = {
            configType: configType,
            // 如果选择"否"，传空字符串；否则传完整配置
            configJson: hasHornConfig.value === 0 ? '' : JSON.stringify({
                SpeakerInfo: {
                    ...globalConfig.value,
                }
            }),
            capabilitySelectedList: [
                ...(standardTable.value.selected || []),
                ...(customTable.value.selected || [])
            ]
        };

        await saveProductDevelopConfigAPI(submitData);
        // 保存成功后进入云端抓图 tab
        emit('next', '5');
    } catch (error) {
        console.error('保存失败:', error);
        message.error('保存失败，请重试');
    } finally {
        loading.value = false;
    }
}

// 刷新能力列表（新增自定义能力后调用）
const refreshAbilityList = async () => {

    try {
        const result = await getProductDevelopConfigAPI(configType);

        if (result.code === 0 && result.data) {
            const configData = result.data;
            // 只更新能力列表数据
            if (configData.capabilityConfigs && configData.capabilityConfigs.length > 0) {
                const capability = configData.capabilityConfigs[0];
                
                // 更新 optional 列表
                standardTable.value.optional = capability.standard?.optional || [];
                customTable.value.optional = capability.custom?.optional || [];
                
                // 合并 selected：保留用户当前选择 + 添加后端新返回的（去重）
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
                
                standardTable.value.selected = mergeSelected(
                    standardTable.value.selected,
                    capability.standard?.selected || []
                )
                customTable.value.selected = mergeSelected(
                    customTable.value.selected,
                    capability.custom?.selected || []
                )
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

</script>

<template>
    <div class="horn-config-container flex flex-col">
        <!-- 顶部操作按钮 -->
        <div v-if="showNextButton" class="mb-16 pb-6 flex justify-center items-center gap-4">
            <a-button class="w-160" @click="emit('next', '3')">
                <template #icon><ArrowLeftOutlined /></template>
                上一步
            </a-button>
            <a-button class="w-160" @click="emit('next', '5')">
                <template #icon><ArrowRightOutlined /></template>
                跳过
            </a-button>
            <a-button type="primary" v-if="!disabled" class="w-160" :icon="h(CheckOutlined)" @click="saveConfig" :loading="loading">
                {{ loading ? '保存中...' : '保存,下一步' }}
            </a-button>
        </div>

        <div class="config-section">
            <a-form :label-col="{ flex: '120px' }" :disabled="dataLoading || disabled">
                <a-form-item label="是否有喇叭:">
                    <a-radio-group v-model:value="hasHornConfig" :options="[
                        { label: '是', value: 1 },
                        { label: '否', value: 0 },
                    ]" />
                </a-form-item>
            </a-form>
        </div>

        <div class="config-section" v-if="hasHornConfig === 1">
            <a-form :model="globalConfig" :label-col="{ flex: '120px' }" :disabled="disabled">
                <a-form-item label="支持的编码方式:" name="SupportDecType">
                    <a-checkbox-group v-model:value="globalConfig.SupportDecType" :options="[
                        { label: 'PCM', value: 1 },
                        { label: 'G711A', value: 2 },
                        { label: 'g711u', value: 4 },
                        { label: 'ACC', value: 8 },
                    ]" />
                </a-form-item>

                <a-form-item label="音量调节:" name="SetVolumeAbility">
                    <a-radio-group v-model:value="globalConfig.SetVolumeAbility" :options="[
                        { label: '支持', value: 1 },
                        { label: '不支持', value: 0 },
                    ]" />
                </a-form-item>

                <a-form-item label="音量:" name="Volume">
                    <a-input-number :max="100" :min="0" :precision="0" v-model:value="globalConfig.Volume" placeholder="请输入" style="width: 200px" />
                </a-form-item>

                <a-form-item label="自定义铃声:" name="RingToneAbility">
                    <a-radio-group v-model:value="globalConfig.RingToneAbility" :options="[
                        { label: '支持', value: 1 },
                        { label: '不支持', value: 0 },
                    ]" />
                </a-form-item>

                <a-form-item label="采样位深:" name="Depth">
                    <a-radio-group v-model:value="globalConfig.Depth" :options="[
                        { label: '16bit', value: 16 },
                        { label: '24bit', value: 24 },
                    ]" />
                </a-form-item>

                <a-form-item label="采样率:" name="SampleRate">
                    <a-radio-group v-model:value="globalConfig.SampleRate" :options="[
                        { label: '8000 (电话音质)', value: 8000 },
                        { label: '16000 (语音识别常用)', value: 16000 },
                        { label: '44100 (CD音质)', value: 44100 },
                        { label: '48000 (专业音频常用)', value: 48000 },
                    ]" />
                </a-form-item>

                <a-form-item label="声道数:" name="Channel">
                    <a-radio-group v-model:value="globalConfig.Channel" :options="[
                        { label: '单声道', value: 1 },
                        { label: '双声道', value: 2 },
                    ]" />
                </a-form-item>
            </a-form>
        </div>

        <!-- 能力绑定组件 - 始终显示 -->
        <bindAbility :disabled="disabled" ref="bindAbilityRef" v-model:standard-table="standardTable" v-model:custom-table="customTable"
            :product-info="productInfo" @refresh="refreshAbilityList" />
    </div>
</template>

<style scoped>
/* 整体容器样式 */
.horn-config-container {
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
/* platform-config-item removed */
</style>