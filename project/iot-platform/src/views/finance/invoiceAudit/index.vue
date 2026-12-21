<script setup>
import { ref, computed } from "vue";
import { SearchOutlined, ReloadOutlined, DownloadOutlined, EyeOutlined, CheckCircleOutlined, FileTextOutlined } from "@antdv-next/icons";
import SearchVue from "./search.vue";
import { useRouter } from "vue-router";
import { getFapiaoRecordList, fapiaoRecordAudit } from "@/api/finance/index.js";
import { App } from "antdv-next";
import { formatDateTime, fen2yuan } from "@/utils";
import { downloadFile } from "@/api/common";
import audit from "./audit.vue";
import makePayment from "./makePayment.vue";
import dayjs from "dayjs";
import { saveAs } from "file-saver"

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
// 发票抬头详情弹窗
const headerDialogVisible = ref(false);
const currentHeaderRow = ref({});

function viewHeader(row) {
  currentHeaderRow.value = row;
  headerDialogVisible.value = true;
}
// 排序相关
const sortBy = ref("");
const sortOrder = ref("");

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

const router = useRouter();
// 处理详情
const handleDetail = (row) => {
  router.push(`/finance/invoiceAudit/info?id=${row.id}`);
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
const handleDownload = async (row) => {
  const fileList = JSON.parse(row.file);
  const res = await downloadFile(fileList[0]);
  const time = dayjs().format("YYYYMMDD");
  saveAs(res, `${row.fapiaoHeader?.title || 'invoice'}_发票_${time}`);
};

// 获取状态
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
  };
  const res = await getFapiaoRecordList(params);
  if (res.code == 0) {
    tableData.value = res.data.list;
    total.value = res.data.page.totalCount;
  }
};
getList();
const formatFapiaoType = (type) => {
  const labelData = {
    1: "增值税普通发票（纸质）",
    2: "增值税普通发票（电子）",
    3: "增值税专用发票（纸质）",
    4: "增值税专用发票（电子）",
  };
  return labelData[type] || "--";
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

function handleTableChange(pager) {
  page.value = pager.current
  pageSize.value = pager.pageSize
  getList()
}

const columns = [
  { title: "序号", key: "index", width: 60, align: "center" },
  { title: "申请企业", key: "company", width: 200 },
  { title: "申请编号", dataIndex: "serialNumber", key: "serialNumber", width: 200 },
  { title: "开票金额(CNY)", key: "amount", width: 150, align: "right" },
  { title: "发票抬头", key: "header", width: 200 },
  { title: "发票类型", key: "fapiaoType", width: 150, align: "center" },
  { title: "申请时间", key: "createdAt", width: 180, align: "center", sorter: true },
  { title: "审核账号", key: "auditUser", width: 120, align: "center" },
  { title: "状态", key: "status", width: 100, align: "center" },
  { title: "开票时间", key: "invoiceTime", width: 180, align: "center", sorter: true },
  { title: "开票附件", key: "file", width: 120, align: "center" },
  { title: "操作", key: "action", width: 150, align: "center", fixed: "right" },
]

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
</script>

<template>
  <hmContainer>
    <a-card variant="borderless">

      <SearchVue v-model="searchForm" @search="handleSearch" @reset="handleReset" />
      <a-table :data-source="tableData" border :columns="columns" row-key="serialNumber"
        :pagination="tablePagination" :scroll="{ x: 1500 }" class="invoice-table" @change="handleTableChange">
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
            {{ formatFapiaoType(record.fapiaoType) }}
          </template>

          <template v-else-if="column.key === 'createdAt'">
            {{ formatDateTime(record.createdAt) }}
          </template>

          <template v-else-if="column.key === 'auditUser'">
            {{ record.auditUser || "--" }}
          </template>

          <template v-else-if="column.key === 'status'">
            {{ getStatusType(record.status) }}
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

    </a-card>
  </hmContainer>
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
