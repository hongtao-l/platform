<template>
  <HmContainer>
    <a-card variant="borderless">
      <div class="text-18 font-600 mb-16 mt-16">提现审核记录</div>
      <SearchVue v-model="searchForm" @search="handleSearch" @reset="handleReset" />
      <a-table :data-source="tableData" style="width: 100%" bordered :columns="columns" row-key="serialNumber"
        :pagination="tablePagination" :scroll="{ x: 1100 }" @change="handleTableChange">
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'company'">
            <div>{{ record.companyName || "--" }}</div>
            <div class="text-12 color-#999">{{ record.companyId || "--" }}</div>
          </template>
          <template v-else-if="column.key === 'createdAt'">
            {{ formatDateTime(record.createdAt) }}
          </template>
          <template v-else-if="column.key === 'billList'">
            <a-button type="link" size="small" class="p-0" @click="showRowAccountPeriod(record)"><template #icon><HistoryOutlined /></template>{{ record.billList.length }}笔</a-button>
          </template>
          <template v-else-if="column.key === 'amount'">
            {{ formatCurrency(record.settleCurrency) }}
            {{ fen2yuan(record.settleAmount) }}
          </template>
          <template v-else-if="column.key === 'auditTime'">
            {{ formatDateTime(record.auditTime) }}
          </template>
          <template v-else-if="column.key === 'status'">
            {{ statusMap[record.status] }}
            <a-tooltip v-if="record.status == 1" placement="top-start">
              <template #title>{{ record.auditReason }}</template>
              <WarningFilled style="margin-left: 4px; color: #f56c6c; cursor: pointer;" />
            </a-tooltip>
          </template>
          <template v-else-if="column.key === 'payTime'">
            {{ formatDateTime(record.payTime) }}
          </template>
          <template v-else-if="column.key === 'invoice'">
            <div v-if="record.invoiceFiles.length" class="flex items-center gap-8">
              <a-button v-if="record.invoiceImages.length" type="link" size="small" class="p-0" @click="showInvoice(record)"><template #icon><EyeOutlined /></template>查看</a-button>
              <a-button v-hasPermi="'finance:withdrawal:audit:download'" v-if="record.invoiceAttachments.length" type="link" size="small" class="p-0" :loading="downloading" @click="downloadInvoice(record)"><template #icon><DownloadOutlined /></template>下载</a-button>
            </div>
            <span v-else>--</span>
          </template>
          <template v-else-if="column.key === 'collection'">
            <a-button type="link" size="small" class="p-0" @click="showCollection(record)"><template #icon><EyeOutlined /></template>查看</a-button>
          </template>
          <template v-else-if="column.key === 'voucher'">
            <a-button v-if="record.status == 3" type="link" size="small" class="p-0" @click="showVoucher(record)"><template #icon><EyeOutlined /></template>查看</a-button>
            <span v-else>--</span>
          </template>
          <template v-else-if="column.key === 'action'">
            <a-button v-hasPermi="'finance:withdrawal:audit:audit'" v-if="record.status == 0" type="link" size="small" class="p-0" @click="auditHandle(record)"><template #icon><CheckCircleOutlined /></template>审核</a-button>
            <a-button v-else-if="record.status == 2" type="link" size="small" class="p-0" danger @click="showMark(record)"><template #icon><PayCircleOutlined /></template>打款</a-button>
            <span v-else>--</span>
          </template>
        </template>
      </a-table>

      <a-modal v-model:open="showAccountPeriod" title="对应账期" :width="600">
        <a-table :data-source="currentAccountPeriod" :columns="accountPeriodColumns" bordered size="small" :pagination="false" row-key="serialNumber">
          <template #bodyCell="{ column, record }">
            <template v-if="column.key === 'amount'">
              {{ formatCurrency(record.currency) }}
              {{ fen2yuan(record.amount) }}
            </template>
          </template>
        </a-table>
      </a-modal>

      <a-modal v-model:open="showImagesView" title="汇款凭证" :width="600">
        <a-row :gutter="[16, 16]">
          <a-col v-for="(item, index) in remittanceVoucher" :key="index" :span="8">
            <a-image :src="item" style="width: 100%;" :preview="{ images: remittanceVoucher, current: index }" />
          </a-col>
        </a-row>
      </a-modal>

      <a-image v-if="showInvoiceView" :width="0" :src="invoiceFiles[0] || ''"
        :preview="{ visible: showInvoiceView, images: invoiceFiles, onVisibleChange: (v) => (showInvoiceView = v) }"
        style="display: none;" />

      <audit v-model="showAuditView" :row="tableRow" @success="getList" />
      <MakePayment v-model="showMakePayment" :table-row="tableRow" @success="getList" />
    </a-card>
  </HmContainer>
</template>

<script setup>
import { ref, computed, h } from "vue";
import SearchVue from "./search.vue";
import { withdrawApplyList } from "@/api/fund/index.js";
import { downloadFile } from "@/api/common";
import { formatDateTime, fen2yuan, getUrlFileName } from "@/utils/index.js";
import { App } from "antdv-next";
import { WarningFilled, HistoryOutlined, EyeOutlined, CheckCircleOutlined, PayCircleOutlined, DownloadOutlined } from '@antdv-next/icons'
import { saveAs } from "file-saver";
import MakePayment from "./makePayment.vue";
import audit from "./audit.vue";
import HmContainer from "@/layouts/hmContainer.vue";

const { modal } = App.useApp()

const total = ref(0);
const page = ref(1);
const tableRow = ref({});
const pageSize = ref(10);

// 搜索表单
const searchForm = ref({
  companyId: null,
  date_type: "submit_time",
  date: [],
  status: null,
});

// 保存格式化后的查询参数
const searchParams = ref({});

const currentAccountPeriod = ref([]);
const tableData = ref([]);
const orderBy = ref("created_at");
const orderType = ref("desc");
const showAccountPeriod = ref(false);
const showImagesView = ref(false);
const showMakePayment = ref(false);
const showInvoiceView = ref(false);
const remittanceVoucher = ref([]);
const invoiceFiles = ref([]);
// 0待审核、1审核未通过、2待打款、3已打款
// 状态映射
const statusMap = {
  0: "待审核",
  1: "审核未通过",
  2: "待打款",
  3: "已打款",
};

// 图片后缀，其余格式（pdf、zip 等）走下载
const IMAGE_EXTS = ["png", "jpg", "jpeg", "gif", "bmp", "webp", "svg", "avif"];

function isImageFile(url) {
  if (typeof url !== "string" || !url) return false;
  const path = url.split("?")[0].split("#")[0];
  const ext = path.slice(path.lastIndexOf(".") + 1).toLowerCase();
  return IMAGE_EXTS.includes(ext);
}

function parseFileList(fileStr) {
  if (!fileStr) return [];
  try {
    const files = JSON.parse(fileStr);
    return Array.isArray(files) ? files : [];
  } catch (e) {
    console.error("解析发票附件失败:", e);
    return [];
  }
}
function formatCurrency(currency) {
  if (!currency) return "";
  if (currency === "CNY") return "￥";
  if (currency === "USD") return "$";
  return currency;
}
//获取提现申请列表
async function getList() {
  let params = {
    page: page.value,
    pageSize: pageSize.value,
    orderBy: orderBy.value,
    orderType: orderType.value,
    status: -1,
    ...searchParams.value,
  };
  const res = await withdrawApplyList(params);
  tableData.value = res.data.list.map((item) => {
    const invoiceFiles = parseFileList(item.fapiaoFile);
    return {
      ...item,
      invoiceFiles,
      invoiceImages: invoiceFiles.filter(isImageFile),
      invoiceAttachments: invoiceFiles.filter((file) => !isImageFile(file)),
    };
  });
  total.value = res.data.page.totalCount;
}

getList();

const tablePagination = computed(() => ({
  current: page.value,
  pageSize: pageSize.value,
  total: total.value,
  showSizeChanger: true,
  pageSizeOptions: ['10', '20', '50', '100'],
  showTotal: (t) => `共 ${t} 条`,
}))

const columns = [
  { title: '提现订单号', dataIndex: 'serialNumber', key: 'serialNumber', width: 160 },
  { title: '申请企业', key: 'company', width: 180 },
  { title: '申请时间', key: 'createdAt', width: 160, sorter: true },
  { title: '对应账单', key: 'billList', width: 90 },
  { title: '提现金额', key: 'amount', width: 120 },
  { title: '审核时间', key: 'auditTime', width: 160 },
  { title: '状态', key: 'status', width: 120 },
  { title: '打款时间', key: 'payTime', width: 160, sorter: true },
  { title: '发票', key: 'invoice', width: 130, fixed: 'right' },
  { title: '提现账户', key: 'collection', width: 80, fixed: 'right' },
  { title: '结算凭证', key: 'voucher', width: 80, fixed: 'right' },
  { title: '操作', key: 'action', width: 100, fixed: 'right' },
]

const accountPeriodColumns = [
  { title: '账期', dataIndex: 'date', key: 'date', width: 120 },
  { title: '账单编号', dataIndex: 'serialNumber', key: 'serialNumber', width: 200 },
  { title: '账单金额', key: 'amount', width: 120 },
]

const showMark = (row) => {
  showMakePayment.value = true;
  tableRow.value = row;
};

const showRowAccountPeriod = (row) => {
  currentAccountPeriod.value = row.billList;
  showAccountPeriod.value = true;
};
const showVoucher = (row) => {
  try {
    remittanceVoucher.value = row.remittanceVoucher
      ? JSON.parse(row.remittanceVoucher)
      : [];
  } catch (e) {
    console.error("解析汇款凭证失败:", e);
    console.error("原始数据:", row.remittanceVoucher);
    console.error("row:", row);
    remittanceVoucher.value = [];
  }
  showImagesView.value = true;
  tableRow.value = row;
};
const handleSearch = (form) => {
  page.value = 1;
  searchParams.value = form;
  getList();
};

const showCollection = (row) => {
  const withdrawAccount = row.withdrawAccount;
  modal.info({
    title: "提现账户",
    content: h('div', null, [
      h('p', null, `户名：${withdrawAccount.accountTitle || "--"}`),
      h('p', null, `开户行：${withdrawAccount.bankTitle || "--"}`),
      h('p', null, `开户行行号：${withdrawAccount.bankCode || "--"}`),
      h('p', null, `银行账号：${withdrawAccount.bankAccount || "--"}`),
    ]),
  });
};

const showAuditView = ref(false);
const auditHandle = (row) => {
  tableRow.value = row;
  showAuditView.value = true;
};

// 图片附件预览
const showInvoice = (record) => {
  invoiceFiles.value = record.invoiceImages;
  showInvoiceView.value = true;
};

// 非图片附件下载
const downloading = ref(false);
const downloadInvoice = async (record) => {
  downloading.value = true;
  try {
    for (const file of record.invoiceAttachments) {
      const res = await downloadFile(file);
      const fileName = getUrlFileName(file.split("?")[0]);
      saveAs(res, fileName === "-" ? "发票附件" : fileName);
    }
  } finally {
    downloading.value = false;
  }
};

function handleTableChange(pager, _filters, sorter) {
  const pageChanged = pager.current !== page.value || pager.pageSize !== pageSize.value
  if (pageChanged) {
    page.value = pager.current
    pageSize.value = pager.pageSize
  }
  if (!sorter || !sorter.order) {
    if (pageChanged) getList()
    return
  }
  const field = sorter.field || sorter.columnKey
  if (field == "createdAt") {
    orderBy.value = "created_at";
  }
  if (field == "paymentTime" || field == "payTime") {
    orderBy.value = "pay_time";
  }
  orderType.value = sorter.order === "ascend" ? "asc" : "desc";
  getList();
}
const handleReset = () => {
  searchParams.value = {};
  orderBy.value = "created_at";
  orderType.value = "desc";
  page.value = 1;
  pageSize.value = 10;
  getList();
};
</script>

<style scoped lang="scss"></style>
