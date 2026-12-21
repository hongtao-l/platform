<template>
    <hmContainer>
        <div class="flex mt-16">
            <a-card style="flex: 2" variant="borderless">
                <template #title>
                    <div class="flex items-center">
                        <h3 class="font-bold m-0">账户余额</h3>
                        <a-button type="primary" class="ml-auto" @click="handleRecharge">
                            <template #icon><RedoOutlined /></template>充值汇款
                        </a-button>
                        <a-button v-hasPermi="'cost:fundmanage:Income2expenditure'" class="ml-8" @click="handleDetail">
                            <template #icon><ProfileOutlined /></template>收支明细
                        </a-button>
                    </div>
                </template>
                <div class="flex items-baseline">
                    <span class="stat-value">￥{{ fen2yuan(statisticsInfo.balance) }}</span>
                    <span class="ml-16 color-#666">信用额度:&nbsp;￥{{ fen2yuan(statisticsInfo.creditLimit) }}</span>
                    <a-tooltip placement="top">
                        <template #title>
                            <div>指当前企业可欠费的最高额度</div>
                        </template>
                        <QuestionCircleOutlined class="text-14 ml-4 color-#999 cursor-pointer" />
                    </a-tooltip>
                </div>
                <div class="flex items-center mt-12">
                    <span class="mr-6">余额监控报警</span>
                    <a-tooltip title="可用余额低于预警阈值后，每天短信提醒一次（最多连续提醒三天）" placement="top">
                        <QuestionCircleOutlined class="text-16 color-#999" />
                    </a-tooltip>
                    <a-switch v-model:checked="statisticsInfo.isBalanceAlarm" class="ml-6"
                        :checked-value="1" :un-checked-value="0" @change="handleSwitchChange" />
                </div>
            </a-card>
            <a-card class="flex-1 ml-16" variant="borderless">
                <template #title>
                    <div class="flex items-baseline justify-center mr-auto pt-6 pb-6">
                        <h3 class="font-bold mr-6 text-center m-0">可开票金额</h3>
                        <a-tooltip title="充值累计金额 - 已开票金额 - 开票中金额" placement="top">
                            <QuestionCircleOutlined class="text-16 color-#999" />
                        </a-tooltip>
                    </div>
                </template>
                <div class="flex justify-center items-center flex-col">
                    <span class="stat-value primary">￥{{ fen2yuan(statisticsInfo.canInvoiceAmount) }}</span>
                    <a-button v-hasPermi="'cost:invoice'" type="primary" class="mt-20" @click="handleInvoice">
                        <template #icon><FileTextOutlined /></template>前去开票
                    </a-button>
                </div>
            </a-card>
        </div>
        <!-- 套餐底价扣除策略（企业侧只读） -->
        <a-card class="mt-16" v-if="businessConfig">
            <a-spin :spinning="businessConfigLoading">
                <a-alert type="info" show-icon :closable="false">
                    <template #title>套餐底价扣除策略</template>
                    <template #description>
                        <div class="mt-4">您企业的增值服务订单将按平台配置扣除套餐底价成本，国内与海外策略独立生效。</div>
                        <div v-for="item in sceneSummaries" :key="item.key" class="mt-4">
                            <b>{{ item.label }}：</b>{{ item.text }}
                        </div>
                        <div class="mt-4 color-#909399">
                            服务类型可按国内/海外单独配置，未单独配置的按各场景默认策略生效；组合套餐按默认策略生效。
                        </div>
                        <a-button type="link" size="small" class="p-0 mt-8" @click="goToBusinessInfo"><template #icon><EyeOutlined /></template>查看详情 →</a-button>
                    </template>
                </a-alert>
            </a-spin>
        </a-card>
        <a-card class="mt-16 relative" variant="borderless">
            <div class="chart-header">
                <div class="chart-title">
                    <LineChartOutlined style="font-size: 16px" />
                    <span class="font-bold ml-4">充值消费走势</span>
                </div>
                <div class="chart-controls">
                    <a-radio-group v-model:value="groupBy" size="small" @change="handleGroupByChange"
                        :options="[
                            { label: '按月', value: 'month' },
                            { label: '按周', value: 'week' },
                        ]" option-type="button" />
                    <a-range-picker v-if="groupBy === 'month'" v-model:value="monthRange" picker="month"
                        :placeholder="['开始月份', '结束月份']" format="YYYY-MM"
                        size="small" class="ml-8" style="width: 260px" @change="fetchChartData" />
                    <div v-else class="ml-8 flex items-center">
                        <span>{{ weekStartLabel }}</span>
                        <a-date-picker v-model:value="weekStart" picker="week" placeholder="开始周" format="YYYY 第 ww 周"
                            size="small" style="width: 170px" @change="fetchChartData" />
                        <span class="mx-4">—</span>
                        <a-date-picker v-model:value="weekEnd" picker="week" placeholder="结束周" format="YYYY 第 ww 周"
                            size="small" style="width: 170px" @change="fetchChartData" />
                    </div>
                </div>
            </div>
            <div ref="chartRef" class="chartRef"></div>
        </a-card>
        <set-alert v-model:show="openSetting" @submit="handleSubmit" @close="handleClose"
            :threshold="Number(fen2yuan(statisticsInfo.threshold))" :phone="statisticsInfo.phone" />
        <rechargeHistory v-model="rechargeVisible" />
        <income-drawer v-model="detailVisible" />
    </hmContainer>
</template>

<script setup>
import { ref, onMounted, computed } from "vue";
import { App } from "antdv-next";
import { EyeOutlined, FileTextOutlined, LineChartOutlined, ProfileOutlined, QuestionCircleOutlined, RedoOutlined } from '@antdv-next/icons';
import * as echarts from "echarts";
import dayjs from "dayjs";
import { useRouter } from "vue-router";
import setAlert from "@/views/cost/components/setAlert.vue";
import rechargeHistory from "./components/rechargeHistory.vue";
import incomeDrawer from "@/views/cost/fundmanage/Income2expenditure/components/IncomeDrawer.vue";
import {
    accountBalanceDetail,
    accountLastYearOverview,
    setBalanceAlarmSetting,
} from "@/api/fund";
import { getCompanyBusinessConfigEnterprise } from "@/api/company/businessConfig.js";
import { useAppStore } from "@/stores/app.js";
import { fen2yuan } from "@/utils/index.js";

const { message } = App.useApp()

const router = useRouter()
const appStore = useAppStore()

// 商务策略只读信息条
const businessConfigLoading = ref(false)
const businessConfig = ref(null)

const sceneSummaries = computed(() => {
  const data = businessConfig.value || {}
  const fmt = (rule) => {
    if (!rule) return '未配置'
    const deduct = rule.isDeductBasePrice ? `扣除 ${Number(rule.basePriceRate || 0).toFixed(2)}%` : '不扣除'
    if (!rule.isCommission) return `${deduct} / 不抽佣`
    return `${deduct} / 抽佣 ${Number(rule.commissionRate || 0).toFixed(2)}%`
  }
  const line = (scene) => {
    if (!scene) return '未配置'
    return `国内：${fmt(scene.domestic)}；海外：${fmt(scene.overseas)}`
  }
  return [
    { key: 'gift', label: '企业赠送套餐', text: line(data.gift) },
    { key: 'selfPay', label: 'App企业自收款', text: line(data.selfPay) },
    { key: 'platform', label: 'App平台代收款', text: line(data.platform) + '（不实时扣底价）' },
  ]
})

async function loadBusinessConfig() {
  if (!appStore.companyId) return
  businessConfigLoading.value = true
  try {
    const res = await getCompanyBusinessConfigEnterprise({ companyId: appStore.companyId })
    if (res.code === 0 && res.data) {
      businessConfig.value = res.data || null
    }
  } catch {
    // silently fail
  } finally {
    businessConfigLoading.value = false
  }
}

function goToBusinessInfo() {
  router.push('/company/info')
}

const statisticsInfo = ref({
    balance: 0,
    canInvoiceAmount: 0,
    creditLimit: 0,
    isBalanceAlarm: 0,
    threshold: 0,
    phone: "",
});

const chartRef = ref(null);
const groupBy = ref("month");
const monthRange = ref([
    dayjs().subtract(6, "month"),
    dayjs(),
]);
const weekStart = ref();
const weekEnd = ref(dayjs());
const weekStartLabel = computed(() => weekStart.value ? dayjs(weekStart.value).format("YYYY 第 ww 周") : "")

let chartInstance = null;

const handleGroupByChange = () => {
    if (groupBy.value === "month") {
        monthRange.value = [
            dayjs().subtract(6, "month"),
            dayjs(),
        ];
    } else {
        weekStart.value = dayjs().subtract(4, "week").startOf("week");
        weekEnd.value = dayjs();
    }
    fetchChartData();
};

const createdChart = (dates, rechargeData, consumeData) => {
    if (!chartRef.value) return;
    if (!chartInstance) {
        chartInstance = echarts.init(chartRef.value);
    }
    chartInstance.setOption({
        tooltip: {
            trigger: "axis",
            axisPointer: { type: "shadow" },
            formatter(params) {
                let result = params[0].name + "<br/>";
                params.forEach((p) => {
                    result += p.marker + p.seriesName + ": ￥" + p.value.toLocaleString() + "<br/>";
                });
                return result;
            },
        },
        legend: {
            data: ["充值额", "消费额"],
        },
        grid: {
            left: "3%",
            right: "4%",
            bottom: "3%",
            containLabel: true,
        },
        xAxis: {
            type: "category",
            data: dates,
        },
        yAxis: {
            type: "value",
            axisLabel: {
                formatter: (v) => "￥" + v,
            },
        },
        series: [
            {
                name: "充值额",
                type: "bar",
                barWidth: 20,
                itemStyle: { color: "#67C23A" },
                data: rechargeData,
            },
            {
                name: "消费额",
                type: "bar",
                barWidth: 20,
                itemStyle: { color: "#2471FF" },
                data: consumeData,
            },
        ],
    });
};

const fetchChartData = async () => {
    let startDate, endDate;
    if (groupBy.value === "month") {
        if (!monthRange.value || monthRange.value.length < 2) return;
        // a-range-picker picker="month" 绑 dayjs，format 与 value-format="YYYY-MM" 等价
        startDate = dayjs(monthRange.value[0]).format("YYYY-MM") + "-01";
        endDate = dayjs(monthRange.value[1]).endOf("month").format("YYYY-MM-DD");
    } else {
        if (!weekStart.value || !weekEnd.value) return;
        startDate = dayjs(weekStart.value).startOf("week").format("YYYY-MM-DD");
        endDate = dayjs(weekEnd.value).endOf("week").format("YYYY-MM-DD");
    }
    const res = await accountLastYearOverview({
        groupBy: groupBy.value,
        startDate,
        endDate,
    });
    if (res.code == 0) {
        const list = res.data?.list || [];
        const dates = list.map((item) => item.date);
        const rechargeData = list.map((item) => fen2yuan(item.rechargeAmount || 0));
        const consumeData = list.map((item) => fen2yuan(item.consumeAmount || 0));
        createdChart(dates, rechargeData, consumeData);
    }
};
onMounted(() => {
    fetchChartData();
    loadBusinessConfig();
});

const openSetting = ref(false);
const handleSwitchChange = async (checked) => {
    if (!checked) {
        // 关闭报警
        const res = await setBalanceAlarmSetting({
            isBalanceAlarm: 0,
            threshold: 0,
            phone: "",
        });
        if (res.code == 0) {
            message.success("设置成功");
        } else {
            // 关闭失败，回滚开关状态
            statisticsInfo.value.isBalanceAlarm = 1;
        }
    } else {
        // 开启报警
        openSetting.value = true;
    }
};
const rechargeVisible = ref(false);
const handleRecharge = () => {
    rechargeVisible.value = true;
};

const detailVisible = ref(false);
const handleDetail = () => {
    detailVisible.value = true;
};
//获取账户余额
const getBalanceDetail = async () => {
    const res = await accountBalanceDetail();
    statisticsInfo.value = res.data;
};
getBalanceDetail();
const handleInvoice = () => {
    router.push("/cost/invoice");
};

const handleSubmit = async (form) => {
    const param = {
        isBalanceAlarm: 1,
        ...form,
    };
    param.threshold = param.threshold * 100;
    const res = await setBalanceAlarmSetting(param);
    if (res.code == 0) {
        message.success("设置成功");
        // 先同步本地开关状态，避免 handleClose 复位逻辑误判
        statisticsInfo.value.isBalanceAlarm = 1;
        handleClose();
        getBalanceDetail();
    }
};
const handleClose = () => {
    openSetting.value = false;
    // 用户取消设置：若后端未开启报警（仅前端打开了弹窗），switch 复位为关
    if (statisticsInfo.value.isBalanceAlarm !== 1) {
        statisticsInfo.value.isBalanceAlarm = 0;
    }
};
</script>

<style scoped>
.chartRef {
    height: 500px;
    width: 100%;
}

.chart-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 16px;
}

.chart-title {
    display: flex;
    align-items: center;
}

.chart-controls {
    display: flex;
    align-items: center;
}

.stat-value {
    font-size: 24px;
    font-weight: bold;
    font-variant-numeric: tabular-nums;

    &.primary {
        color: #0000AA;
    }
}
</style>
