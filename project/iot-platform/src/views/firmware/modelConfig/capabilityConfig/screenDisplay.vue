<script setup>
import { App } from 'antdv-next'
import { ArrowLeftOutlined, ArrowRightOutlined, SaveOutlined } from '@antdv-next/icons'
import { ref, watch, inject } from "vue"
import bindAbility from './bindAbility.vue'

const { message } = App.useApp()

const { saveProductDevelopConfigAPI, getProductDevelopConfigAPI, ready } = inject('productDevelop')

// 批量保存触发器 — 当顶部保存按钮点击时自动提交当前 tab 数据
const collectTrigger = inject("collectTrigger", ref(0))
watch(collectTrigger, () => { if (collectTrigger.value) saveConfig() })

const configType = 4 // 屏显配置类型

// 是否有屏显配置
const hasScreenConfig = ref(0) // 1-是, 0-否（默认无）

const globalConfig = ref({
    SupportResolutionType: [],
    ScreenTime: 0,
    SupportDecType: [],
    SupportShowType: [],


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

// 注入上层提供的禁用状态（产品状态锁定时禁用编辑）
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
            // 能力数据
            if (configData.capabilityConfigs && configData.capabilityConfigs.length > 0) {
                const first = configData.capabilityConfigs[0];
                standardTable.value = first.standard || { optional: [], selected: [] };
                customTable.value = first.custom || { optional: [], selected: [] };
            }
            if (configData.configJson && configData.configJson.trim() !== '') {
                hasScreenConfig.value = 1;
                try {
                    const parsedConfig = JSON.parse(configData.configJson);
                    if (parsedConfig.ScreenInfo) {
                        globalConfig.value = { ...globalConfig.value, ...parsedConfig.ScreenInfo };
                    } else {
                        globalConfig.value = { ...globalConfig.value, ...parsedConfig };
                    }
                } catch (e) { console.warn("屏显配置 JSON 解析失败:", e) }
            } else {
                hasScreenConfig.value = 0;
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
            // 只更新能力列表数据
            if (configData.capabilityConfigs && configData.capabilityConfigs.length > 0) {
                const first = configData.capabilityConfigs[0];
                
                // 更新 optional 列表
                standardTable.value.optional = first.standard?.optional || [];
                customTable.value.optional = first.custom?.optional || [];
                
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
                    first.standard?.selected || []
                )
                customTable.value.selected = mergeSelected(
                    customTable.value.selected,
                    first.custom?.selected || []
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

const saveConfig = async () => {
    if (loading.value || disabled.value) return;

    loading.value = true;
    try {
        const submitData = {
            configType: configType,
            // 如果选择"否"，传空字符串；否则传完整配置
            configJson: hasScreenConfig.value === 0 ? '' : JSON.stringify({
                ScreenInfo: {
                    ...globalConfig.value,
                }
            }),
            capabilitySelectedList: [
                ...(standardTable.value.selected || []),
                ...(customTable.value.selected || [])
            ]
        };

        await saveProductDevelopConfigAPI(submitData);
        // 保存成功后跳转到下一个tab（喇叭配置）
        emit('next', '4');
    } catch (error) {
        console.error('保存失败:', error);
        message.error('保存失败，请重试');
    } finally {
        loading.value = false;
    }
}

</script>

<template>
    <div class="screen-display-config-container flex flex-col">
        <a-spin :spinning="dataLoading">
        <!-- 顶部操作按钮 -->
        <div v-if="showNextButton" class="mb-16 pb-6 flex justify-center items-center gap-4">
            <a-button class="w-160" @click="emit('next', '2')">
                <template #icon><ArrowLeftOutlined /></template>
                上一步
            </a-button>
            <a-button class="w-160" @click="emit('next', '4')">
                <template #icon><ArrowRightOutlined /></template>
                跳过
            </a-button>
            <a-button type="primary"  v-if="!disabled" class="w-160" @click="saveConfig" :loading="loading">
                <template #icon><SaveOutlined /></template>
                {{ loading ? '保存中...' : '保存,下一步' }}
            </a-button>
        </div>

            <!-- 是否有屏显 -->
            <div class="config-section">
                <a-form :label-col="{ flex: '120px' }" :disabled="dataLoading || disabled">
                    <a-form-item label="是否有屏显:">
                        <a-radio-group v-model:value="hasScreenConfig"
                            :options="[
                                { value: 1, label: '是' },
                                { value: 0, label: '否' },
                            ]" />
                    </a-form-item>
                </a-form>
            </div>

            <!-- 屏显配置 -->
            <div class="config-section" v-if="hasScreenConfig === 1">
                <a-form :model="globalConfig" :disabled="disabled">
                    <a-form-item label="支持的分辨率" name="SupportResolutionType">
                        <a-checkbox-group v-model:value="globalConfig.SupportResolutionType"
                            :options="[
                                { value: 1, label: '1920*1080' },
                                { value: 2, label: '1280*720' },
                                { value: 3, label: '640*480' },
                                { value: 4, label: '640*360' },
                                { value: 5, label: '320*240' },
                            ]" />
                    </a-form-item>
                    <a-form-item label="屏息时间（秒）" name="ScreenTime">
                        <a-input-number v-model:value="globalConfig.ScreenTime"></a-input-number>
                    </a-form-item>
                    <a-form-item label="支持的解码方式" name="SupportDecType">
                        <a-checkbox-group v-model:value="globalConfig.SupportDecType"
                            :options="[
                                { value: 2, label: 'H264' },
                                { value: 4, label: 'H265' },
                                { value: 1, label: 'MJPG' },
                            ]" />
                    </a-form-item>
                    <a-form-item label="支持的屏显类型" name="SupportShowType">
                        <a-checkbox-group v-model:value="globalConfig.SupportShowType"
                            :options="[
                                { value: 1, label: '文字' },
                                { value: 2, label: '背景图' },
                                { value: 3, label: '图片' },
                                { value: 4, label: '视频' },
                            ]" />
                    </a-form-item>
                </a-form>
            </div>

    <bindAbility :disabled="disabled" ref="bindAbilityRef" v-model:standard-table="standardTable" v-model:custom-table="customTable" :product-info="productInfo" @refresh="refreshAbilityList" />
        </a-spin>
    </div>
</template>

<style scoped>
/* 整体容器样式 */
.screen-display-config-container {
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
</style>
