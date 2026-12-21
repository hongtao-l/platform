<template>
  <div>
    <a-form :model="form" layout="inline" class="mb-16">
      <a-form-item>
        <a-date-picker placeholder="请选择账单日期"
          v-model:value="form.date"
          value-format="YYYY-MM-DD"
          format="YYYY-MM-DD"
          style="width: 200px"
        />
      </a-form-item>
      <a-form-item>
        <a-button type="primary" @click="getList">
          <template #icon><SearchOutlined /></template>查询
        </a-button>
        <a-button @click="reset" class="ml-8">
          <template #icon><ReloadOutlined /></template>重置
        </a-button>
        <a-button @click="exportData" class="ml-8">
          <template #icon><DownloadOutlined /></template>导出
        </a-button>
      </a-form-item>
    </a-form>

    <a-alert type="info" :closable="false" class="mb-16" show-icon
      title="按日计费，每日零点后出前一日账单并扣费，具体出账时间以系统为准。" />
    <a-table
      :data-source="tableData"
      :loading="loading"
      bordered
      :columns="columns"
      row-key="id"
      :scroll="{ x: 950 }"
      :pagination="tablePagination"
      @change="handleTableChange"
    >
      <template #bodyCell="{ column, record, index }">
        <template v-if="column.key === 'index'">{{ index + 1 }}</template>
        <template v-else-if="column.key === 'amount'">{{ fen2yuan(record.amount) }}</template>
        <template v-else-if="column.key === 'action'">
          <a-button type="link" size="small" class="p-0" @click="handleDetail(record)">
            <template #icon><EyeOutlined /></template>查看详情
          </a-button>
        </template>
      </template>
    </a-table>

    <a-drawer v-model:open="dialogVisible" title="账单详情" :size="520" destroy-on-hidden>
      <a-descriptions :items="detailItems" :column="1" bordered size="small" />
      <a-table :data-source="tableDataDetali" bordered :columns="detailColumns"
        row-key="id" :pagination="false" :scroll="{ x: 420 }" class="mt-16">
        <template #bodyCell="{ column, record, index }">
          <template v-if="column.key === 'index'">{{ index + 1 }}</template>
          <template v-else-if="column.key === 'price'">{{ liToYuan(record.price) }}</template>
        </template>
      </a-table>
    </a-drawer>
  </div>
</template>

<script setup>
import { ref, computed } from "vue";
import { App } from "antdv-next";
import { SearchOutlined, ReloadOutlined, DownloadOutlined, EyeOutlined } from "@antdv-next/icons";
import { useRoute } from "vue-router";
import { getSmsBillList, getSmsBillDetail } from "@/api/finance/index.js";
import { fen2yuan } from "@/utils";
import dayjs from "dayjs";
import { saveAs } from "@/utils/download";
import { exportSmsBill } from "@/api/fund/index";
const route = useRoute();
const { message } = App.useApp();
const page = ref(1);
const pageSize = ref(10);
const total = ref(0);
const tableData = ref([]);
const loading = ref(false);
const orderBy = ref("date");
const orderType = ref("desc");
const form = ref({
  date: "",
});
const tableDataDetali = ref([]);
const dialogVisible = ref(false);
const selectedRow = ref(null);

const detailItems = computed(() => [
  { key: 'date', label: '账单日期', content: selectedRow.value?.date || "-" },
  { key: 'usage', label: '总用量', content: `${selectedRow.value?.usage || 0}条` },
  { key: 'amount', label: '总费用', content: `¥${fen2yuan(selectedRow.value?.amount)}` },
])

const handleDetail = async (row) => {
  selectedRow.value = row;

  const res = await getSmsBillDetail(row.id);
  if (res.code == 0) {
    tableDataDetali.value = res.data.list;
    dialogVisible.value = true;
  }
};
const reset = () => {
  form.value = {
    date: "",
  };
  page.value = 1;
  orderBy.value = "date";
  orderType.value = "desc";
  getList();
};
const getList = async () => {
  loading.value = true
  try {
    const params = {
      page: page.value,
      pageSize: pageSize.value,
      date: form.value.date,
      companyId: route.query.companyId,
      orderBy: orderBy.value,
      orderType: orderType.value,
    };
    const res = await getSmsBillList(params);
    if (res.code == 0) {
      tableData.value = res.data.list;
      total.value = res.data.page.totalCount;
    }
  } finally { loading.value = false }
};
getList();

// a-table 排序 + 翻页统一走 @change（内置分页不用 pagination.onChange，避免双重请求）
function handleTableChange(pagination, _filters, sorter) {
  page.value = pagination?.current || page.value
  pageSize.value = pagination?.pageSize || pageSize.value
  if (sorter?.field) {
    orderBy.value = ['date', 'usage', 'amount'].includes(sorter.field) ? sorter.field : orderBy.value
    orderType.value = sorter.order === 'ascend' ? 'asc' : 'desc'
    page.value = 1
  }
  getList()
}

const exportData = async () => {
  const params = {
    date: form.value.date,
    companyId: route.query.companyId,
    orderBy: orderBy.value,
    orderType: orderType.value,
  };

  try {
    const res = await exportSmsBill(params);
    const fileName = `短信账单_${dayjs().format("YYYYMMDDHHmmss")}.xlsx`;
    saveAs(res, fileName);
  } catch (error) {
    message.error("导出失败")
  }
};
function liToYuan(fen) {
  if (!fen) {
    return "0.000";
  }
  return (fen / 1000).toFixed(3);
}

const tablePagination = computed(() => ({
  current: page.value,
  pageSize: pageSize.value,
  total: total.value,
  showSizeChanger: true,
  pageSizeOptions: ['10', '20', '50', '100'],
  showTotal: (t) => `共 ${t} 条`,
}))

const columns = [
  { title: '序号', key: 'index', width: 60, align: 'center' },
  { title: '业务编号', dataIndex: 'serialNumber', key: 'serialNumber', width: 170 },
  { title: '账单日期', dataIndex: 'date', key: 'date', width: 130, sorter: true },
  { title: '短信账号', dataIndex: 'serverAccount', key: 'serverAccount', width: 150 },
  { title: '用量(条)', dataIndex: 'usage', key: 'usage', width: 100, sorter: true },
  { title: '费用(元)', dataIndex: 'amount', key: 'amount', width: 110, sorter: true },
  { title: '操作', key: 'action', width: 110, fixed: 'right' },
]

const detailColumns = [
  { title: '序号', key: 'index', width: 60, align: 'center' },
  { title: '国家', dataIndex: 'countryCode', key: 'countryCode', width: 120 },
  { title: '用量(条)', dataIndex: 'sendCount', key: 'sendCount', width: 100 },
  { title: '单价(元)', dataIndex: 'price', key: 'price', width: 100 },
]
</script>

<style scoped></style>
