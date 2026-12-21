<!--
  账单明细抽屉 → 下半部分「查询」Tab：按 产品ID / License / DID 查询设备级流量明细。

  ⚠️ 结果**统一用列表展示**（2026-09-22 用户指令：原话「无论查出结果是单个还是多个，
  统一用列表展示，不要再区分不同展现形式了」）。

  历史（勿回退）：v2 曾按 `licenseCount` 分两态 —— ≤1 渲染「设备详情（a-descriptions）+
  明细表」，≥2 渲染「设备列表」。该分叉已删除，理由：
    1. 同一个查询条件换一个取值就换一套界面，用户要重新认一遍表格结构；
    2. 「单条详情」展示的其实还是那一行数据，只是换成了 `a-descriptions`，信息量没有增加；
    3. 一条结果也放进列表时，列宽、排序、行高与多条时完全一致，用户对照更省事。

  故现在的状态只有三种：**idle（未查询）/ empty（查了没命中）/ 列表**。
  `licenseCount` **仍在用**，但只用于顶部统计文案 `statText`（「共 N 台设备 / M 条明细」），
  **不再参与任何渲染分支**。

  ⚠️ **无导出按钮**（2026-09-22 用户指令：「去掉搜索栏的『导出』相关代码，不需要这个，
  **不支持导出 license 维度**」）。这与后端一致：唯一的产品维度导出是整账单下载的
  Sheet3「产品明细」（按 企业→产品→国家 聚合），**没有**按 License/DID 导出的接口
  （原 `/finance/traffic/bill/device/export` 已随本次指令删除）。
  用户在「按国家拆分明细」Tab 点 [下载] 拿到的文件里，第三个 Sheet 就是产品明细。
-->
<script setup>
import { ReloadOutlined, SearchOutlined } from '@antdv-next/icons'
import { computed, ref } from 'vue'
import { App } from 'antdv-next'
import { getTrafficBillDeviceDetail } from '@/api/finance/traffic.js'
// 只留列表真正用到的两个口径：国家名降级链、6 位小数流量（模块已随之更名为 deviceListFormatters）。
// 其余（8 列明细表的列定义与单价/币种/金额口径）随内层明细抽屉一起删除 ——
// 本组件已不再渲染 8 列明细表，参见下方「查看明细」删除说明。
import { fmtAmountCny, fmtCountry, fmtDeviceTrafficGb } from '../deviceListFormatters.js'

const { message } = App.useApp()

const props = defineProps({
    // 账单ID：查询范围由后端从该账单派生（企业 + 取数日），是唯一的范围输入
    billId: { type: [Number, String], default: undefined },
    // ⚠️ v8 删除了 `bill` prop：它此前只为导出文件名提供账单编号，
    // 而导出按钮已按用户指令删除（不支持导出 license 维度），故该 prop 已无消费者。
})

// 查询维度 1=License / 2=DID（与后端 GetTrafficBillDeviceDetailReq.queryType 一致）
const queryTypeOptions = [
    { label: 'License', value: 1 },
    { label: 'DID', value: 2 },
]

/**
 * 设备列表表（一行 = 一个 license）的列定义。
 *
 * 聚合列（产品/国家/流量/金额）由前端定义，故放在组件内而不混入口径模块。
 * 5 列全部无 `dataIndex`（每列都要走聚合渲染），模板统一用 `#bodyCell` 输出。
 *
 * ⚠️ 原「操作」列（[查看明细] → 内层 8 列明细抽屉）已按用户要求删除（2026-09-22）：
 * 用户原话「不需要这个，**每一行数据已经是最细维度了**」。这个判断是对的 ——
 * 后端返回的行粒度是 `(产品ID, license, did, 国家码)`，列表按 license 聚合后一行已含该设备的
 * 全部国家/产品，**再点开看到的明细行并没有更细的维度，只是同一批数据的另一个切法**。
 * 删除后连带清掉了：`EyeOutlined`、`DEVICE_DETAIL_COLUMNS`、`detailOpen`/`detailGroupKey`/
 * `detailGroup`/`detailTitle`/`detailRows`/`deviceRowKey`/`openDetail` 与整个内层 `a-drawer`。
 * 需要逐国/逐产品的数字时：用「产品ID」条件再查一次（那才是真正换维度的做法）。
 */
const DEVICE_LIST_COLUMNS = [
    { title: 'License', key: 'license', width: 260 },
    { title: '产品', key: 'products', width: 220 },
    { title: '国家', key: 'countries', width: 200 },
    { title: '流量消耗(G)', key: 'trafficGb', width: 150, align: 'right' },
    { title: '统计金额', key: 'amount', width: 140, align: 'right' },
    // ⚠️ 原「明细行数」列已按用户要求删除（2026-09-22）。**连带删除了分组里的 `rowCount` 累加**：
    // 行数已由顶部统计条「共 N 台设备 / M 条明细」整体给出，逐行的行数属实现细节，
    // 用户核对的是「这台设备用了多少流量、花了多少钱」。保留一个没有任何消费者的字段
    // 只会让下一个人以为它有用（需要逐行行数时从 `rows` 现算即可，不必预先聚合）。
]

const DEVICE_LIST_TABLE_WIDTH = DEVICE_LIST_COLUMNS.reduce((sum, col) => sum + col.width, 0)

const queryType = ref(1)
const keyword = ref('')
const productId = ref('')

const loading = ref(false)

// searched 与 rows 分开维护：未查询（idle）与查了没命中（empty）是两种状态，
// 需求要求 Tab 初始为「空白」，只有点过查询才允许出现「未查询到」。
const searched = ref(false)
const rows = ref([])
const rowCount = ref(0)
// ⚠️ 仅用于统计文案 statText，**不参与渲染分支**（统一列表已删除单条/多条分叉）
const licenseCount = ref(0)
const truncated = ref(false)

// 请求序号：用户连点 / 改条件重查时，先发的慢请求可能后返回，
// 只认最新序号的响应，否则旧结果会覆盖新结果（用户看到的是上一次查询的数据）。
const querySeq = ref(0)

const keywordPlaceholder = computed(() =>
    queryType.value === 2 ? '请输入 DID（精准匹配）' : '请输入 License（精准匹配）',
)

const hasQuery = computed(() => !!keyword.value.trim() || !!productId.value.trim())

// 三态判据：idle（没查）/ empty（查了没命中）/ list（命中，**统一列表展示**）。
// ⚠️ 此处**不再**按 licenseCount 分流（单条走详情、多条走列表）——见组件头注释的删除理由。
// 列表行仍按 license 聚合，故「1 台设备」也天然只占一行。
const mode = computed(() => {
    if (!searched.value) return 'idle'
    if (!rows.value.length) return 'empty'
    return 'list'
})

// 设备数与明细行数都要给：一个 license 可能对应多行，只给一个数会让用户对不上行数
const statText = computed(() => `共 ${licenseCount.value} 台设备 / ${rowCount.value} 条明细`)

/**
 * 归组键：一个 license 一条（后端 licenseCount 同口径）。
 *
 * ⚠️ license 为空的行按 did 归组：CK 实测存在「有 did 无 license」的行，
 * 若统一用空串归组会把不同设备并成一条；两者都空时退到「产品ID + 国家码」
 * （后端按 (product_id, license, did, countrycode) 聚合，该组合在结果内唯一）。
 */
function groupKeyOf(record) {
    if (record.license) return `L:${record.license}`
    if (record.did) return `D:${record.did}`
    return `P:${record.productId || ''}|${record.countryCode || ''}`
}

/**
 * 设备列表（一行 = 一个 license）的聚合。
 * 不排序：顺序沿用后端返回的 license → did → 产品ID → 国家码，前端重排会让页面
 * 与导出文件的行顺序不一致，用户拿着文件对照时找不到同一行。
 */
const deviceGroups = computed(() => {
    const groups = new Map()
    for (const record of rows.value) {
        const key = groupKeyOf(record)
        let group = groups.get(key)
        if (!group) {
            group = {
                key,
                license: record.license || '',
                did: record.did || '',
                trafficGb: 0,
                amountCents: 0,
                pricedCount: 0,
                countries: [],
                products: [],
            }
            groups.set(key, group)
        }
        group.trafficGb += Number(record.trafficGb) || 0
        // 只有取到价的行贡献金额：priced=false 的行金额是「缺失」不是 0（见 deviceListFormatters）
        if (record.priced !== false) {
            group.amountCents += Number(record.amount) || 0
            group.pricedCount += 1
        }
        const country = fmtCountry(record)
        if (!group.countries.includes(country)) group.countries.push(country)
        if (record.productId && !group.products.some(p => p.productId === record.productId)) {
            group.products.push({ productId: record.productId, productName: record.productName || '' })
        }
    }
    return [...groups.values()]
})

function groupAmountText(group) {
    // 整个 license 都没取到价时显示 `-`（与明细行同口径），不显示 ¥0.00
    return group.pricedCount ? fmtAmountCny(group.amountCents) : '-'
}

function groupCountriesText(group) {
    if (group.countries.length > 3) return `${group.countries.slice(0, 3).join('、')} 等 ${group.countries.length} 个`
    return group.countries.join('、') || '—'
}

function groupProductsText(group) {
    if (!group.products.length) return '—'
    const first = group.products[0].productName || group.products[0].productId
    return group.products.length > 1 ? `${first} 等 ${group.products.length} 个` : first
}

/** 多产品 / 多国家时用 tooltip 列全，列表宽度不足以平铺 */
function groupProductsTooltip(group) {
    return group.products.map(p => `${p.productName || '—'}(${p.productId})`).join('、')
}

function groupCountriesTooltip(group) {
    return group.countries.join('、')
}

/** 提交参数：空串一律不传 —— 后端对 keyword/productId 是「精准匹配」，传空串会 0 命中 */
function buildParams() {
    const kw = keyword.value.trim()
    const pid = productId.value.trim()
    return {
        billId: props.billId,
        queryType: queryType.value,
        keyword: kw || undefined,
        productId: pid || undefined,
    }
}

async function handleSearch() {
    // 两个条件都空时前端直接拦截，不发请求（后端虽返回空结果，但本地提示反馈更快）
    if (!hasQuery.value) {
        message.warning('请输入查询条件')
        return
    }
    const seq = ++querySeq.value
    loading.value = true
    try {
        const res = await getTrafficBillDeviceDetail(buildParams())
        if (seq !== querySeq.value) return
        if (res.code === 0) {
            const data = res.data || {}
            // 查询中不清空 rows，失败也保留上一次结果：否则失败瞬间表格闪空，
            // 用户会以为「查到了但数据没了」
            rows.value = data.list || []
            rowCount.value = Number(data.rowCount) || 0
            licenseCount.value = Number(data.licenseCount) || 0
            truncated.value = !!data.truncated
            searched.value = true
        }
    } finally {
        // 只有最新序号才有权关 loading，否则慢请求会把新请求的 loading 提前关掉
        if (seq === querySeq.value) loading.value = false
    }
}

function handleReset() {
    // 作废在途请求：否则重置后迟到的响应会把结果又填回来，页面回到「空白态」失败
    querySeq.value += 1
    queryType.value = 1
    keyword.value = ''
    productId.value = ''
    loading.value = false
    searched.value = false
    rows.value = []
    rowCount.value = 0
    licenseCount.value = 0
    truncated.value = false
}
</script>

<template>
    <div>
        <a-form layout="inline" class="mb-16">
            <a-form-item>
                <a-select placeholder="请选择查询维度" v-model:value="queryType" :options="queryTypeOptions" style="width: 110px" />
            </a-form-item>
            <a-form-item>
                <a-input v-model:value="keyword" :placeholder="keywordPlaceholder" allow-clear style="width: 240px"
                    @press-enter="handleSearch" />
            </a-form-item>
            <a-form-item>
                <a-input v-model:value="productId" placeholder="请输入产品ID（精准匹配）" allow-clear style="width: 220px"
                    @press-enter="handleSearch" />
            </a-form-item>
            <a-form-item>
                <a-button type="primary" :loading="loading" @click="handleSearch">
                    <template #icon>
                        <SearchOutlined />
                    </template>查询
                </a-button>
                <a-button class="ml-8" @click="handleReset">
                    <template #icon>
                        <ReloadOutlined />
                    </template>重置
                </a-button>
            </a-form-item>
        </a-form>

        <a-spin :spinning="loading">
            <!-- 命中行数触顶时必须显式提示，否则用户会把不完整的结果当成全量 -->
            <a-alert v-if="truncated" type="warning" show-icon :closable="false" class="mb-12"
                title="命中行数达到查询上限，结果可能不完整——请缩小查询范围（如指定 License）。" />

            <!-- 未查询（默认态，需求要求此 Tab 初始为空） -->
            <a-empty v-if="mode === 'idle'" description="请输入查询条件后点击查询" />

            <!-- 查了没命中：与「没查」文案区分，用户才能判断是条件写错还是真没数据 -->
            <a-empty v-else-if="mode === 'empty'" description="未查询到设备流量明细" />

            <template v-else>
                <!-- 设备数与明细行数都要给：一个 license 可能对应多行，只给一个数会让用户对不上行数 -->
                <div class="stat-bar">{{ statText }}</div>

                <!--
                  **统一列表**：一行 = 一个 license（含空 license 按 did 归组的情况）。
                  单条与多条走完全相同的表格 —— 见组件头注释（用户指令：不再区分展现形式）。
                  ⚠️ 无「查看明细」入口：一行已是最细维度（后端行粒度 = 产品ID×license×did×国家码），
                     再点开并没有更细的数据 —— 见列定义上方的删除说明。
                -->
                <a-table :data-source="deviceGroups" :columns="DEVICE_LIST_COLUMNS" bordered size="small"
                    row-key="key" :pagination="false" :scroll="{ x: DEVICE_LIST_TABLE_WIDTH }">
                    <template #bodyCell="{ column, record }">
                        <template v-if="column.key === 'license'">
                            <div>{{ record.license || '—' }}</div>
                            <div v-if="record.did" class="sub-text">{{ record.did }}</div>
                        </template>
                        <template v-else-if="column.key === 'products'">
                            <div>{{ groupProductsText(record) }}</div>
                            <div v-if="record.products.length === 1" class="sub-text">{{ record.products[0].productId }}
                            </div>
                            <a-tooltip v-else-if="record.products.length > 1" :title="groupProductsTooltip(record)">
                                <div class="sub-text">共 {{ record.products.length }} 个产品</div>
                            </a-tooltip>
                        </template>
                        <template v-else-if="column.key === 'countries'">
                            <div>{{ groupCountriesText(record) }}</div>
                            <a-tooltip v-if="record.countries.length > 3" :title="groupCountriesTooltip(record)">
                                <div class="sub-text">查看全部</div>
                            </a-tooltip>
                        </template>
                        <template v-else-if="column.key === 'trafficGb'">{{ fmtDeviceTrafficGb(record.trafficGb) }}
                        </template>
                        <template v-else-if="column.key === 'amount'">{{ groupAmountText(record) }}</template>
                    </template>
                    <template #emptyText>
                        <a-empty description="暂无设备流量明细" />
                    </template>
                </a-table>
                <!-- 汇总额提示：金额是逐行四舍五入后求和（与「产品明细」Sheet 摊算口径一致），
                     与账单总额不一定能整除对应，必须说清权威金额在哪 -->
                <a-alert type="info" show-icon :closable="false" class="mt-12"
                    title="设备级金额为摊算值，权威金额见上方「账单详情」。" />
            </template>
        </a-spin>

    </div>
</template>

<style scoped>
/* 注：原 `.section-title` 规则随「单条详情」分支一起删除（该分支已并入统一列表，
   Tab 标签本身即是标题，不再需要面板内标题样式） */
.stat-bar {
    margin-bottom: 12px;
    font-size: 13px;
    color: #606266;
}

/* 第二行小号灰字（DID / 产品ID）：视觉从属于上一行的主信息 */
.sub-text {
    margin-top: 2px;
    font-size: 12px;
    color: #909399;
    line-height: 1.4;
}

.text-warning {
    color: #fa8c16;
}
</style>
