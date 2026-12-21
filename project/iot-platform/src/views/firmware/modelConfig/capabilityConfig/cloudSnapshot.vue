<script setup>
import { App } from 'antdv-next'
import { ArrowLeftOutlined, ArrowRightOutlined, SaveOutlined } from '@antdv-next/icons'
import { ref, watch, inject } from "vue"
import {useAppStore} from '@/stores/app.js'
const appStore = useAppStore()
const { message } = App.useApp()
const { saveProductDevelopConfigAPI, getProductDevelopConfigAPI, ready } = inject('productDevelop')

// 批量保存触发器 — 当顶部保存按钮点击时自动提交当前 tab 数据
const collectTrigger = inject("collectTrigger", ref(0))
watch(collectTrigger, () => { if (collectTrigger.value) saveConfig() })

const configType = 7 // 云端抓图配置类型

const globalConfig = ref({
    GifFlag: "1", // 动图能力; 0: 关闭; 1: 打开
    PicType: "2", // 抓图质量; 1: 大图; 2: 小图; 4: 320*240尺寸; 8: 64*48尺寸;
    Interval: "30", // 抓图间隔; 默认30秒
    LoopDays: "1", // 存储天数; 默认: 1
    OpenFlag: "1", // 是否打开
    RecordType: "1", // 存储方式: 1: 事件; 2: 定时
    SnapJpgCnt: "1", // 抓图数量
    GifOpenFlag: "0", // 动图开关; 0: 关闭; 1: 打开
    StorageType: "0" // 存储格式; 0: 私有格式; 1: 标准的jpg图片
})

// 加载状态
const loading = ref(false)
const dataLoading = ref(false)

const { productInfo = {} } = defineProps(["productInfo"])
const emit = defineEmits(["next", "nextPage"])

// 注入全局禁用状态（产品已锁定时不允许编辑）
const productDevelopCtx = inject('productDevelop')
const disabled = productDevelopCtx.disabled
const showNextButton = productDevelopCtx.showNextButton
const isManagement = productDevelopCtx.isManagement

// 获取产品开发配置数据
const getConfigData = async () => {

    try {
        dataLoading.value = true;
        const result = await getProductDevelopConfigAPI(
            configType
        );

        if (result.code === 0 && result.data) {
            const configData = result.data;
            if (configData.configJson !== undefined) {
                if (!configData.configJson || configData.configJson.trim() === '') {
                    // 无配置数据，使用默认值
                } else {
                    try {
                        const parsedConfig = JSON.parse(configData.configJson);
                        const data = parsedConfig.SnapshotInfo || parsedConfig.Snapshot || parsedConfig;
                        const stringified = Object.fromEntries(Object.entries(data).map(([k, v]) => [k, String(v)]))
                        globalConfig.value = { ...globalConfig.value, ...stringified };
                    } catch (e) { /* ignore */ }
                }
            }
        }
    } catch (error) {
        console.error('获取配置数据失败:', error);
        message.error('获取配置数据失败');
    } finally {
        dataLoading.value = false;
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
            configJson: JSON.stringify({
                SnapshotInfo: { ...globalConfig.value }
            }),
            capabilitySelectedList: []
        };

        await saveProductDevelopConfigAPI(submitData);
        // 云端抓图是能力配置的最后一个 tab，保存后进入下一个大步骤
        emit('nextPage');
    } catch (error) {
        console.error('保存失败:', error);
        message.error('保存失败，请重试');
    } finally {
        loading.value = false;
    }
}
</script>

<template>
    <div class="cloud-snapshot-container flex flex-col">
        <a-spin :spinning="dataLoading">
        <!-- 顶部操作按钮 -->
        <div v-if="showNextButton" class="mb-16 pb-6 flex justify-center items-center gap-4">
            <a-button class="w-160" @click="emit('next', '4')">
                <template #icon><ArrowLeftOutlined /></template>
                上一步
            </a-button>
            <a-button class="w-160" @click="emit('nextPage')">
                <template #icon><ArrowRightOutlined /></template>
                跳过
            </a-button>
            <a-button type="primary" v-if="!disabled" class="w-160" @click="saveConfig"
                :loading="loading">
                <template #icon><SaveOutlined /></template>
                {{ loading ? '保存中...' : (isManagement ? '保存,完成' : '保存,下一步') }}
            </a-button>
        </div>

        <!-- 警告提示 -->
        <a-alert type="warning" :closable="false" class="mb-16" title="云端抓图：该配置会影响设备的报警抓图能力，请谨慎选择" />

        <!-- 详细配置 -->
        <div class="config-section">
            <a-form :model="globalConfig" :label-col="{ flex: '120px' }" :disabled="disabled">
                <a-form-item label="默认开启:">
                    <a-radio-group v-model:value="globalConfig.OpenFlag"
                        :options="[
                            { value: '1', label: '开启' },
                            { value: '0', label: '关闭' },
                        ]" />
                </a-form-item>

                <template v-if="globalConfig.OpenFlag === '1'">
                    <a-form-item label="支持动图:">
                        <a-radio-group v-model:value="globalConfig.GifFlag"
                            :options="[
                                { value: '1', label: '是' },
                                { value: '0', label: '否' },
                            ]" />
                    </a-form-item>

                    <a-form-item label="动图开关:" v-if="globalConfig.GifFlag === '1'">
                        <a-radio-group v-model:value="globalConfig.GifOpenFlag"
                            :options="[
                                { value: '1', label: '开启' },
                                { value: '0', label: '关闭' },
                            ]" />
                    </a-form-item>

                    <a-form-item label="抓图质量:">
                        <a-select v-model:value="globalConfig.PicType" style="width: 160px"
                            :options="[
                                { value: '1', label: '大图' },
                                { value: '2', label: '小图' },
                                { value: '4', label: '320*240' },
                                { value: '8', label: '64*48' },
                            ]" />
                    </a-form-item>

                    <a-form-item label="存储时长(天):">
                        <a-input-number :min="1" :disabled="appStore.isCompany" v-model:value="globalConfig.LoopDays" style="width: 160px" />
                        <span class="ml-8 text-gray-500">天</span>
                    </a-form-item>

                    <a-form-item label="存储方式:">
                        <a-radio-group v-model:value="globalConfig.RecordType"
                            :options="[
                                { value: '1', label: '事件' },
                                { value: '2', label: '定时' },
                            ]" />
                    </a-form-item>

                    <a-form-item label="存储格式:">
                        <a-radio-group v-model:value="globalConfig.StorageType"
                            :options="[
                                { value: '0', label: '私有格式' },
                                { value: '1', label: '标准jpg' },
                            ]" />
                    </a-form-item>

                    <a-form-item label="抓图数目:">
                        <a-input-number v-model:value="globalConfig.SnapJpgCnt" :min="1" :max="100" style="width: 160px" />
                    </a-form-item>

                    <a-form-item label="抓拍间隔:">
                        <a-select v-model:value="globalConfig.Interval" style="width: 160px"
                            :options="[
                                { value: '30', label: '30秒' },
                                { value: '60', label: '60秒' },
                            ]" />
                    </a-form-item>
                </template>
            </a-form>
        </div>
        </a-spin>
    </div>
</template>

<style scoped>
.cloud-snapshot-container {
    position: relative;
    width: 100%;
}

.config-section {
    margin-bottom: 24px;
    padding: 16px;
    background: #fafbfc;
    border-radius: 8px;
    border: 1px solid #e4e7ed;
}
</style>
