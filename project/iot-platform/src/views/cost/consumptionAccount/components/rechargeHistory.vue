<template>
  <a-drawer v-model:open="visible" title="充值记录" :size="960" destroy-on-hidden>
    <template #title>
      <div class="flex items-center justify-between w-full">
        <span class="font-bold text-16">充值记录</span>
        <a-button type="primary" @click="handleRecharge">
          <template #icon><PlusOutlined /></template>发起充值
        </a-button>
      </div>
    </template>

    <a-form :model="form" layout="inline" class="mb-16">
      <a-form-item>
        <a-input v-model:value="form.serialNumber" placeholder="输入流水号" allow-clear style="width: 200px" />
      </a-form-item>
      <a-form-item>
        <a-range-picker
          v-model:value="form.rechargeTime"
          :placeholder="['开始时间', '结束时间']"
          format="YYYY-MM-DD"
          style="width: 280px"
        />
      </a-form-item>
      <a-form-item>
        <a-select v-model:value="form.auditStatus" placeholder="选择状态" allow-clear style="width: 160px"
          :options="[
            { label: '全部', value: -1 },
            { label: '待审核', value: 0 },
            { label: '审核通过', value: 1 },
            { label: '审核未通过', value: 2 },
          ]" />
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

    <a-table :data-source="tableData" :loading="loading" bordered :columns="columns"
      row-key="id" :scroll="{ x: 940 }" :pagination="tablePagination" @change="handleTableChange">
      <template #bodyCell="{ column, record }">
        <template v-if="column.key === 'amount'">
          ￥ {{ fen2yuan(record.amount) }}
        </template>
        <template v-else-if="column.key === 'createdAt'">
          {{ formatDateTime(record.createdAt) }}
        </template>
        <template v-else-if="column.key === 'type'">
          <div>
            <div class="font-bold">{{ record.type === 2 ? '线下汇款' : '在线充值' }}</div>
            <div v-if="record.type === 2 && record.remittanceVoucher">
              <a-button type="link" size="small" class="p-0" @click="viewVoucher(record)">
                <template #icon><EyeOutlined /></template>查看凭证
              </a-button>
            </div>
            <div v-if="record.type !== 2 && record.payChannel" class="text-12 color-gray">
              {{ record.payChannel }}
              <span v-if="record.payStatus === 1" class="color-success">● 支付成功</span>
              <span v-else-if="record.payStatus === 2" class="color-danger">● 支付失败</span>
            </div>
          </div>
        </template>
        <template v-else-if="column.key === 'auditStatus'">
          <a-tag v-if="record.auditStatus == 1" color="success">已通过</a-tag>
          <a-tag v-else-if="record.auditStatus == 0" color="warning">审核中</a-tag>
          <a-tag v-else-if="record.auditStatus == 2" color="error">
            已驳回
            <a-tooltip v-if="record.auditReason">
              <template #title>{{ record.auditReason }}</template>
              <ExclamationCircleFilled style="margin-left: 4px" />
            </a-tooltip>
          </a-tag>
        </template>
        <template v-else-if="column.key === 'auditTime'">
          {{ record.auditTime ? formatDateTime(record.auditTime) : '-' }}
        </template>
      </template>
    </a-table>

    <!-- 汇款凭证查看 -->
    <a-modal title="汇款凭证" v-model:open="voucherVisible" :width="'60%'" :mask="{ closable: false }" destroy-on-hidden>
      <div class="text-center p-20">
        <a-image :src="currentVoucher" style="width: 100%; max-height: 500px; object-fit: contain" />
      </div>
      <template #footer>
        <a-button @click="voucherVisible = false">
          <template #icon><CloseOutlined /></template>关闭
        </a-button>
      </template>
    </a-modal>

    <!-- 发起充值 -->
    <pay-dialog v-model="payVisible" @success="getList" />
  </a-drawer>
</template>

<script setup>
import { ref, watch, computed } from "vue";
import { PlusOutlined, SearchOutlined, ReloadOutlined, EyeOutlined, CloseOutlined, ExclamationCircleFilled } from "@antdv-next/icons";
import payDialog from "./payDialog.vue";
import { getRechargeApplyList } from "@/api/fund/index.js";
import { formatDateTime, fen2yuan } from "@/utils/index.js";

const visible = defineModel({ type: Boolean, default: false });

const form = ref({
  serialNumber: "",
  rechargeTime: [],
  auditStatus: -1,
});

const tableData = ref([]);
const page = ref(1);
const pageSize = ref(10);
const total = ref(0);
const loading = ref(false);

const voucherVisible = ref(false);
const currentVoucher = ref("");
const payVisible = ref(false);

watch(visible, (val) => {
  if (val) {
    handleReset();
  }
});

function handleSearch() {
  page.value = 1;
  getList();
}

function handleReset() {
  form.value = { serialNumber: "", rechargeTime: [], auditStatus: -1 };
  page.value = 1;
  getList();
}

function getList() {
  loading.value = true
  // a-range-picker 绑 dayjs；.unix() 得秒时间戳（与原 value-format="X" 等价）
  getRechargeApplyList({
    page: page.value,
    pageSize: pageSize.value,
    serialNumber: form.value.serialNumber,
    createdStartTime: form.value.rechargeTime?.[0]?.unix(),
    createdEndTime: form.value.rechargeTime?.[1]?.unix(),
    auditStatus: form.value.auditStatus,
  }).then((res) => {
    tableData.value = res.data.list || [];
    total.value = res.data.page?.totalCount || 0;
  }).finally(() => { loading.value = false });
}

function viewVoucher(row) {
  try {
    const parsed = JSON.parse(row.remittanceVoucher);
    currentVoucher.value = Array.isArray(parsed) ? parsed[0] : parsed;
  } catch {
    currentVoucher.value = row.remittanceVoucher || "";
  }
  voucherVisible.value = true;
}

function handleRecharge() {
  payVisible.value = true;
}

function handleClose() {
  visible.value = false;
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
  { title: '流水号', dataIndex: 'serialNumber', key: 'serialNumber', width: 170 },
  { title: '充值金额', key: 'amount', width: 130 },
  { title: '充值时间', key: 'createdAt', width: 170 },
  { title: '充值方式', key: 'type', width: 180 },
  { title: '审核状态', key: 'auditStatus', width: 120 },
  { title: '审核时间', key: 'auditTime', width: 170 },
]
</script>

<style scoped>
.w-280 {
  width: 280px;
}
.w-160 {
  width: 160px;
}
.color-gray {
  color: #909399;
}
.color-success {
  color: #67c23a;
}
.color-danger {
  color: #f56c6c;
}
</style>
