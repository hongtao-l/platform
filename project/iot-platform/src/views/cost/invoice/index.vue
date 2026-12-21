<template>
  <hmContainer>
    <a-card variant="borderless">
      <a-alert show-icon type="info" class="mb-16" :closable="false">
        <template #description>
          <ol class="pl-14">
            <li class="mb-3">
              可开票订单来源：平台消费账户充值（主动充值汇款金额）。单个订单不可拆分开票，但多个可合并开票。一般会在收到申请后<span class="color-#f07f30">3个工作日</span>内为您开票。
            </li>
            <li class="mb-3">
              发票抬头需于认证企业主体名称一致
              <span class="color-#f07f30">发票抬头需于认证企业主体名称一致</span
              >，切勿随意修改。若企业需要变更发票抬头，请先根据变更情况找平台管理员申请认证主体变更，以免影响开票过程。
            </li>
            <li>一张发票只能有一个发票类目。</li>
          </ol>
        </template>
      </a-alert>
      <div class="flex">
        <a-card hoverable style="flex: 2" variant="borderless">
          <h3 class="mb-16">可开票金额</h3>
          <div class="text-28 font-bold color-#0000AA">
            ￥{{ fen2yuan(fapiaoStatistics.canInvoiceAmount) }}
          </div>
          <div class="flex items-baseline mt-16">
            累计充值：
            <strong class="small-money">
              ￥{{ fen2yuan(fapiaoStatistics.totalRechargeAmount) }}</strong
            >
            &nbsp;- 历史已开票金额：
            <strong class="small-money">
              ￥{{ fen2yuan(fapiaoStatistics.historyInvoiceAmount) }}</strong
            >
            &nbsp;- 开票申请中金额：
            <strong class="small-money">
              ￥{{ fen2yuan(fapiaoStatistics.historyInvoicingAmount) }}</strong
            >
          </div>
          <a-button v-hasPermi="'cost:invoice:apply'" type="primary" class="mt-16" @click="toApply">
            <template #icon><FileAddOutlined /></template>申请开票
          </a-button>
        </a-card>
        <a-card hoverable class="flex-1 ml-16" variant="borderless">
          <div class="flex">
            <h3 class="font-bold">发票信息与接收方式</h3>
            <a-button v-hasPermi="'cost:invoice:manage'" type="link" class="ml-auto text-14" @click="toManage">
              <template #icon><RightOutlined /></template>去管理
            </a-button>
          </div>
          <div class="flex flex-col mt-24">
            <p class="mb-16">
              <span class="color-#666">发票抬头：</span>
              {{ fapiaoInfo.title || "--" }}
            </p>
            <p class="mb-16">
              <span class="color-#666">发票类型：</span>
              {{ formateType(fapiaoInfo.proofType) || "--" }}
            </p>
            <p class="mb-16">
              <span class="color-#666">默认邮箱：</span>
              {{ defaultEmail.email || "" }}
            </p>
          </div>
        </a-card>
      </div>
    </a-card>
    <a-card class="mt-16" variant="borderless">
      <SearchVue v-model="searchForm" @search="handleSearch" />
      <a-table :data-source="tableData" :loading="loading" bordered :columns="columns"
        row-key="id" :scroll="{ x: 1400 }" :pagination="tablePagination" @change="handleTableChange">
        <template #bodyCell="{ column, record, index }">
          <template v-if="column.key === 'index'">
            {{ (page - 1) * pageSize + index + 1 }}
          </template>
          <template v-else-if="column.key === 'amount'">
            {{ fen2yuan(record.amount) }}
          </template>
          <template v-else-if="column.key === 'fapiaoHeader'">
            <div>{{ record.fapiaoHeader?.title || '-' }}</div>
            <a-button type="link" size="small" class="p-0" @click="viewHeader(record)">
              <template #icon><EyeOutlined /></template>查看
            </a-button>
          </template>
          <template v-else-if="column.key === 'fapiaoType'">
            {{ getFapiaoTypeText(record) }}
          </template>
          <template v-else-if="column.key === 'receiverInfo'">
            <a-button type="link" size="small" class="p-0" @click="handleView(record)">
              <template #icon><EyeOutlined /></template>查看
            </a-button>
          </template>
          <template v-else-if="column.key === 'createdAt'">
            {{ formatDateTime(record.createdAt) }}
          </template>
          <template v-else-if="column.key === 'applyUser'">
            {{ record.applyUser || "--" }}
          </template>
          <template v-else-if="column.key === 'status'">
            <a-tag v-if="record.status === 0" color="warning">待审核</a-tag>
            <a-tag v-else-if="record.status == 2" color="processing">开票中</a-tag>
            <a-tag v-else-if="record.status == 3" color="success">已开票</a-tag>
            <template v-else-if="record.status == 1">
              <a-tag color="error" class="mr-4">审核不通过</a-tag>
              <a-tooltip v-if="record.auditReason">
                <template #title>{{ record.auditReason }}</template>
                <InfoCircleOutlined class="color-#ff4d4f" />
              </a-tooltip>
            </template>
            <a-tag v-else>{{ getStatusText(record.status) }}</a-tag>
          </template>
          <template v-else-if="column.key === 'action'">
            <a-space :size="8">
              <a-button type="link" size="small" class="p-0" @click="toDetali(record)">
                <template #icon><EyeOutlined /></template>详情
              </a-button>
              <a-button v-hasPermi="'cost:invoice:download'" type="link" size="small" class="p-0" v-if="record.file" @click="download(record)">
                <template #icon><DownloadOutlined /></template>下载
              </a-button>
            </a-space>
          </template>
        </template>
      </a-table>
    </a-card>

    <!-- 发票抬头详情 -->
    <a-modal v-model:open="headerDialogVisible" title="发票抬头详情" :width="600" :mask="{ closable: false }" destroy-on-hidden>
      <a-descriptions :column="1" bordered :items="headerItems" />
    </a-modal>
  </hmContainer>
</template>
<script setup>
import { ref, computed } from "vue";
import { RightOutlined, InfoCircleOutlined, EyeOutlined, DownloadOutlined, FileAddOutlined } from "@antdv-next/icons";
import { App } from "antdv-next";
import SearchVue from "./search.vue";
import { useRouter } from "vue-router";
import { formatDateTime, fen2yuan } from "@/utils/index.js";
import {
  getDefaultFapiaoHeader,
  getDefaultEmail,
  getFapiaoRecordList,
  getFapiaoRecordStatistics,
} from "@/api/fund/index.js";

const { modal } = App.useApp()
const page = ref(1);
const pageSize = ref(10);
const total = ref(0);
const loading = ref(false);
const defaultEmail = ref({});
const fapiaoInfo = ref({});
const fapiaoStatistics = ref({
  historyInvoiceAmount: 0,
  historyInvoicingAmount: 0,
  totalRechargeAmount: 0,
}); // 可开票金额统计
const tableData = ref([]);

// 搜索表单
const searchForm = ref({
  serialNumber: "",
  orderID: "",
  applyTime: [],
  fapiaoType: "",
  status: -1,
});

// 保存转换后的查询参数
const searchParams = ref({});

// 发票抬头详情弹窗
const headerDialogVisible = ref(false);
const currentHeaderRow = ref({});

const headerItems = computed(() => {
  const h = currentHeaderRow.value.fapiaoHeader || {}
  return [
    { key: 'title', label: '发票抬头', content: h.title || '-' },
    { key: 'code', label: '纳税人识别号', content: h.code || '-' },
    { key: 'bankTitle', label: '开户行', content: h.bankTitle || '-' },
    { key: 'bankAccount', label: '开户行账号', content: h.bankAccount || '-' },
    { key: 'address', label: '地址', content: h.address || '-' },
    { key: 'phone', label: '电话', content: h.phone || '-' },
  ]
})

function viewHeader(row) {
  currentHeaderRow.value = row;
  headerDialogVisible.value = true;
}

function getFapiaoTypeText(row) {
  const proofMap = { 1: '专票', 2: '普票' }
  const expressMap = { 1: '电子', 2: '纸质' }
  const proof = proofMap[row.proofType] || ''
  const express = expressMap[row.expressType] || ''
  return proof && express ? `增值税${express}${proof}` : proof || express || '--'
}

function getStatusText(status) {
  const statusMap = {
    0: "待审核",
    1: "开票中",
    2: "已开票",
    3: "审核不通过",
  };
  return statusMap[status] || "未知状态";
}

function handleView(row) {
  modal.confirm({
    title: "收票信息",
    content: [
      `收件人：${row.deliveryAddressUsername || "--"}`,
      `联系方式：${row.deliveryAddressPhone || "--"}`,
      `收件地址：${row.deliveryAddressAddress || "--"}`,
      `邮箱地址：${row.emailAddress || "--"}`,
    ].join("\n"),
    okText: "确定",
    cancelButtonProps: { style: { display: 'none' } },
    onOk: () => {},
  });
}
const router = useRouter();
function toDetali(row) {
  router.push({
    path: "/cost/invoice/info",
    query: {
      id: row.id,
    },
  });
}
function toApply() {
  router.push({
    path: "/cost/invoice/apply",
  });
}
function toManage() {
  router.push({
    path: "/cost/invoice/manage",
  });
}
function formateType(proofType) {
  if (proofType === 1) {
    return "增值税专用发票";
  } else if (proofType === 2) {
    return "增值税普通发票";
  }
  return "--";
}
//获取默认发票抬头
async function getFapiaoHeader() {
  const res = await getDefaultFapiaoHeader();
  if (res.code == 0) {
    fapiaoInfo.value = res.data;
  }
}
//获取默认收件地址
async function getDefaultEmailInfo() {
  const res = await getDefaultEmail();
  if (res.code == 0) {
    defaultEmail.value = res.data;
  }
}

// 搜索处理
function handleSearch(params) {
  page.value = 1;
  searchParams.value = params;
  getList();
}

async function getList() {
  loading.value = true
  const params = {
    page: page.value,
    pageSize: pageSize.value,
    status: -1,
    ...searchParams.value,
  };
  try {
    const res = await getFapiaoRecordList(params);
    if (res.code == 0) {
      tableData.value = res.data.list;
      total.value = res.data.page.totalCount;
    }
  } finally { loading.value = false }
}
async function getFapiaoStatistics() {
  const res = await getFapiaoRecordStatistics();
  if (res.code == 0) {
    fapiaoStatistics.value = res.data;
  }
}
getFapiaoHeader();
getDefaultEmailInfo();
getList();
getFapiaoStatistics();
//下载发票
async function download(row) {
  try {
    const urls = typeof row.file === 'string' ? JSON.parse(row.file) : row.file
    const list = Array.isArray(urls) ? urls : [urls]
    list.filter(Boolean).forEach(url => window.open(url))
  } catch {
    if (row.file) window.open(row.file)
  }
}

const tablePagination = computed(() => ({
  current: page.value,
  pageSize: pageSize.value,
  total: total.value,
  showSizeChanger: true,
  pageSizeOptions: ['10', '20', '50', '100'],
  showTotal: (t) => `共 ${t} 条`,
}))
function handleTableChange(pagination) {
  page.value = pagination?.current || page.value
  pageSize.value = pagination?.pageSize || pageSize.value
  getList()
}

const columns = [
  { title: '序号', key: 'index', width: 60, align: 'center' },
  { title: '开票方', dataIndex: 'invoiceCompanyName', key: 'invoiceCompanyName', width: 150 },
  { title: '申请编号', dataIndex: 'serialNumber', key: 'serialNumber', width: 170 },
  { title: '开票金额(CNY)', key: 'amount', width: 120 },
  { title: '发票抬头', key: 'fapiaoHeader', width: 160 },
  { title: '发票类型', key: 'fapiaoType', width: 140 },
  { title: '收票信息', key: 'receiverInfo', width: 100 },
  { title: '申请时间', key: 'createdAt', width: 160 },
  { title: '申请账号', key: 'applyUser', width: 140 },
  { title: '状态', key: 'status', width: 150 },
  { title: '操作', key: 'action', width: 130, fixed: 'right' },
]
</script>
<style scoped lang="scss"></style>
