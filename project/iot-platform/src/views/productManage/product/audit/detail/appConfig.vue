<!-- App 配置概览 -->
<script setup>
import { ref, onMounted } from "vue"
import { useRouter } from "vue-router"
import { getAppConfigAPI } from "@/api/productManage/product"
import { SettingOutlined, InfoCircleOutlined, AppstoreOutlined, EyeOutlined } from "@antdv-next/icons"

const props = defineProps({
    productId: { type: String, default: "" }
})

const router = useRouter()
const loading = ref(false)

// App 配置摘要
const configSummary = ref({
    hasInstallGuide: false,   // 安装指引是否已配置
    isLimitApp: 0,            // 0=不限制 1=限制
    limitAppCount: 0,         // 限制的 App 数量
    hasDefaultConfig: false,  // 默认配置是否已配置
})
const defaultConfig = ref(null)  // 解析后的默认配置 JSON

async function loadAppConfig() {
    if (!props.productId) return
    loading.value = true
    try {
        const res = await getAppConfigAPI(props.productId)
        if (res.code === 0 && res.data) {
            const { installationSteps, isLimitApp, limitAppList, defaultConfig: dc } = res.data
            configSummary.value.hasInstallGuide = !!(installationSteps && installationSteps.length)
            configSummary.value.isLimitApp = isLimitApp ?? 0
            configSummary.value.limitAppCount = (limitAppList ?? []).length
            configSummary.value.hasDefaultConfig = !!dc
            if (dc) {
                try { defaultConfig.value = typeof dc === 'string' ? JSON.parse(dc) : dc } catch { defaultConfig.value = dc }
            }
        }
    } finally {
        loading.value = false
    }
}

function getLowBatteryLabel(cfg) {
    if (cfg?.LowBatteryPolicy?.Enabled !== 1) return '未启用'
    const features = cfg.LowBatteryPolicy.DisabledFeatures || []
    const featureMap = { ptz: 'PTZ控制', talk: '语音对讲', call: '一键呼叫' }
    const names = features.map(f => featureMap[f] || f).join('、') || '无'
    return `已启用，阈值 ${cfg.LowBatteryPolicy.Threshold}%，禁用功能：${names}`
}

function toAppConfig() {
    router.push({ path: "/product/app", query: { productId: props.productId } })
}

onMounted(loadAppConfig)
</script>

<template>
    <a-card>
        <a-spin :spinning="loading">
            <div class="flex items-center justify-between mb-16">
                <span class="text-16 font-medium">App配置</span>
                <a-button type="link" @click="toAppConfig">
                    <template #icon><SettingOutlined /></template>
                    前往查看/修改
                </a-button>
            </div>

            <div class="flex gap-0 border border-[#ebeef5] rounded-4">
                <!-- 安装指引 -->
                <div class="flex-1 p-16 border-r border-[#ebeef5]">
                    <div class="flex items-center gap-6 mb-12 text-blue-500 text-14 font-medium">
                        <InfoCircleOutlined />
                        <span>安装指引</span>
                    </div>
                    <div class="flex items-center gap-8">
                        <span class="text-gray-500 text-13">配置状态：</span>
                        <a-tag :color="configSummary.hasInstallGuide ? 'success' : 'default'">
                            {{ configSummary.hasInstallGuide ? '已配置' : '未配置' }}
                        </a-tag>
                    </div>
                </div>

                <!-- 应用 App -->
                <div class="flex-1 p-16 border-r border-[#ebeef5]">
                    <div class="flex items-center gap-6 mb-12 text-green-600 text-14 font-medium">
                        <AppstoreOutlined />
                        <span>应用App</span>
                    </div>
                    <div class="flex items-center gap-8">
                        <span class="text-gray-500 text-13">使用权限：</span>
                        <span class="text-14 font-medium">
                            <template v-if="configSummary.isLimitApp === 0">不限制</template>
                            <template v-else>限制使用{{ configSummary.limitAppCount }}个App</template>
                        </span>
                    </div>
                </div>

                <!-- 默认生效配置 -->
                <div class="flex-1 p-16">
                    <div class="flex items-center gap-6 mb-12 text-orange-500 text-14 font-medium">
                        <SettingOutlined />
                        <span>默认生效配置</span>
                    </div>
                    <div v-if="defaultConfig && defaultConfig.PlayRestrictionFlag !== undefined" class="mb-8">
                        <span class="text-gray-500 text-13">视频播放时长：</span>
                        <span class="text-13">
                            <template v-if="defaultConfig.PlayRestrictionFlag === 1">
                                开启限制（限制 {{ defaultConfig.PlayLenth ?? '--' }} 秒<template v-if="defaultConfig.PlayAlertFlag === 1">, 预警剩余 {{ defaultConfig.PlayAlertDuration ?? '--' }} 秒</template>）
                            </template>
                            <template v-else>无限制</template>
                        </span>
                    </div>
                    <div v-if="defaultConfig && defaultConfig.LowBatteryPolicy" class="mb-8">
                        <span class="text-gray-500 text-13">低电量保护策略：</span>
                        <span class="text-13">{{ getLowBatteryLabel(defaultConfig) }}</span>
                    </div>
                    <div class="flex items-center gap-8">
                        <span class="text-gray-500 text-13">配置详情：</span>
                        <a-button type="link" @click="toAppConfig">
                            <template #icon><EyeOutlined /></template>查看详情
                        </a-button>
                    </div>
                </div>
            </div>
        </a-spin>
    </a-card>
</template>
