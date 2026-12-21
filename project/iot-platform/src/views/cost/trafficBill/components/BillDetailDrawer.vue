<script setup>
import { DownloadOutlined } from '@antdv-next/icons'
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { App } from 'antdv-next'
import dayjs from 'dayjs'
import { useAppStore } from '@/stores/app.js'
import { exportTrafficBillDetail, getTrafficBillDetail } from '@/api/finance/traffic.js'
import { fen2yuan, formatDateTime } from '@/utils/index.js'
import { saveAs } from '@/utils/download.js'
import { getSettleStatusMeta } from '../settleStatus.js'
import DeviceQueryTab from './DeviceQueryTab.vue'
import {
    DETAIL_COLUMNS,
    DETAIL_TABLE_WIDTH,
    fmtAmountCny,
    fmtCountry,
    fmtExchangeRate,
    fmtRate4,
    fmtTrafficGb,
    fmtUnitPrice,
} from '../detailColumns.js'

const { message } = App.useApp()
const appStore = useAppStore()

const isPlatform = computed(() => appStore.isPlatform)

const props = defineProps({
    billId: { type: [Number, String], default: undefined },
})

const open = defineModel('open', { default: false })

const loading = ref(false)
const exporting = ref(false)
const bill = ref(null)
const details = ref([])

// 下半部分的两个可切换 Tab：默认停在「按国家拆分明细」（用户看账单的第一诉求是明细）；
// 切走再切回由 destroy-on-hidden 重新挂载查询 Tab，天然回到「未加查询条件」的空白态（需求 3），
// 也不会残留上一次的大量明细行 DOM。
const detailTab = ref('country')
// a-tabs 无子组件写法：标签页用 :items 数组 + #contentRender 按 key 分支
// （标签页面板子组件已被官方废弃，勿再写回）
//
// ⚠️ 抽屉是**上下结构**，不是三个平级 Tab（用户 2026-09-22 两次纠正后定稿）：
//
//   查看账单 Drawer
//   ├── 账单详情（**常显**，不参与切换）        ← a-descriptions
//   └── a-tabs  ← 下半部分的**两个**可点击 Tab
//         ├── 按国家拆分明细                    ← 国家明细表 + [下载]
//         └── 查询                              ← 设备级查询，默认空白
//
// 历次误读（两条都留痕，因为都"看起来合理"）：
//   ① v2 把「按国家拆分明细」当成「账单详情」面板内的一个小标题，做成 2 个平级 Tab
//      （账单详情 / 查询）；
//   ② v3 又把它理解成三个平级 Tab（账单详情 / 按国家拆分明细 / 查询）。
//   正确形态是**上下**：账单详情在上半部分常显，另两个在下半部分可点击切换。
//
// 为什么账单详情必须常显：它是账单的「身份与金额」（账单编号/账单日/应付金额/扣款状态），
// 用户核对下半部分任何明细时都要拿它比对 —— 让它可被切走，等于每核对一次就要切回来一次。
const detailTabItems = [
    { key: 'country', label: '按国家拆分明细' },
    { key: 'query', label: '查询' },
]

// Drawer.size 只支持 'default' | 'large' | number（无百分比字符串），按视口换算成像素
const viewportWidth = ref(window.innerWidth)
const drawerSize = computed(() => Math.round((viewportWidth.value * 70) / 100))

const drawerTitle = computed(() => (bill.value?.serialNumber ? `账单明细 - ${bill.value.serialNumber}` : '账单明细'))

function onResize() {
    viewportWidth.value = window.innerWidth
}
onMounted(() => window.addEventListener('resize', onResize))
onBeforeUnmount(() => window.removeEventListener('resize', onResize))

// 明细表列定义与格式化口径统一在 `../detailColumns.js`（按用户 UI 稿：国家 / 流量消耗(G) /
// 币种 / 单价 / 汇率 / 统计金额(¥)，共 6 列），由 `detailColumns.test.js` 钉死 —— 本组件只做渲染，
// 不在模板里另写一份格式（单价「分」换算、CNY 行汇率「-」、金额 `¥ ` 空格三处最易写错）。

// 明细项数保持偶数（每行 2 项），避免 a-descriptions 行列不齐
const billItems = computed(() => {
    const data = bill.value || {}
    const items = [{ key: 'serialNumber', label: '账单编号', content: data.serialNumber || '—' }]
    if (isPlatform.value) {
        items.push(
            { key: 'companyName', label: '付费企业', content: data.companyName || '—' },
            { key: 'companyId', label: '企业ID', content: data.companyId || '—' },
        )
    }
    items.push(
        // v34：date = 账单日（该账单计费所属的业务日历日，也是后端 CK 取数日）
        { key: 'date', label: '账单日', content: data.date || '—' },
        { key: 'domesticTraffic', label: '国内流量', content: `${fmtTraffic(data.domesticTraffic)} GB` },
        { key: 'amountCny', label: '国内金额', content: `¥${fen2yuan(data.amountCny)}` },
        { key: 'overseaTraffic', label: '海外流量', content: `${fmtTraffic(data.overseaTraffic)} GB` },
        { key: 'amountUsd', label: '海外金额', content: `$${fen2yuan(data.amountUsd)}` },
        // 汇率与明细表「汇率」列共用 fmtRate4（固定 4 位小数，与 Excel 导出的 decimal(10,4) 位数对齐）；
        // 值不可用时本处用「—」（表格该列用「-」：语义是「该币种不适用汇率」，两者占位符不同是刻意的）
        { key: 'exchangeRate', label: '汇率(USD→CNY)', content: fmtRate4(data.exchangeRate) || '—' },
        { key: 'totalAmount', label: '应付金额', content: `¥${fen2yuan(data.totalAmount)}` },
        { key: 'settleStatus', label: '扣款状态' },
        { key: 'settleTime', label: '扣款时间', content: data.settleTime ? formatDateTime(data.settleTime) : '—' },
    )
    return items
})

async function loadDetail() {
    if (!props.billId) return
    loading.value = true
    try {
        const res = await getTrafficBillDetail(props.billId)
        if (res.code === 0) {
            bill.value = res.data?.bill || null
            details.value = res.data?.list || []
        }
    } finally {
        loading.value = false
    }
}

// 下载账单明细（多 Sheet Excel：账单详情 / 国家拆分明细 / 产品明细）
async function handleExport() {
    if (!props.billId) return
    exporting.value = true
    try {
        const result = await exportTrafficBillDetail({ id: props.billId })
        if (result instanceof Blob) {
            const name = bill.value?.serialNumber || props.billId
            saveAs(result, `设备流量账单明细_${name}_${dayjs().format('YYYYMMDDHHmmss')}.xlsx`)
            message.success('下载成功')
        }
    } finally {
        exporting.value = false
    }
}

function fmtTraffic(value) {
    return (Number(value) || 0).toFixed(3)
}

// 表格不渲染「原币金额」列：该字段 v31 起已从接口与明细表一并删除（由 amount ÷ exchangeRate
// 派生，不是独立信息）。
// v61（2026-09-23）：下载 Excel 的 Sheet2「国家拆分明细」也**不再有该列**（用户要求去掉）。
// 至此全部出口都不提供原币金额，权威原币金额看账单「海外金额($)」。

// 打开抽屉时初始化（禁止只在 onMounted 初始化）
watch(() => open.value, (val) => {
    if (!val) return
    bill.value = null
    details.value = []
    // 重置下半部分的 Tab：上次停在「查询」Tab 时，再次打开第一眼是空白的查询页，
    // 用户会以为账单没数据（账单详情在上方常显，不受影响）
    detailTab.value = 'country'
    loadDetail()
})
</script>

<template>
    <a-drawer v-model:open="open" :title="drawerTitle" :size="drawerSize" :mask="{ closable: false }" destroy-on-hidden>
        <!--
          上半部分「账单详情」：**常显**，不参与切换（用户 2026-09-22 定稿的上下结构）。
          ⚠️ 不要为了"统一"把它也变成一个 Tab：它是账单的身份与金额（编号/账单日/应付金额/扣款状态），
          下半部分核对「按国家拆分明细」与「查询」时都要拿它比对，切走会让用户每核对一次就切回来一次。
        -->
        <a-spin :spinning="loading">
            <a-descriptions :items="billItems" :column="2" bordered size="small">
                <template #contentRender="{ item }">
                    <template v-if="item.key === 'settleStatus'">
                        <a-tooltip v-if="getSettleStatusMeta(bill).reason" :title="getSettleStatusMeta(bill).reason">
                            <a-tag :color="getSettleStatusMeta(bill).color">{{ getSettleStatusMeta(bill).text }}</a-tag>
                        </a-tooltip>
                        <a-tag v-else :color="getSettleStatusMeta(bill).color">{{ getSettleStatusMeta(bill).text }}</a-tag>
                    </template>
                    <template v-else>{{ item.content }}</template>
                </template>
            </a-descriptions>
        </a-spin>

        <!-- 下半部分：两个可点击切换的 Tab —— 按国家拆分明细 / 查询 -->
        <a-tabs v-model:active-key="detailTab" destroy-on-hidden :items="detailTabItems" class="detail-tabs">
            <template #contentRender="{ item }">
                <!-- 下半 Tab1「按国家拆分明细」：国家级明细表 + 下载按钮 -->
                <template v-if="item.key === 'country'">
                    <a-spin :spinning="loading">
                        <div class="flex justify-end mb-12">
                            <a-tooltip
                                title="下载 Excel（3 个 Sheet：账单详情 / 国家拆分明细 / 产品明细；产品明细列为 国家/产品名称/产品ID/流量消耗(G)/币种/单价/汇率/统计金额）">
                                <a-button :loading="exporting" @click="handleExport">
                                    <template #icon>
                                        <DownloadOutlined />
                                    </template>下载
                                </a-button>
                            </a-tooltip>
                        </div>

                        <!--
                          下钻能力说明（技术方案 §5.8 / 「Sheet3 列口径改造」）：
                          MySQL 明细表 device_traffic_bill_detail 只有 country_code 一个维度列，
                          不含 product_id / license，**页面表格**仍只能展示国家级明细；
                          更细粒度的明细有两条出口：
                            ① 下载 Excel 的 Sheet3「产品明细」——直查 ClickHouse ads.ads_hmcb_flow，
                               按 企业→产品→国家 聚合（dt=账单日、companyid；全部流量类型，
                               v62 起不再过滤 flow_type），列为
                               国家 / 产品名称 / 产品ID / 流量消耗(G) / 币种 / 单价 / 汇率 / 统计金额；
                            ② 本抽屉下半部分的「查询」Tab ——按 产品ID / License / DID 在线查（设备级）。
                          ⚠️ Sheet3 起**不含 license / did**（用户指令：设备标识不落离线文件），
                             且 v33 起为**产品级**粒度，需要设备标识时只能走「查询」Tab，
                             不要再让用户去下载文件里找。
                        -->
                        <!--
                          文案分两层（2026-10-21 用户要求「优化文案 + 提示产品明细的小数误差」）：
                            标题 —— 「页面粒度 + 文件里有什么」，用户第一眼要判断的是
                                     「我要的东西在页面还得在下载文件里」；
                            描述 —— 两条必读的易误解项，各自独立成行，扫一眼就能分开：
                              ① 产品明细的「统计金额」是**逐行摊算值**（CalcDetailAmount 每行
                                 四舍五入到分后再累加，行数越多累积偏差越大），与账单应付总额
                                 **不保证相等**，可能偏高也可能偏低。不提前说明，用户拿 Excel
                                 求和与账单差几分钱就会当成数据错误来报障；权威金额永远在
                                 Sheet1「账单详情」与 Sheet2「国家拆分明细」。
                              ② 设备级明细（License / DID）的唯一出口是「查询」Tab。
                          口径来源：exportTrafficBillDetailLogic.go 的 writeProductSheet 注释
                          「各行之和与账单应付总额不保证相等」。
                        -->
                        <a-alert type="info" show-icon :closable="false" class="mb-12"
                            title="页面明细粒度为「国家」；[下载] 得到的 Excel 含 3 个 Sheet：账单详情 / 国家拆分明细 / 产品明细（按 企业→产品→国家 聚合）。">
                            <template #description>
                                <div>
                                    产品明细的「统计金额」为逐行摊算值：每行按「流量 × 单价」（海外行再乘汇率）算出金额后，四舍五入到分再累加；受小数舍入影响，各行合计与账单应付总额可能有几分钱偏差，对账请以「账单详情」「国家拆分明细」为准。
                                </div>
                                <div class="alert-line">
                                    设备级明细（按 License / DID / 产品ID）请切换到「查询」Tab 在线查询。
                                </div>
                            </template>
                        </a-alert>

                        <a-table :data-source="details" :columns="DETAIL_COLUMNS" bordered row-key="id"
                            :pagination="false" :scroll="{ x: DETAIL_TABLE_WIDTH }">
                            <template #bodyCell="{ column, record }">
                                <template v-if="column.key === 'countryName'">
                                    <template v-if="record.countryName || record.countryCode">{{ fmtCountry(record) }}
                                    </template>
                                    <template v-else>
                                        <a-tooltip title="数仓 ClickHouse 未提供国家码且设备未绑定国家，已按海外默认价计价">
                                            <span class="text-warning">未知</span>
                                        </a-tooltip>
                                    </template>
                                </template>
                                <template v-else-if="column.key === 'trafficGb'">
                                    {{ fmtTrafficGb(record.trafficGb) }}
                                </template>
                                <template v-else-if="column.key === 'currency'">
                                    {{ record.currency || '—' }}
                                </template>
                                <template v-else-if="column.key === 'unitPrice'">
                                    {{ fmtUnitPrice(record) }}
                                </template>
                                <template v-else-if="column.key === 'exchangeRate'">
                                    {{ fmtExchangeRate(record) }}
                                </template>
                                <template v-else-if="column.key === 'amount'">
                                    {{ fmtAmountCny(record.amount) }}
                                </template>
                            </template>
                            <template #emptyText>
                                <a-empty description="暂无账单明细" />
                            </template>
                        </a-table>
                    </a-spin>
                </template>

                <!-- 下半 Tab2「查询」：设备级（License / DID / 产品ID），默认空白等待输入 -->
                <template v-else-if="item.key === 'query'">
                    <device-query-tab :bill-id="billId" :bill="bill" />
                </template>
            </template>
        </a-tabs>
    </a-drawer>
</template>

<style scoped>
/* 下半部分两个 Tab 与上方「账单详情」之间的呼吸感：
   a-descriptions 与 a-tabs 相邻时默认间距过紧，账单概览与明细会被看成一块 */
.detail-tabs {
    margin-top: 20px;
}

.text-warning {
    color: #fa8c16;
}

/* 提示块第二行：与上一行（产品明细摊算说明）拉开一点间距，
   两件事（金额误差 / 去哪查设备级）不应挤成一段 */
.alert-line {
    margin-top: 4px;
}
</style>
