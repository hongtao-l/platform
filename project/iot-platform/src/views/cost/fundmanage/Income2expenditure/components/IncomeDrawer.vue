<template>
  <a-drawer v-model:open="visible" title="收支明细" :size="1200" destroy-on-hidden>
    <template #title>
      <div class="flex items-center justify-between w-full">
        <span class="font-bold text-16">收支明细</span>
        <a-button @click="handleExport">
          <template #icon><DownloadOutlined /></template>导出数据
        </a-button>
      </div>
    </template>

    <!-- 搜索区域 -->
    <a-form :model="queryForm" layout="inline" class="mb-16">
      <a-form-item>
        <a-input v-model:value="queryForm.serialNumber" placeholder="输入业务单号" allow-clear style="width: 220px" />
      </a-form-item>
      <a-form-item>
        <a-input v-model:value="queryForm.tradeSummary" placeholder="输入交易摘要" allow-clear style="width: 220px" />
      </a-form-item>
      <a-form-item>
        <a-cascader v-model:value="queryForm.typeValueList" :options="typeList" change-on-select multiple
          style="width: 260px" allow-clear placeholder="请选择收支类型（可多选）"
          :field-names="{ label: 'key', value: 'value', children: 'subList' }" />
      </a-form-item>
      <a-form-item>
        <div style="display: flex; align-items: center; gap: 8px;">
          <a-select v-model:value="timezoneMode" @change="onTimezoneChange" style="width: 120px"
            :options="[
              { label: 'UTC时间', value: 'utc' },
              { label: 'UTC+8时间', value: 'utc8' },
            ]" />
          <a-range-picker v-model:value="queryForm.tradeTime"
            :placeholder="['开始日期', '结束日期']" format="YYYY-MM-DD" style="width: 260px" />
        </div>
      </a-form-item>
      <a-form-item>
        <a-button type="primary" @click="handleSearch">
          <template #icon><SearchOutlined /></template>查询
        </a-button>
        <a-button @click="handleReset" class="ml-8">
          <template #icon><ReloadOutlined /></template>重置
        </a-button>
      </a-form-item>
    </a-form>

    <!-- 汇总信息 -->
    <div class="flex justify-end mb-12 text-14 gap-24">
      <span>
        当页小计 (CNY)：
        <span class="font-600">¥ {{ pageSubtotal }}</span>
      </span>
      <span>
        总计 (CNY)：
        <span class="font-600 color-#409eff">¥ {{ fen2yuan(grandTotal) }}</span>
      </span>
    </div>

    <!-- 数据表格 -->
    <a-table :data-source="tableData" :loading="loading" bordered :columns="columns"
      row-key="id" :scroll="{ x: 1850 }" :pagination="tablePagination" @change="handleTableChange">
      <template #bodyCell="{ column, record }">
        <template v-if="column.key === 'tradeType'">
          <!-- 与平台端「账户明细」一致：收入绿 / 支出红；a-tag 内只放一个文本节点（Tag 只取第一个子节点） -->
          <a-tag :color="record.type === 1 ? 'green' : 'red'">{{ getTradeLabel(record) }}</a-tag>
        </template>
        <template v-else-if="column.key === 'tradeSummary'">
          <!-- 原生 title 的悬浮延迟由浏览器控制（约 1s），改用 a-tooltip（默认 0.1s） -->
          <a-tooltip :title="record.tradeSummary" placement="topLeft" :mouse-enter-delay="0.1">
            <span class="trade-summary-ellipsis">{{ record.tradeSummary }}</span>
          </a-tooltip>
        </template>
        <template v-else-if="column.key === 'tradeAmount'">
          <span :class="record.type === 1 ? 'color-#67c23a' : 'color-#f56c6c'">
            {{ record.type === 1 ? "+" : "-" }}{{ fen2yuan(record.tradeAmount) }}
          </span>
        </template>
        <template v-else-if="column.key === 'tradeOriginalAmount'">
          <span v-if="isLegacyTradeOriginalAmount(record)">-</span>
          <span v-else :class="record.type === 1 ? 'color-#67c23a' : 'color-#f56c6c'">
            {{ record.type === 1 ? "+" : "-" }}{{ fen2yuan(record.tradeOriginalAmount) }}
          </span>
        </template>
        <template v-else-if="column.key === 'tradeDiscount'">
          <span>{{ formatTradeDiscount(record.tradeDiscount) }}</span>
        </template>
        <template v-else-if="column.key === 'amount'">
          <span class="font-600">
            ¥ {{ record.type === 1 ? "" : "-" }}{{ fen2yuan(record.amount) }}
          </span>
        </template>
        <template v-else-if="column.key === 'accountBalance'">
          <span class="font-600">¥ {{ fen2yuan(record.accountBalance) }}</span>
        </template>
        <template v-else-if="column.key === 'createdAt'">
          <div>{{ fmtUTC(record.createdAt) }}</div>
          <div class="text-12" style="color: #909399;">{{ fmtUTC8(record.createdAt) }}</div>
        </template>
      </template>
    </a-table>
  </a-drawer>
</template>

<script setup>
import { ref, watch, computed } from "vue";
import { SearchOutlined, ReloadOutlined, DownloadOutlined } from "@antdv-next/icons";
import { tradeRecordList, tradeTypeList, exportTradeRecord } from "@/api/fund/index";
import { saveAs } from "@/utils/download";
import dayjs from "dayjs";
import { fen2yuan } from "@/utils/index";
import { isLegacyTradeOriginalAmount } from "@/utils/tradeRecord.js";

const visible = defineModel({ type: Boolean, default: false });

// 时区模式
const timezoneMode = ref("utc8");

// 分页
const page = ref(1);
const pageSize = ref(10);
const total = ref(0);
const loading = ref(false);

// 排序
const orderBy = ref("created_at");
const orderType = ref("desc");

// 搜索表单
const queryForm = ref({
  serialNumber: "",
  tradeSummary: "",
  typeValueList: [],
  tradeTime: [],
});

// 数据
const tableData = ref([]);
const typeList = ref([]);
const tradeTypeLabels = ref({});

// 交易折扣展示：仅 0 < 折扣 < 1 显示百分比；0、1 及其他值统一显示 "-"
function formatTradeDiscount(value) {
  const rate = Number(value);
  if (rate > 0 && rate < 1) return `${(rate * 100).toFixed(2).replace(/\.00$/, "")}%`;
  return "-";
}

// 当前页小计（结算CNY）
const pageSubtotal = computed(() => {
  const sum = tableData.value.reduce((acc, row) => {
    return acc + (row.type === 1 ? row.amount : -row.amount);
  }, 0);
  return fen2yuan(sum);
});

// 总计（后端返回）
const grandTotal = ref("0.00")

// 打开时重置筛选并加载
watch(visible, (val) => {
  if (val) {
    handleReset();
  }
});

// 构建查询参数
function buildParams() {
  const params = {};

  if (queryForm.value.serialNumber) {
    params.serialNumber = queryForm.value.serialNumber;
  }

  if (queryForm.value.tradeSummary) {
    params.tradeSummary = queryForm.value.tradeSummary;
  }

  const typeValues = queryForm.value.typeValueList;
  if (typeValues && typeValues.length > 0) {
    const typeSet = new Set();
    const tradeTypeSet = new Set();
    const tradeSubTypeSet = new Set();
    typeValues.forEach((path) => {
      if (Array.isArray(path)) {
        if (path[0] != null) typeSet.add(path[0]);
        if (path[1] != null) tradeTypeSet.add(path[1]);
        if (path[2] != null) tradeSubTypeSet.add(path[2]);
      } else if (path != null) {
        typeSet.add(path);
      }
    });
    if (typeSet.size > 0) params.type = Array.from(typeSet);
    if (tradeTypeSet.size > 0) params.tradeType = Array.from(tradeTypeSet);
    if (tradeSubTypeSet.size > 0) params.tradeSubType = Array.from(tradeSubTypeSet);
  }

  if (queryForm.value.tradeTime && queryForm.value.tradeTime.length === 2) {
    // a-range-picker 绑 dayjs 数组；.unix() 得到秒时间戳（本地时区零点），与原 value-format="X" 等价
    let startTime = queryForm.value.tradeTime[0].unix();
    let endTime = queryForm.value.tradeTime[1].unix();
    // UTC 模式：picker 返回本地(CST)零点时间戳，+28800 转为 UTC 零点
    if (timezoneMode.value === "utc") {
      startTime = startTime + 28800;
      endTime = endTime + 28800;
    }
    // UTC+8 模式：picker 返回的就是 CST 零点时间戳，直接用
    // 注：tradeRecordList API 层已对 createdEndTime 做 getEndTimeStamp(+24h)，此处不再重复处理
    params.createdStartTime = startTime;
    params.createdEndTime = endTime;
  }

  return params;
}

// 获取列表
async function getList() {
  loading.value = true
  try {
    const res = await tradeRecordList({
      ...buildParams(),
      page: page.value,
      pageSize: pageSize.value,
      orderBy: orderBy.value,
      orderType: orderType.value,
    });
    if (res.code === 0) {
      tableData.value = res.data.list;
      grandTotal.value = res.data.totalAmount
      total.value = res.data.page.totalCount;
    }
  } finally { loading.value = false }
}

// 获取收支类型标签
function getTradeLabel(row) {
  const typeName = row.type === 1 ? "收入" : "支出";
  const tradeTypeName = tradeTypeLabels.value[row.tradeType] || "";
  const subTypeName = tradeTypeLabels.value[row.tradeSubType] || "";
  if (subTypeName && tradeTypeName) return `${typeName}-${tradeTypeName}-${subTypeName}`;
  if (subTypeName) return `${typeName}-${subTypeName}`;
  if (tradeTypeName) return `${typeName}-${tradeTypeName}`;
  return typeName;
}

// 格式化 UTC 时间（用于表格展示）
function fmtUTC(ts) {
  return ts ? dayjs.unix(ts).utc().format("YYYY-MM-DD HH:mm:ss") + " (UTC)" : "--";
}

// 格式化 UTC+8 时间（用于表格展示）
function fmtUTC8(ts) {
  return ts ? dayjs.unix(ts).utcOffset(8).format("YYYY-MM-DD HH:mm:ss") + " (UTC+8)" : "--";
}

// 时区切换时清空已选时间
function onTimezoneChange() {
  queryForm.value.tradeTime = [];
}

// 获取收支类型列表
async function getTradeTypeList() {
  const res = await tradeTypeList();
  if (res.code === 0) {
    typeList.value = res.data;
    // 递归构建标签映射
    function buildLabels(list) {
      list.forEach((item) => {
        tradeTypeLabels.value[item.value] = item.key;
        if (item.subList && item.subList.length > 0) {
          buildLabels(item.subList);
        }
      });
    }
    buildLabels(res.data);
  }
}

// 查询
function handleSearch() {
  page.value = 1;
  getList();
}

// 重置
function handleReset() {
  queryForm.value = {
    serialNumber: "",
    tradeSummary: "",
    typeValueList: [],
    tradeTime: [],
  };
  orderBy.value = "created_at";
  orderType.value = "desc";
  page.value = 1;
  pageSize.value = 10;
  getList();
}

// a-table 排序 + 翻页统一走 @change
function handleTableChange(pagination, _filters, sorter) {
  page.value = pagination?.current || page.value
  pageSize.value = pagination?.pageSize || pageSize.value
  if (sorter?.field === 'createdAt') {
    orderBy.value = "created_at";
    orderType.value = sorter.order === 'ascend' ? 'asc' : 'desc';
    page.value = 1
  }
  getList();
}

// 导出
async function handleExport() {
  try {
    const res = await exportTradeRecord({
      ...buildParams(),
      orderBy: orderBy.value,
      orderType: orderType.value,
    });
    const fileName = `收支明细_${dayjs().format("YYYYMMDDHHmmss")}.xlsx`;
    saveAs(res, fileName);
  } catch (error) {
    console.error("导出失败:", error);
  }
}

// 收支类型列表在组件挂载时加载一次
getTradeTypeList();

const tablePagination = computed(() => ({
  current: page.value,
  pageSize: pageSize.value,
  total: total.value,
  showSizeChanger: true,
  pageSizeOptions: ['10', '20', '50', '100'],
  showTotal: (t) => `共 ${t} 条`,
}))

const columns = [
  // 收支类型不换行（a-tag 默认 nowrap）：tag 内 12px 字号下最宽类型「支出-私有云费用-COS对象存储」实测 184.8px，
  // 单元格 padding 32 ⇒ 单行需 216.8px，取 230（可用 198，余量 13.2），与平台端「账户明细」桌一致；
  // ellipsis 仅作兜底：将来出现更长类型时单元格裁剪，而不是越界压到「交易摘要」（页面设计 §8.4b）
  { title: '收支类型', key: 'tradeType', width: 230, ellipsis: true },
  // v64：调差摘要记录「出账前→出账后」流量/金额（约 140 字符），列宽放不下，省略 + hover 看全文
  // v68：showTitle:false 关掉 td 上的原生 title（浏览器控制延迟约 1s），悬浮改由 a-tooltip（默认 0.1s）
  { title: '交易摘要', dataIndex: 'tradeSummary', key: 'tradeSummary', width: 320, ellipsis: { showTitle: false } },
  { title: '交易币种', dataIndex: 'tradeCurrency', key: 'tradeCurrency', width: 110 },
  { title: '交易原价', key: 'tradeOriginalAmount', width: 130 },
  { title: '交易折扣', key: 'tradeDiscount', width: 100 },
  { title: '交易折后价', key: 'tradeAmount', width: 130 },
  { title: '结算汇率', dataIndex: 'exchangeRate', key: 'exchangeRate', width: 110 },
  { title: '结算CNY', key: 'amount', width: 130 },
  { title: '账户余额CNY', key: 'accountBalance', width: 160 },
  { title: '收支时间', key: 'createdAt', dataIndex: 'createdAt', width: 220, sorter: true },
  { title: '业务单号', dataIndex: 'serialNumber', key: 'serialNumber', width: 190 },
]
</script>

<style scoped>
/* 交易摘要：单元格内单行省略（hover 提示由 a-tooltip 提供，见 columns 的 ellipsis.showTitle:false） */
.trade-summary-ellipsis {
  display: block;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}
</style>
