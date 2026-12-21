<script setup>
import { ref, computed, watch, onMounted } from 'vue'
import { InfoCircleOutlined } from '@antdv-next/icons'
import { getPublishedAgentList, getAgentDetail } from '@/api/agent/index.js'

const props = defineProps({
    disabled: { type: Boolean, default: false },
    serviceId: { type: [Number, String], default: '' },
})
const config = defineModel('config', { default: () => ({}) })

const agentList = ref([])
const agentDetail = ref(null)
const detailLoading = ref(false)

// 解析agent详情中的JSON配置
const parsedDetail = computed(() => {
    if (!agentDetail.value) return null
    const d = agentDetail.value
    let screenshot = {}
    let eventRecog = {}
    let aiSearch = {}
    let summary = {}
    let regionModels = []
    try { screenshot = JSON.parse(d.screenshotConfig || '{}') } catch {}
    try { eventRecog = JSON.parse(d.eventRecognitionConfig || '{}') } catch {}
    try { aiSearch = JSON.parse(d.aiSearchConfig || '{}') } catch {}
    try { summary = JSON.parse(d.summaryConfig || '{}') } catch {}
    try { regionModels = JSON.parse(d.regionModels || '[]') } catch {}

    const modeMap = { event: '事件抓图', timer: '定时抓图', mixed: '混合模式（事件触发+定时）' }

    return {
        name: d.name || '-',
        description: d.description || '-',
        captureMode: modeMap[screenshot.Mode] || screenshot.Mode || '-',
        eventEnabled: Object.keys(eventRecog).length > 0,
        searchDays: aiSearch.Days || 0,
        summaryEnabled: Object.keys(summary).length > 0,
        captureNum: screenshot.Num || '-',
        regionNames: regionModels.map(r => r.RegionName).join('、') || '-',
    }
})

// 从列表中取成本数据（列表接口有price和cost）
const listAgent = computed(() => {
    if (!config.value?.AgentID) return null
    return agentList.value.find(a => a.agentId === config.value.AgentID) || null
})

function fmtCost(val) {
    if (val == null || isNaN(val)) return '-'
    return val.toFixed(4)
}

function fmtMillion(val) {
    if (val == null || isNaN(val)) return '-'
    return val.toFixed(2) + '百万'
}

function fmtPrice(val) {
    if (val == null || isNaN(val)) return '-'
    return val.toFixed(4)
}

// 选择agent后加载详情
watch(() => config.value?.AgentID, async (agentId) => {
    if (!agentId) {
        agentDetail.value = null
        return
    }
    detailLoading.value = true
    try {
        const res = await getAgentDetail(agentId)
        if (res.code === 0 || res.code === 200) {
            agentDetail.value = res.data || null
        }
    } catch { /* ignore */ }
    finally { detailLoading.value = false }
}, { immediate: true })

onMounted(async () => {
    try {
        const res = await getPublishedAgentList()
        if (res.code === 0) {
            agentList.value = res.data?.list || res.data || []
        }
    } catch { /* ignore */ }
})
</script>

<template>
    <div class="agent-config-wrapper">
        <div class="section-title mb-12">
            <span class="section-bar"></span>
            <span class="font-600 text-16">Agent专属配置</span>
        </div>

        <a-alert type="info" :closable="false" show-icon class="mb-16"
            message="以下配置由所选服务类型自动关联，仅支持修改参数值。" />

        <a-form-item label="选择Agent" required class="mb-12">
            <template #label>
                <span>选择Agent</span>
                <a-tooltip title="选择关联的Agent实例，套餐开通后将自动激活该Agent的AI事件识别能力" placement="top">
                    <InfoCircleOutlined class="ml-4" style="color:#909399" />
                </a-tooltip>
            </template>
            <a-select
                v-model:value="config.AgentID"
                placeholder="请选择要关联的Agent"
                allow-clear
                class="w-full"
                :disabled="disabled"
                :options="agentList.map(item => ({ label: `${item.name || item.agentId}（${item.agentId}）`, value: item.agentId }))"
            />
        </a-form-item>

        <!-- Agent 信息卡片 -->
        <a-spin :spinning="detailLoading">
            <div v-if="parsedDetail" class="agent-info-card">
            <div class="info-grid">
                <div class="info-item">
                    <span class="info-label">Agent名称</span>
                    <span class="info-value font-600">{{ parsedDetail.name }}</span>
                </div>
                <div class="info-item">
                    <span class="info-label">描述</span>
                    <span class="info-value">{{ parsedDetail.description }}</span>
                </div>
                <div class="info-item">
                    <span class="info-label">抓图策略</span>
                    <span class="info-value">{{ parsedDetail.captureMode }}</span>
                </div>
                <div class="info-item">
                    <span class="info-label">事件识别</span>
                    <a-tag :color="parsedDetail.eventEnabled ? 'success' : 'default'">
                        {{ parsedDetail.eventEnabled ? '支持' : '不支持' }}
                    </a-tag>
                </div>
                <div class="info-item">
                    <span class="info-label">AI搜索</span>
                    <a-tag :color="parsedDetail.searchDays > 0 ? 'success' : 'default'">
                        {{ parsedDetail.searchDays > 0 ? '支持' : '不支持' }}
                    </a-tag>
                </div>
                <div class="info-item">
                    <span class="info-label">阶段总结</span>
                    <a-tag :color="parsedDetail.summaryEnabled ? 'success' : 'default'">
                        {{ parsedDetail.summaryEnabled ? '支持' : '不支持' }}
                    </a-tag>
                </div>
                <div class="info-item">
                    <span class="info-label">生效区域</span>
                    <span class="info-value">{{ parsedDetail.regionNames }}</span>
                </div>
                <div class="info-item">
                    <span class="info-label">每日抓图上限</span>
                    <span class="info-value font-600">{{ parsedDetail.captureNum }} 张/天</span>
                </div>
                <div class="info-item">
                    <span class="info-label">平台预估成本</span>
                    <div class="cost-block">
                        <span class="cost-total">&yen;{{ fmtCost(listAgent?.totalCost) }}</span>
                        <div class="cost-detail" v-if="listAgent?.estimatedInputTokens > 0 && listAgent?.inputPrice">
                            {{ fmtMillion(listAgent.estimatedInputTokens) }}&times;&yen;{{ fmtPrice(listAgent.inputPrice) }}
                        </div>
                        <div class="cost-detail" v-if="listAgent?.estimatedOutputTokens > 0 && listAgent?.outputPrice">
                            + {{ fmtMillion(listAgent.estimatedOutputTokens) }}&times;&yen;{{ fmtPrice(listAgent.outputPrice) }}
                        </div>
                    </div>
                </div>
            </div>
            </div>
        </a-spin>
    </div>
</template>

<style scoped>
.section-title {
    display: flex;
    align-items: center;
    gap: 8px;
}

.section-bar {
    width: 4px;
    height: 18px;
    background: #1677ff;
    border-radius: 2px;
}

.agent-config-wrapper {
    background: #f0f9eb;
    border: 1px solid #e1f3d8;
    border-radius: 8px;
    padding: 16px 20px;
    margin-top: 16px;
}

.agent-info-card {
    background: #fff;
    border: 1px solid #e1f3d8;
    border-radius: 6px;
    padding: 12px 16px;
    margin-top: 12px;
}

.info-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 12px 24px;
}

.info-item {
    display: flex;
    align-items: flex-start;
    gap: 8px;
}

.info-label {
    color: #909399;
    font-size: 13px;
    white-space: nowrap;
    min-width: 70px;
}

.info-value {
    color: #303133;
    font-size: 13px;
    word-break: break-all;
}

.cost-block {
    display: flex;
    flex-direction: column;
}

.cost-total {
    font-weight: 600;
    font-size: 14px;
    color: #303133;
}

.cost-detail {
    font-size: 12px;
    color: #909399;
}
</style>
