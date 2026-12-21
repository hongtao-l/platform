<template>
  <hmContainer hide-title>
    <!-- 基本信息 -->
    <a-card variant="borderless" class="mb-16">
      <editHeader title="开票信息" />
      <h3 class="font-bold mt-24 mb-8">基本信息</h3>
      <a-descriptions :column="3" bordered :items="basicItems" />
    </a-card>

    <!-- 发票抬头 -->
    <a-card variant="borderless" class="mb-16">
      <h3 class="font-bold mb-16">发票抬头</h3>
      <a-descriptions :column="3" bordered :items="headerItems" />
    </a-card>

    <!-- 收票信息 -->
    <a-card variant="borderless">
      <h3 class="font-bold mb-16">收票信息</h3>
      <a-descriptions :column="3" bordered :items="deliveryItems" />
    </a-card>
    <a-card variant="borderless" class="mt-16">
      <h3 class="font-bold mb-16">充值记录</h3>
      <a-table :data-source="tableData" bordered :columns="rechargeColumns" row-key="serialNumber"
        :pagination="tablePagination" :scroll="{ x: 800 }" @change="handleTableChange">
        <template #bodyCell="{ column, record, index }">
          <template v-if="column.key === 'index'">
            {{ (page - 1) * pageSize + index + 1 }}
          </template>
          <template v-else-if="column.key === 'amount'">
            {{ fen2yuan(record.amount) }}
          </template>
          <template v-else-if="column.key === 'createdAt'">
            {{ formatDateTime(record.createdAt) }}
          </template>
        </template>
      </a-table>
    </a-card>
  </hmContainer>
</template>
<script setup>
import editHeader from "@/components/editHeader/index.vue";
import { ref, computed, h } from "vue";
import { Button } from "antdv-next";
import { useRoute } from "vue-router";
import { getFapiaoRecordDetail, getRelatedOrders } from "@/api/fund/index.js";
import { formatDateTime, fen2yuan } from "@/utils/index.js";
import dayjs from "dayjs";
import { saveAs } from "file-saver";
import { downloadFile } from "@/api/common";
const route = useRoute();
const page = ref(1);
const pageSize = ref(10);
const total = ref(3);
const detailId = ref("");
const detailData = ref({
  amount: 0,
  companyAccount: "",
  companyId: "",
  companyName: "",
  createdAt: 0,
  deliveryAddress: {
    address: "",
    email: "",
    phone: "",
    username: "",
  },
  fapiaoHeader: {
    address: "",
    bankAccount: "",
    bankTitle: "",
    code: "",
    phone: "",
    title: "",
  },
  file: "",
  id: 0,
  invoiceTime: 0,
  serialNumber: "",
  status: 0,
});

// 发票类型选项
const fapiaoTypeOptions = ref([
  { label: "增值税纸质普票", value: 1 },
  { label: "增值税纸质专票", value: 2 },
  { label: "增值税电子普票", value: 3 },
  { label: "增值税电子专票", value: 4 },
]);

// 格式化发票类型
function getFapiaoTypeText(type) {
  const typeOption = fapiaoTypeOptions.value.find(
    (item) => item.value === type
  );
  return typeOption ? typeOption.label : "未知类型";
}

// 格式化状态
function getStatusText(status) {
  const statusMap = {
    0: "待审核",
    1: "审核未通过",
    2: "开票中",
    3: "已开票",
  };
  return statusMap[status] || "未知状态";
}
detailId.value = route.query.id;
const tableData = ref([]);
function getList() {
}
async function getDetail() {
  const res = await getFapiaoRecordDetail(detailId.value);
  detailData.value = res.data;
}
getDetail();
//获取充值记录
async function getRechargeList() {
  const res = await getRelatedOrders({
    id: detailId.value,
    page: page.value,
    pageSize: pageSize.value,
  });
  if (res.code == 0) {
    tableData.value = res.data.list;
    total.value = res.data.page.totalCount;
  }
}
getRechargeList();
const handleDownload = async (row) => {
  const fileList = JSON.parse(row.file);
  const res = await downloadFile(fileList[0]);
  const time = dayjs().format("YYYYMMDD");
  saveAs(res, `${row.fapiaoHeader.title}_发票_${time}`);
};

const basicItems = computed(() => {
  const d = detailData.value
  return [
    { key: 'companyName', label: '申请企业', content: d.companyName || "--" },
    { key: 'companyId', label: '企业ID', content: d.companyId || "--" },
    { key: 'companyAccount', label: '申请账号', content: d.companyAccount || "--" },
    { key: 'serialNumber', label: '申请编号', content: d.serialNumber || "--" },
    { key: 'amount', label: '开票金额(CNY)', content: fen2yuan(d.amount) },
    { key: 'fapiaoType', label: '发票类型', content: getFapiaoTypeText(d.fapiaoType) },
    { key: 'status', label: '状态', content: getStatusText(d.status) },
    { key: 'createdAt', label: '申请时间', content: d.createdAt ? formatDateTime(d.createdAt) : "--" },
    { key: 'invoiceTime', label: '开票时间', content: d.invoiceTime ? formatDateTime(d.invoiceTime) : "--" },
    {
      key: 'file', label: '开票附件',
      content: () => d.file
        ? h(Button, { type: 'link', size: 'small', class: 'p-0', onClick: () => handleDownload({ file: d.file, fapiaoHeader: d.fapiaoHeader }) }, () => '下载附件')
        : h('span', null, '--'),
    },
  ]
})

const headerItems = computed(() => {
  const hd = detailData.value.fapiaoHeader || {}
  return [
    { key: 'title', label: '发票抬头', content: hd.title || "--" },
    { key: 'code', label: '纳税人识别号', content: hd.code || "--" },
    { key: 'bankAccount', label: '开户行账号', content: hd.bankAccount || "--" },
    { key: 'bankTitle', label: '开户银行名称', content: hd.bankTitle || "--" },
    { key: 'address', label: '注册地址', content: hd.address || "--" },
    { key: 'phone', label: '注册固定电话', content: hd.phone || "--" },
  ]
})

const deliveryItems = computed(() => {
  const da = detailData.value.deliveryAddress || {}
  return [
    { key: 'username', label: '收件人', content: da.username || "--" },
    { key: 'phone', label: '联系方式', content: da.phone || "--" },
    { key: 'address', label: '收件地址', content: da.address || "--" },
    { key: 'email', label: '电子邮箱', content: da.email || "--" },
  ]
})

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
  getRechargeList()
}

const rechargeColumns = [
  { title: "序号", key: "index", width: 55 },
  { title: "充值编号", dataIndex: "serialNumber", key: "serialNumber" },
  { title: "币种", dataIndex: "currency", key: "currency" },
  { title: "金额", key: "amount" },
  { title: "充值时间", key: "createdAt" },
]
</script>
<style scoped lang="scss"></style>
