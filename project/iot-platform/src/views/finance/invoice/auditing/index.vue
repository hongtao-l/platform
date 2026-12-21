<script setup>
import { ref, computed } from "vue";
import SearchVue from "./search.vue";
import { useRouter } from "vue-router";
import { getFapiaoRecordList, fapiaoRecordAudit } from "@/api/finance/index.js";
import { App } from "antdv-next";
import { WarningFilled, DownloadOutlined, EyeOutlined, CheckCircleOutlined, FileTextOutlined } from "@antdv-next/icons";
import { formatDateTime, fen2yuan } from "@/utils";
import audit from "./audit.vue";
import makePayment from "./makePayment.vue";

const { message } = App.useApp()

// 表格数据
const tableData = ref([]);
const showAudit = ref(false);
const showMakePayment = ref(false);
// 分页相关
const page = ref(1);
const pageSize = ref(10);
const total = ref(10);
const tableRow = ref({});
// 排序相关 — 默认按申请时间倒序（与后端默认顺序、收票管理页保持一致）
const sortBy = ref("created_at");
const sortOrder = ref("desc");

// 搜索表单
const searchForm = ref({
  serialNumber: "",
  companyId: "",
  companyName: "",
  status: null,
  timeType: "applyTime",
  timeRange: [],
});

// 保存格式化后的查询参数
const searchParams = ref({});

// 发票抬头详情弹窗
const headerDialogVisible = ref(false);
const currentHeaderRow = ref({});

function viewHeader(row) {
  currentHeaderRow.value = row;
  headerDialogVisible.value = true;
}

// 处理排序
const sortFieldMap = { createdAt: 'created_at', invoiceTime: 'invoice_time' }
const handleTableChange = (pagination, filters, sorter, extra) => {
  if (pagination) {
    page.value = pagination.current || page.value;
    pageSize.value = pagination.pageSize || pageSize.value;
  }
  // a-table 的 change 事件始终携带「当前排序态」（翻页时 sorter 也有值），
  // 必须用第 4 个参数 action 区分动作：只有点表头排序才更新排序并回第 1 页，
  // 否则每次翻页都会被误判成排序、被重置回第 1 页（与本模块信用额度列表同源的历史 bug）。
  if (extra && extra.action === 'sort') {
    // dataIndex/key 同值，取 sorter.field 为主、columnKey 兜底，避免列头字段缺失时排序参数不下发
    const field = (sorter && (sorter.field || sorter.columnKey)) || ''
    sortBy.value = sorter && sorter.order ? (sortFieldMap[field] || '') : '';
    sortOrder.value = sorter && sorter.order === 'ascend' ? 'asc' : sorter && sorter.order === 'descend' ? 'desc' : '';
    page.value = 1;
  }
  getList();
};

const router = useRouter();
// 处理详情
const handleDetail = (row) => {
  router.push(`/finance/invoice/info?id=${row.id}`);
};

// 处理审核
const handleAudit = (row) => {
  showAudit.value = true;
  tableRow.value = row;
};
//开票操作
const handOpen = (row) => {
  showMakePayment.value = true;
  tableRow.value = row;
};
// 处理下载
const handleDownload = (row) => {
  try {
    const urls = typeof row.file === 'string' ? JSON.parse(row.file) : row.file
    const list = Array.isArray(urls) ? urls : [urls]
    list.filter(Boolean).forEach(url => window.open(url))
  } catch {
    if (row.file) window.open(row.file)
  }
};

// 获取状态样式
const getStatusType = (status) => {
  // 0待审核、1审核未通过、2开票中、3已开票
  switch (status) {
    case 0:
      return "待审核";
    case 1:
      return "审核未通过";
    case 2:
      return "开票中";
    case 3:
      return "已开票";
    default:
      return "--";
  }
};

// 处理搜索
const handleSearch = (params) => {
  searchParams.value = params;
  page.value = 1;
  getList();
};

// 处理重置
const handleReset = () => {
  searchParams.value = {};
  page.value = 1;
  getList();
};
const getList = async () => {
  const params = {
    page: page.value,
    pageSize: pageSize.value,
    status: -1,
    ...searchParams.value,
    ...(sortBy.value && sortOrder.value ? { orderBy: sortBy.value, orderType: sortOrder.value } : {}),
  };
  const res = await getFapiaoRecordList(params);
  if (res.code == 0) {
    tableData.value = res.data.list;
    total.value = res.data.page.totalCount;
  }
};
getList();
const formatFapiaoType = (row) => {
  const proofMap = { 1: '专票', 2: '普票' }
  const expressMap = { 1: '电子', 2: '纸质' }
  const proof = proofMap[row.proofType] || ''
  const express = expressMap[row.expressType] || ''
  return proof && express ? `增值税${express}${proof}` : proof || express || '--'
};
//审核成功回调
const handleAuditSuccess = () => {
  getList();
};
//开票提交
const handleMakePaymentSubmit = async (fileList) => {
  const params = {
    serialNumber: tableRow.value.serialNumber,
    status: 3,
    fapiaoFile: JSON.stringify(fileList),
  };
  const res = await fapiaoRecordAudit(params);
  if (res.code == 0) {
    message.success("成功");
    showMakePayment.value = false;
    getList();
  }
};

const tablePagination = computed(() => ({
  current: page.value,
  pageSize: pageSize.value,
  total: total.value,
  showSizeChanger: true,
  pageSizeOptions: ['10', '20', '50', '100'],
  showTotal: (t) => `共 ${t} 条`,
}))

const columns = [
  { title: "序号", key: "index", width: 60, align: "center" },
  { title: "申请企业", key: "company", width: 200 },
  { title: "申请编号", dataIndex: "serialNumber", key: "serialNumber", width: 200 },
  { title: "开票金额(CNY)", key: "amount", width: 150, align: "right" },
  { title: "发票抬头", key: "header", width: 200 },
  { title: "发票类型", key: "fapiaoType", width: 150, align: "center" },
  { title: "申请时间", key: "createdAt", dataIndex: "createdAt", width: 180, align: "center", sorter: true, defaultSortOrder: 'descend', sortDirections: ['descend', 'ascend'] },
  { title: "审核账号", key: "auditUser", width: 120, align: "center" },
  { title: "状态", key: "status", width: 120, align: "center" },
  { title: "开票时间", key: "invoiceTime", dataIndex: "invoiceTime", width: 180, align: "center", sorter: true },
  { title: "开票附件", key: "file", width: 120, align: "center" },
  { title: "操作", key: "action", width: 150, align: "center", fixed: "right" },
]

const headerItems = computed(() => {
  const h = currentHeaderRow.value.fapiaoHeader || {}
  return [
    { key: 'title', label: '发票抬头', content: h.title || '-' },
    { key: 'code', label: '纳税人识别号', content: h.code || '-' },
    { key: 'bankTitle', label: '开户行', content: h.bankTitle || '-' },
    { key: 'bankAccount', label: '银行账号', content: h.bankAccount || '-' },
    { key: 'address', label: '注册地', content: h.address || '-' },
    { key: 'phone', label: '联系电话', content: h.phone || '-' },
  ]
})
</script>

<template>
  <SearchVue v-model="searchForm" @search="handleSearch" @reset="handleReset" />
  <a-table :data-source="tableData" bordered :columns="columns" row-key="id"
    :pagination="tablePagination" :scroll="{ x: 1700 }" class="invoice-table" @change="handleTableChange">
    <template #bodyCell="{ column, record, index }">
      <template v-if="column.key === 'index'">
        {{ index + 1 + (page - 1) * pageSize }}
      </template>

      <template v-else-if="column.key === 'company'">
        <div class="enterprise-info">
          <div class="enterprise-name">{{ record.companyName }}</div>
          <div class="enterprise-id">{{ record.companyId }}</div>
        </div>
      </template>

      <template v-else-if="column.key === 'amount'">
        <span class="amount">¥{{ fen2yuan(record.amount) }}</span>
      </template>

      <template v-else-if="column.key === 'header'">
        <div>{{ record.fapiaoHeader?.title || '-' }}</div>
        <a-button type="link" size="small" class="p-0" @click="viewHeader(record)"><template #icon><EyeOutlined /></template>查看</a-button>
      </template>

      <template v-else-if="column.key === 'fapiaoType'">
        {{ formatFapiaoType(record) }}
      </template>

      <template v-else-if="column.key === 'createdAt'">
        {{ formatDateTime(record.createdAt) }}
      </template>

      <template v-else-if="column.key === 'auditUser'">
        {{ record.auditUser || "--" }}
      </template>

      <template v-else-if="column.key === 'status'">
        <div class="flex items-center">
          <a-tag :color="record.status == 1 ? 'red' : 'default'">{{ getStatusType(record.status) }}</a-tag>
          <a-tooltip v-if="record.status === 1" :title="record.auditReason" placement="top">
            <WarningFilled class="ml-4" style="color: #E6A23C; font-size: 14px;" />
          </a-tooltip>
        </div>
      </template>

      <template v-else-if="column.key === 'invoiceTime'">
        {{ formatDateTime(record.invoiceTime) || "--" }}
      </template>

      <template v-else-if="column.key === 'file'">
        <a-button v-if="record.file" type="link" size="small" class="p-0" @click="handleDownload(record)">
          <template #icon><DownloadOutlined /></template>下载
        </a-button>
        <span v-else class="no-file">-</span>
      </template>

      <template v-else-if="column.key === 'action'">
        <a-space size="small">
          <a-button type="link" size="small" class="p-0" @click="handleDetail(record)"><template #icon><EyeOutlined /></template>详情</a-button>
          <a-button v-if="record.status == 0" type="link" size="small" class="p-0" @click="handleAudit(record)">
            <template #icon><CheckCircleOutlined /></template>审核
          </a-button>
          <a-button v-if="record.status == 2" type="link" size="small" class="p-0" danger @click="handOpen(record)">
            <template #icon><FileTextOutlined /></template>开票
          </a-button>
        </a-space>
      </template>
    </template>
  </a-table>

  <audit v-model:show="showAudit" :row="tableRow" @success="handleAuditSuccess" />
  <make-payment v-model:show="showMakePayment" @submit="handleMakePaymentSubmit" />

  <!-- 发票抬头详情 -->
  <a-modal v-model:open="headerDialogVisible" title="发票抬头详情" :width="600" destroy-on-hidden>
    <a-descriptions :column="1" bordered :items="headerItems" />
  </a-modal>
</template>

<style scoped lang="scss">
.enterprise-info {
  display: flex;
  flex-direction: column;
  gap: 4px;

  .enterprise-name {
    font-size: 14px;
    font-weight: 500;
    color: #303133;
  }

  .enterprise-id {
    font-size: 12px;
    color: #909399;
  }
}
</style>
