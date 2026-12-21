<template>
    <hmContainer hide-title>
        <a-space vertical style="width: 100%">
            <a-card :loading="pageLoading">
                <editHeader title="设备升级统计" />
                <a-alert type="info" :closable="false" class="mb-12" style="white-space: pre-line;"
                    :title="`自升级发起后，系统将每隔1小时自动执行一次数据统计与更新。\n上次统计时间：${firmwareStatistics.updateTime ? dayjs.unix(firmwareStatistics.updateTime).format('YYYY-MM-DD HH:mm:ss') : '-'}`" />
                <div class="flex justify-between mt-24">
                    <div class="stat-card">
                        <a-tooltip title="以设备维度进行统计的推送升级数（去重）">
                            <div class="stat-title">推送设备</div>
                        </a-tooltip>
                        <div class="stat-value">{{ firmwareStatistics.pushDeviceCount }}</div>
                    </div>
                    <div class="stat-card">
                        <a-tooltip title="升级成功的设备数量">
                            <div class="stat-title">升级成功设备</div>
                        </a-tooltip>
                        <div class="stat-value success">{{ firmwareStatistics.upgradeSuccessCount }}</div>
                    </div>
                    <div class="stat-card">
                        <a-tooltip title="升级成功设备数 / 推送设备总数">
                            <div class="stat-title">成功率</div>
                        </a-tooltip>
                        <div class="stat-value" :class="{ 'color-#67c23a': successRate !== '-', 'color-#909399': successRate === '-' }">{{ successRate }}</div>
                    </div>
                </div>
                <a-descriptions :items="summaryItems" :column="4" bordered class="mt-24 ota-descriptions">
                    <template #contentRender="{ item }">
                        <template v-if="item.key === 'firmware'">
                            <b>{{ firmwareStatistics.firmwareName ? `${firmwareStatistics.firmwareName} / ${firmwareStatistics.firmwareVersion}` : (firmwareStatistics.firmwareVersion || "-") }}</b>
                        </template>
                        <template v-else-if="item.key === 'upgradeType'">
                            <span>{{ upgradeTypeText }}</span>
                            <template v-if="halfHourPoints.length">
                                <span class="text-12 color-#909399 ml-8">推送时间点：</span>
                                <a-tag v-for="(point, idx) in halfHourPoints" :key="idx" color="red" class="ml-4">{{ point }}</a-tag>
                            </template>
                        </template>
                        <template v-else-if="item.key === 'firmwareVersionType'">
                            <template v-if="firmwareOTA.upgradeFirmwareVersionType === 0">
                                不限版本
                            </template>
                            <template v-else-if="firmwareOTA.upgradeFirmwareVersionType === 1">
                                <a-button type="link" size="small" @click="otaDialogsRef.openFirmwareVersionDialog()">
                                    <template #icon><EyeOutlined /></template>
                                    查看
                                </a-button>
                            </template>
                            <template v-else>-</template>
                        </template>
                        <template v-else-if="item.key === 'upgradeScope'">
                            <template v-if="firmwareOTA.upgradeScopeType === 1">全部设备</template>
                            <template v-else-if="firmwareOTA.upgradeScopeType === 2">
                                <a-button type="link" size="small" @click="otaDialogsRef.openRegionDialog()"><template #icon><EyeOutlined /></template>查看区域</a-button>
                            </template>
                            <template v-else-if="firmwareOTA.upgradeScopeType === 3">
                                <a-button type="link" size="small" @click="otaDialogsRef.openDeviceDialog()"><template #icon><EyeOutlined /></template>查看设备</a-button>
                            </template>
                            <template v-else>-</template>
                        </template>
                        <template v-else-if="item.key === 'operation'">
                            <a-space wrap>
                                <a-button type="link" size="small" v-if="[1, 3].includes(firmwareOTA.status)"
                                    @click="handleContinue(firmwareOTA, 2, '发布成功')"><template #icon><RocketOutlined /></template>发布升级</a-button>
                                <a-button type="link" size="small" v-if="firmwareOTA.status === 2"
                                    @click="handleContinue(firmwareOTA, 3, '暂停成功')"><template #icon><PauseCircleOutlined /></template>暂停发布</a-button>
                                <a-button type="link" size="small" v-if="[2, 3].includes(firmwareOTA.status)"
                                    @click="handleContinue(firmwareOTA, 4, '终止成功')"><template #icon><StopOutlined /></template>终止发布</a-button>
                                <a-button type="primary" size="small" @click="handleDetail"><template #icon><ProfileOutlined /></template>查看升级明细</a-button>
                            </a-space>
                        </template>
                        <template v-else-if="item.key === 'content'">
                            <multilingual v-model="upgradeContentLanguages" buttonText="查看" disabled />
                        </template>
                        <template v-else>
                            {{ item.content }}
                        </template>
                    </template>
                </a-descriptions>

                <OtaDetailDialogs ref="otaDialogsRef" :firmwareOTA="firmwareOTA" :firmwareName="firmwareStatistics.firmwareName" :taskId="route.query.id" />
            </a-card>

            <a-card>
                <template #title>
                    <span class="chart-card-title">升级概览</span>
                </template>
                <a-spin :spinning="chartLoading">
                    <div ref="chartRef" class="chart-container"></div>
                </a-spin>
            </a-card>

        </a-space>
    </hmContainer>
</template>

<script setup>
import { useRoute, useRouter } from 'vue-router';
import { nextTick, onMounted, onUnmounted, ref, watch, computed } from 'vue';
import { App } from 'antdv-next';
import { EyeOutlined, RocketOutlined, PauseCircleOutlined, StopOutlined, ProfileOutlined } from '@antdv-next/icons';
import { firmwareUpgradeReleaseAPI, getDeviceUpgradeBarStatistics, getDeviceUpgradeStatistics, getFirmwareUpgradeAPI } from '@/api/device/firmwareOta';
import { getRegionList } from '@/api/common.js';
import { useAppStore } from '@/stores/app';
import * as echarts from 'echarts';
import editHeader from "@/components/editHeader/index.vue"
import multilingual from "@/components/multilingual/index.vue"
import dayjs from 'dayjs';
import { upgradeTypeMap } from './enmu.js'
import { getHalfHourPoints } from '@/utils/ota.js'
import OtaDetailDialogs from './components/OtaDetailDialogs.vue'
const route = useRoute();
const chartLoading = ref(true);
const firmwareOTA = ref({});
const firmwareStatistics = ref({});
const chartRef = ref();
const pageLoading = ref(true);
const regionList = ref([]);
const app = useAppStore();

const { message } = App.useApp()

// 弹窗组件引用
const otaDialogsRef = ref(null)

// 计算属性 - 处理升级方式显示
const upgradeTypeText = computed(() => {
    const type = firmwareOTA.value.upgradeType
    if (!type) return '-'
    let text = upgradeTypeMap[type] || '-'
    if (type === 1 && firmwareOTA.value.isForcedUpgrade === 1) {
        text += '(强制)'
    }
    if (type === 2 && firmwareOTA.value.upgradeStartTime && firmwareOTA.value.upgradeEndTime) {
        text += ` (${firmwareOTA.value.upgradeStartTime} - ${firmwareOTA.value.upgradeEndTime})`
    }
    return text
})

// 静默升级：计算所有半点推送时间
const halfHourPoints = computed(() => {
    if (firmwareOTA.value.upgradeType !== 2) return []
    return getHalfHourPoints(
        firmwareOTA.value.upgradeStartTime,
        firmwareOTA.value.upgradeEndTime
    )
})

// 计算属性 - 处理升级内容多语言对象
const upgradeContentLanguages = computed(() => {
    if (!firmwareOTA.value.descLanguage) return {};
    try {
        return JSON.parse(firmwareOTA.value.descLanguage);
    } catch {
        return {};
    }
});

// 计算属性 - 升级成功率
const successRate = computed(() => {
    const push = firmwareStatistics.value.pushDeviceCount || 0;
    const success = firmwareStatistics.value.upgradeSuccessCount || 0;
    if (push === 0) return '-';
    return (success / push * 100).toFixed(1) + '%';
});

// 描述信息 items
const summaryItems = computed(() => [
    { key: 'firmware', label: '固件版本' },
    { key: 'productName', label: '产品名称', content: firmwareStatistics.value.productName || "-" },
    { key: 'productId', label: '产品Id', content: firmwareStatistics.value.productId || '-' },
    { key: 'createdAt', label: '任务创建时间', content: firmwareOTA.value.createdAt ? dayjs.utc(firmwareOTA.value.createdAt).local().format('YYYY-MM-DD HH:mm:ss') : '-' },
    { key: 'upgradeType', label: '升级方式', span: 2 },
    { key: 'firmwareVersionType', label: '基于固件版本' },
    { key: 'upgradeScope', label: '待升级设备' },
    { key: 'operation', label: '操作', span: 4 },
    { key: 'content', label: '升级内容', span: 4 },
])

async function initStatistics(id) {
    try {
        // 获取统计数据
        const statisticsResult = await getDeviceUpgradeStatistics(id);
          firmwareOTA.value.status = statisticsResult.data.status
        if (statisticsResult.code === 0 && statisticsResult.data) {
            firmwareStatistics.value = { id, ...statisticsResult.data };
        }

        // 获取图表数据
        const chartResult = await getDeviceUpgradeBarStatistics(id);
        if (chartResult.code === 0 && chartResult.data) {
            await nextTick();
            if (chartRef.value) {
                const pushDeviceData = chartResult.data.map(e => e.pushDeviceCount);
                const successData = chartResult.data.map(e => e.upgradeSuccessCount);

                // X轴日期：同一年只显示 MM-DD，跨年才显示 YYYY-MM-DD
                const timestamps = chartResult.data.map(e => e.day * 1000);
                const years = [...new Set(timestamps.map(t => dayjs(t).year()))];
                const sameYear = years.length <= 1;
                const dayData = timestamps.map(t =>
                    sameYear ? dayjs(t).format("MM-DD") : dayjs(t).format("YYYY-MM-DD")
                );

                initChart(pushDeviceData, successData, dayData);
            }
        }
    } catch (error) {
        console.error('获取统计数据失败:', error);
    }
}
async function getFirmwareOTADetail(id) {
    try {
        const result = await getFirmwareUpgradeAPI(id);
        if (result.code === 0 && result.data) {
            firmwareOTA.value = {status:  firmwareOTA.value.status, id, ...result.data };
            // 如果 regionName 不存在但 region 存在，则匹配地区名称
            if (!firmwareOTA.value.regionName && firmwareOTA.value.region) {
                await loadRegionName();
            }
        }
    } catch (error) {
        console.error('获取固件升级详情失败:', error);
    }
}

// 获取地区列表并匹配地区名称
async function loadRegionName() {
    try {
        if (regionList.value.length === 0) {
            const result = await getRegionList(app.companyId);
            if (result.code === 0 && result.data) {
                regionList.value = result.data;
            }
        }
        // 递归查找匹配的地区名称
        const findRegionName = (list, regionCode) => {
            for (const item of list) {
                if (item.region === regionCode) {
                    return item.name;
                }
                if (item.children && item.children.length > 0) {
                    const found = findRegionName(item.children, regionCode);
                    if (found) return found;
                }
            }
            return null;
        };
        const regionName = findRegionName(regionList.value, firmwareOTA.value.region);
        if (regionName) {
            firmwareOTA.value.regionName = regionName;
        }
    } catch (error) {
        console.error('获取地区名称失败:', error);
    }
}

const continueLoading = ref(false)

async function handleContinue(row, status, msg) {
    try {
        continueLoading.value = true
        const res = await firmwareUpgradeReleaseAPI(row.id, status)
        if (res.code === 0) {
            message.success(msg)
            // 重新加载数据
            initStatistics(route.query.id)
            getFirmwareOTADetail(route.query.id)
        }
    } catch (e) {
        console.log(e)
        message.error('操作失败')
    } finally {
        continueLoading.value = false
    }
}

let footerCharts;
function resizeChart() {
    if (footerCharts) footerCharts.resize();
}
function initChart(pushDeviceData, successData, dayData) {
    try {
        chartLoading.value = true;
        const maxValue = Math.max(...pushDeviceData, ...successData, 0);
        const getSplitNumber = (maxValue) => {
            if (maxValue < 8) return maxValue || 1;
            return 8;
        };
        const splitNumber = getSplitNumber(maxValue);

        footerCharts = echarts.init(chartRef.value);
        footerCharts.setOption({
            grid: {
                left: '3%',
                right: '4%',
                bottom: '12%',
                top: '10%',
                containLabel: true,
            },
            legend: {
                data: ["推送设备数", "升级成功设备数"],
                top: 0,
                textStyle: { fontSize: 13 },
            },
            tooltip: {
                trigger: "axis",
                axisPointer: {
                    type: "cross",
                    crossStyle: { color: "#999" },
                    label: {
                        formatter: function (params) {
                            if (typeof params.value === 'number' && !isNaN(params.value)) {
                                return Math.floor(params.value);
                            }
                            return params.value;
                        }
                    }
                },
            },
            animationDuration: 600,
            animationEasing: 'cubicOut',
            dataZoom: [
                { type: "slider", bottom: '2%' },
                { type: "inside" },
            ],
            xAxis: [{
                type: "category",
                data: dayData,
                axisLabel: { interval: 0, rotate: dayData.length > 7 ? 30 : 0 },
                axisTick: { alignWithLabel: true },
                axisLine: { lineStyle: { color: '#999' } },
                axisPointer: { type: 'shadow' },
                boundaryGap: ['5%', '5%']
            }],
            yAxis: [{
                name: "数量",
                nameLocation: "center",
                nameGap: 48,
                type: "value",
                min: 0,
                minInterval: 1,
                splitNumber: splitNumber,
                axisLabel: {
                    margin: 12,
                    formatter: function (value) { return Math.floor(value); }
                },
                splitLine: { show: true, lineStyle: { color: '#f0f0f0' } }
            }],
            series: [
                {
                    name: '推送设备数',
                    type: 'bar',
                    data: pushDeviceData,
                    barWidth: 20,
                    itemStyle: {
                        color: '#fac858',
                        borderRadius: [4, 4, 0, 0],
                    },
                    label: { show: true, position: 'top', formatter: (p) => p.value || '' }
                },
                {
                    name: '升级成功设备数',
                    type: 'line',
                    data: successData,
                    itemStyle: { color: '#91cc75' },
                    lineStyle: { width: 2.5 },
                    symbol: 'circle',
                    symbolSize: 7,
                    areaStyle: {
                        color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
                            { offset: 0, color: 'rgba(145,204,117,0.25)' },
                            { offset: 1, color: 'rgba(145,204,117,0.02)' },
                        ]),
                    },
                    label: { show: true, position: 'top', formatter: (p) => p.value || '' }
                }
            ]
        });
        window.addEventListener('resize', resizeChart);
    } catch (error) {
        console.error(error);
    } finally {
        chartLoading.value = false;
    }
}
onUnmounted(() => {
    window.removeEventListener('resize', resizeChart);
})
const router = useRouter();
async function handleDetail() {
    router.push({
        path: '/device/firmware/ota/upgradeInfo',
        query: {
            id: route.query.id
        }
    })
}

// 初始化加载数据
onMounted(async () => {
    if (route.query.id) {
        pageLoading.value = true;
        try {
            await Promise.all([
                initStatistics(route.query.id),
                getFirmwareOTADetail(route.query.id),
            ]);
        } finally {
            pageLoading.value = false;
        }
    }
});

// 监听路由参数变化
watch(() => route.query.id, (newId) => {
    if (newId) {
        pageLoading.value = true;
        Promise.all([
            initStatistics(newId),
            getFirmwareOTADetail(newId),
        ]).finally(() => {
            pageLoading.value = false;
        });
    }
});
</script>

<style lang="scss" scoped>
/* bordered 描述列表表宽为 auto，超长内容（如「推送时间点」标签串）会按 max-content
   抢占列宽、把其余列压成逐字换行；固定布局并收窄标签列，内容列均分剩余宽度 */
.ota-descriptions.ant-descriptions-bordered :deep(.ant-descriptions-view table) {
    width: 100%;
    table-layout: fixed;
}

.ota-descriptions.ant-descriptions-bordered :deep(.ant-descriptions-item-label) {
    width: 100px;
}

.stat-card {
    flex: 1;
    text-align: center;
    padding: 20px;
    border-radius: 8px;
    background-color: #f5f7fa;
    margin: 0 10px;

    &:first-child {
        margin-left: 0;
    }

    &:last-child {
        margin-right: 0;
    }

    .stat-title {
        font-size: 14px;
        color: #606266;
        margin-bottom: 10px;
    }

    .stat-value {
        font-size: 24px;
        font-weight: bold;
        color: #303133;

        &.success {
            color: #67c23a;
        }
    }
}

.chart-card-title {
    font-size: 15px;
    font-weight: 600;
    color: #303133;
}

.chart-container {
    width: 100%;
    height: 420px;
}

</style>
