<template>
  <hmContainer hide-title>
    <!-- 基本信息 -->
    <a-card variant="borderless" class="mb-16">
      <editHeader title="开票信息" />
      <h3 class="font-bold mt-24 mb-8">基本信息</h3>
      <a-descriptions :column="3" :items="baseItems">
        <template #contentRender="{ item }">
          <template v-if="item.key === 'file'">
            <a-button
              v-if="detailData.file"
              type="link"
              class="p-0"
              @click="handleDownload(detailData.file)"
              ><template #icon><DownloadOutlined /></template>下载附件</a-button
            >
            <span v-else>--</span>
          </template>
        </template>
      </a-descriptions>
    </a-card>

    <!-- 发票抬头 -->
    <a-card variant="borderless" class="mb-16">
      <h3 class="font-bold mb-16">发票抬头</h3>
      <a-descriptions :column="3" :items="headerItems" />
    </a-card>

    <!-- 收票信息 -->
    <a-card variant="borderless">
      <h3 class="font-bold mb-16">收票信息</h3>
      <a-descriptions :column="3" :items="deliveryItems" />
    </a-card>
    <a-card variant="borderless" class="mt-16">
      <h3 class="font-bold mb-16">充值记录</h3>
      <a-table
        :columns="columns"
        :data-source="tableData"
        :pagination="pagination"
        :scroll="{ x: 700 }"
        @change="getList"
      >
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
import { ref, computed } from "vue";
import { useRouter, useRoute } from "vue-router";
import { getFapiaoRecordDetail, getRelatedOrders } from "@/api/fund/index.js";
import { formatDateTime, fen2yuan } from "@/utils/index.js";
import { DownloadOutlined } from '@antdv-next/icons'
const router = useRouter();
const route = useRoute();
const page = ref(1);
const pageSize = ref(10);
const total = ref(0);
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

// 基本信息
const baseItems = computed(() => [
  { key: "companyName", label: "申请企业", content: detailData.value.companyName || "--" },
  { key: "companyId", label: "企业ID", content: detailData.value.companyId || "--" },
  { key: "companyAccount", label: "申请账号", content: detailData.value.companyAccount || "--" },
  { key: "serialNumber", label: "申请编号", content: detailData.value.serialNumber || "--" },
  { key: "amount", label: "开票金额(CNY)", content: fen2yuan(detailData.value.amount) },
  { key: "fapiaoType", label: "发票类型", content: getFapiaoTypeText(detailData.value) },
  { key: "status", label: "状态", content: getStatusText(detailData.value.status) },
  {
    key: "createdAt",
    label: "申请时间",
    content: detailData.value.createdAt
      ? formatDateTime(detailData.value.createdAt)
      : "--",
  },
  {
    key: "invoiceTime",
    label: "开票时间",
    content: detailData.value.invoiceTime
      ? formatDateTime(detailData.value.invoiceTime)
      : "--",
  },
  {
    key: "file",
    label: "开票附件",
  },
]);

// 发票抬头
const headerItems = computed(() => [
  { key: "title", label: "发票抬头", content: detailData.value.fapiaoHeader?.title || "--" },
  { key: "code", label: "纳税人识别号", content: detailData.value.fapiaoHeader?.code || "--" },
  { key: "bankAccount", label: "开户行账号", content: detailData.value.fapiaoHeader?.bankAccount || "--" },
  { key: "bankTitle", label: "开户银行名称", content: detailData.value.fapiaoHeader?.bankTitle || "--" },
  { key: "address", label: "注册地址", content: detailData.value.fapiaoHeader?.address || "--" },
  { key: "phone", label: "注册固定电话", content: detailData.value.fapiaoHeader?.phone || "--" },
]);

// 收票信息
const deliveryItems = computed(() => [
  { key: "username", label: "收件人", content: detailData.value.deliveryAddress?.username || "--" },
  { key: "phone", label: "联系方式", content: detailData.value.deliveryAddress?.phone || "--" },
  { key: "address", label: "收件地址", content: detailData.value.deliveryAddress?.address || "--" },
  { key: "email", label: "电子邮箱", content: detailData.value.deliveryAddress?.email || "--" },
]);

// 格式化发票类型
function getFapiaoTypeText(row) {
  const proofMap = { 1: '专票', 2: '普票' }
  const expressMap = { 1: '电子', 2: '纸质' }
  const proof = proofMap[row.proofType] || ''
  const express = expressMap[row.expressType] || ''
  return proof && express ? `增值税${express}${proof}` : proof || express || '--'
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
const columns = [
  { title: "序号", key: "index", width: 55 },
  { title: "充值编号", dataIndex: "serialNumber", key: "serialNumber" },
  { title: "币种", dataIndex: "currency", key: "currency" },
  { title: "金额", key: "amount" },
  { title: "充值时间", key: "createdAt" },
];
const pagination = computed(() => ({
  current: page.value,
  pageSize: pageSize.value,
  total: total.value,
  showSizeChanger: true,
  showTotal: (t) => `共 ${t} 条`,
}));
function getList({ current, pageSize: size } = {}) {
  if (current) page.value = current;
  if (size) pageSize.value = size;
  getRechargeList();
}
async function getDetail() {
  const res = await getFapiaoRecordDetail(detailId.value);
  console.log(res);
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
  console.log(res);
  if (res.code == 0) {
    tableData.value = res.data.list;
    total.value = res.data.page.totalCount;
  }
}
getRechargeList();
const handleDownload = (fileStr) => {
  try {
    const urls = typeof fileStr === 'string' ? JSON.parse(fileStr) : fileStr
    const list = Array.isArray(urls) ? urls : [urls]
    list.filter(Boolean).forEach(url => window.open(url))
  } catch {
    if (fileStr) window.open(fileStr)
  }
};
</script>
<style scoped lang="scss"></style>
