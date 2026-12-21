<script setup>
import { ref, computed } from "vue";
import { EyeOutlined, DownloadOutlined } from "@antdv-next/icons";
import SearchVue from "./search.vue";
import { getFapiaoReceiptList } from "@/api/fund/index.js";
import { formatDateTime, fen2yuan } from "@/utils";

// 表格数据
const tableData = ref([]);

// 分页相关
const page = ref(1);
const pageSize = ref(10);
const total = ref(10);

// 排序相关 — 默认按开票时间倒序
const sortBy = ref("created_at");
const sortOrder = ref("desc");

// 保存搜索参数，分页时复用
const searchParams = ref({});

// 处理排序
const handleTableChange = (pagination, filters, sorter) => {
  if (pagination) {
    page.value = pagination.current || page.value;
    pageSize.value = pagination.pageSize || pageSize.value;
  }
  if (sorter && sorter.field) {
    const propMap = {
      createdAt: 'created_at',
    }
    // dataIndex/key 同值，取 sorter.field 为主、columnKey 兜底，避免列头字段缺失时排序参数不下发
    const field = sorter.field || sorter.columnKey
    sortBy.value = propMap[field] || ''
    sortOrder.value = sorter.order === 'ascend' ? 'asc' : sorter.order === 'descend' ? 'desc' : ''
  }
  getList();
};

// 开票附件下载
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
  // 0待生效、1已生效、2已作废
  switch (status) {
    case 0:
      return "待生效";
    case 2:
      return "已生效";
    case 1:
      return "已作废";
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
const formatFapiaoType = (row) => {
  const proofMap = { 1: '专票', 2: '普票' }
  const expressMap = { 1: '电子', 2: '纸质' }
  const proof = proofMap[row.proofType] || ''
  const express = expressMap[row.expressType] || ''
  return proof && express ? `增值税${express}${proof}` : proof || express || '--'
};
// 处理重置
const handleReset = () => {
  searchParams.value = {};
  page.value = 1;
  getList();
};

// 发票抬头详情弹窗
const headerDialogVisible = ref(false);
const currentHeaderRow = ref({});

const viewHeader = (row) => {
  currentHeaderRow.value = row;
  headerDialogVisible.value = true;
};

// 获取列表
const getList = async () => {
  const res = await getFapiaoReceiptList({
    page: page.value,
    pageSize: pageSize.value,
    status: -1,
    orderBy: sortBy.value || undefined,
    orderType: sortOrder.value || undefined,
    ...searchParams.value,
  });
  if (res.code == 0) {
    tableData.value = res.data.list;
    total.value = res.data.page.totalCount;
  }
};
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
  { title: "序号", key: "index", width: 60, align: "center" },
  { title: "开票企业", key: "company", width: 200 },
  { title: "开票时间", key: "createdAt", dataIndex: "createdAt", width: 180, align: "center", sorter: true, defaultSortOrder: 'descend', sortDirections: ['descend', 'ascend'] },
  { title: "开票金额(CNY)", key: "amount", width: 150, align: "right" },
  { title: "业务类型", key: "businessType", width: 160 },
  { title: "发票抬头", key: "header", width: 200 },
  { title: "发票类型", key: "fapiaoType", width: 150, align: "center" },
  { title: "状态", key: "status", width: 100, align: "center" },
  { title: "开票附件", key: "file", width: 120, align: "center" },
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
  <a-alert type="info" show-icon :closable="false" class="mb-16"
    title="鹤梦云平台给企业进行收益结算（提现）时，收款企业给平台的开票记录。" />
  <SearchVue @search="handleSearch" @reset="handleReset" />
  <a-table :data-source="tableData" bordered :columns="columns" row-key="serialNumber"
    :pagination="tablePagination" :scroll="{ x: 1300 }" class="invoice-table" @change="handleTableChange">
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

      <template v-else-if="column.key === 'createdAt'">
        {{ formatDateTime(record.createdAt) || "-" }}
      </template>

      <template v-else-if="column.key === 'amount'">
        <span class="amount">¥{{ fen2yuan(record.amount) }}</span>
      </template>

      <template v-else-if="column.key === 'businessType'">
        提现 {{ record.serialNumber }}
      </template>

      <template v-else-if="column.key === 'header'">
        <div>{{ record.fapiaoHeader?.title || '-' }}</div>
        <a-button type="link" size="small" class="p-0" @click="viewHeader(record)"><template #icon><EyeOutlined /></template>查看</a-button>
      </template>

      <template v-else-if="column.key === 'fapiaoType'">
        {{ formatFapiaoType(record) }}
      </template>

      <template v-else-if="column.key === 'status'">
        <div class="flex items-center">
          {{ getStatusType(record.status) }}
        </div>
      </template>

      <template v-else-if="column.key === 'file'">
        <a-button v-if="record.file" type="link" size="small" class="p-0" @click="handleDownload(record)">
          <template #icon><DownloadOutlined /></template>下载
        </a-button>
        <span v-else class="no-file">-</span>
      </template>
    </template>
  </a-table>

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

.amount {
  font-weight: 600;
  color: #409eff;
}

.no-file {
  color: #c0c4cc;
  font-style: italic;
}
</style>
