<template>
  <hmContainer hide-title>
    <a-card variant="borderless">
      <editHeader title="申请开票" />
      <a-alert type="warning" show-icon :closable="false" class="mt-24"
        title="单次开票最低金额为 5,000.00。请务必核对开票信息准确性，提交开票申请后不可再修改。" />
    </a-card>

    <a-card hoverable class="mt-16" variant="borderless">
      <div class="money-box">
        <div class="money-item money-item-primary">
          <div class="money-title">可开票金额</div>
          <div class="money-value money-value-primary">
            ¥{{ fen2yuan(fapiaoStatistics.canInvoiceAmount) }}
          </div>
        </div>
        <div class="money-item">
          <div class="money-title">累计充值</div>
          <div class="money-value">
            ¥{{ fen2yuan(fapiaoStatistics.totalRechargeAmount) }}
          </div>
        </div>
        <div class="money-item">
          <div class="money-title">历史已开票金额</div>
          <div class="money-value">
            ¥{{ fen2yuan(fapiaoStatistics.historyInvoiceAmount) }}
          </div>
          <a-button type="link" size="small" class="money-link" @click="toHistoryInvoice(3)">
            <template #icon><EyeOutlined /></template>查看明细
          </a-button>
        </div>
        <div class="money-item">
          <div class="money-title">开票申请中金额</div>
          <div class="money-value">
            ¥{{ fen2yuan(fapiaoStatistics.historyInvoicingAmount) }}
          </div>
          <a-button type="link" size="small" class="money-link" @click="toHistoryInvoice(2)">
            <template #icon><EyeOutlined /></template>查看明细
          </a-button>
        </div>
      </div>
    </a-card>
    <a-card class="mt-16" variant="borderless">
      <template #title>
        <div class="flex items-center">
          <h3 class="mr-16">已选开票金额</h3>
          <a-statistic :value="selectedInvoiceAmountText" :precision="2" :value-style="{ color: '#f58a23', fontSize: '20px' }">
            <template #prefix>
              <div class="text-20 color-#f58a23">¥</div>
            </template>
          </a-statistic>
          <a-button type="link" class="ml-16" @click="handleSelectAll"><template #icon><CheckOutlined /></template>全部开票</a-button>
        </div>
      </template>
      <a-table
        :data-source="tableData"
        :columns="columns"
        :loading="loading"
        style="width: 100%"
        bordered
        row-key="serialNumber"
        :row-selection="rowSelection"
        :pagination="tablePagination"
        @change="handleTableChange"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'amount'">
            {{ fen2yuan(record.amount) }}
          </template>
          <template v-else-if="column.key === 'recordTime'">
            {{ formatDateTime(record.createdAt) }}
          </template>
        </template>
      </a-table>
    </a-card>

    <a-card class="mt-16" variant="borderless">
      <template #title>
        <div class="flex items-center justify-between">
          <h3 class="mr-16">发票抬头信息</h3>
          <a-button v-hasPermi="'cost:invoice:apply:edit'" type="link" @click="showEditFapiaoDialog = true">
            <template #icon><EditOutlined /></template>修改
          </a-button>
        </div>
      </template>
      <a-table :data-source="tableData2" style="width: 100%" bordered :columns="headerColumns" row-key="id" :pagination="false">
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'select'">
            <a-radio v-model:checked="record.isSelected" />
          </template>
          <template v-else-if="column.key === 'title'">
            {{ record.title }}
          </template>
          <template v-else-if="column.key === 'code'">
            {{ record.code }}
          </template>
          <template v-else-if="column.key === 'bankTitle'">
            {{ record.bankTitle }}
          </template>
          <template v-else-if="column.key === 'bankAccount'">
            {{ record.bankAccount }}
          </template>
          <template v-else-if="column.key === 'address'">
            {{ record.address }}
          </template>
        </template>
      </a-table>
    </a-card>
    <div class="flex mt-24 mb-24 items-center gap-16">
      <div class="flex items-center">
        发票介质：
        <a-select style="width: 200px" v-model:value="form.expressType" placeholder="请选择发票介质"
          :options="expressTypeOptions" />
      </div>
      <div class="flex items-center">
        发票类型：
        <a-select style="width: 200px" v-model:value="form.proofType" placeholder="请选择发票类型"
          :options="proofTypeOptions" />
      </div>
    </div>

    <!-- 纸质发票 - 邮寄地址卡片 -->
    <a-card
      class="mt-16"
      variant="borderless"
      v-if="form.expressType === 2"
    >
      <template #title>
        <div class="flex items-center justify-between">
          <h3 class="mr-16">邮寄地址</h3>
          <div>
            <a-button v-hasPermi="'cost:invoice:apply:add'"
              type="link"
              class="mr-16"
              @click="showAddMailAddressDialog = true"
            >
              <template #icon><PlusOutlined /></template>新增
            </a-button>
            <a-button type="link" @click="toManage"><template #icon><SettingOutlined /></template>管理</a-button>
          </div>
        </div>
      </template>

      <a-radio-group v-model:value="form.deliveryAddressId" class="address-row">
        <a-radio v-for="item in tableData3" :key="item.id" :value="item.id" class="address-item">
          <div class="address-content">
            <div class="address-header">
              <a-tag v-if="item.isDefault" color="processing">默认</a-tag>
              <span class="recipient-name">{{ item.address }}</span>
            </div>
            <div class="address-details">
              <span class="contact-info">
                {{ item.username }} {{ item.phone }}</span
              >
            </div>
          </div>
        </a-radio>
      </a-radio-group>

      <div class="mt-16 text-center" v-if="tableData3.length > 6">
        <a-button type="link" @click="showAllAddresses"><template #icon><DownOutlined /></template>展开全部邮寄地址</a-button>
      </div>
    </a-card>

    <!-- 电子发票 - 电子邮箱 -->
    <a-card
      class="mt-16"
      variant="borderless"
      v-if="form.expressType === 1"
    >
      <template #title>
        <div class="flex items-center justify-between">
          <h3 class="mr-16">电子邮箱</h3>
          <div>
            <a-button v-hasPermi="'cost:invoice:apply:add'"
              type="link"
              class="mr-16"
              @click="showAddEmailDialog = true"
            >
              <template #icon><PlusOutlined /></template>新增
            </a-button>
            <a-button type="link" @click="toManage"><template #icon><SettingOutlined /></template>管理</a-button>
          </div>
        </div>
      </template>

      <a-radio-group v-model:value="form.emailAddress" class="email-row">
        <a-radio v-for="item in emailData" :key="item.id" :value="item.email" class="email-item">
          <div class="email-content">
            <div class="email-header">
              <a-tag v-if="item.isDefault" color="processing">默认</a-tag>
              <span class="email-address">{{ item.email }}</span>
            </div>
          </div>
        </a-radio>
      </a-radio-group>

      <div class="mt-16 text-center" v-if="emailData.length > 6">
        <a-button type="link" @click="showAllEmails"><template #icon><DownOutlined /></template>展开全部邮箱</a-button>
      </div>
    </a-card>

    <div class="mt-24">
      <a-button type="primary" @click="submitInvoice">
        <template #icon><CheckOutlined /></template>提交申请
      </a-button>
    </div>

    <!-- 添加邮寄地址弹窗 -->
    <a-modal
      v-model:open="showAddMailAddressDialog"
      title="添加邮寄地址"
      :width="500"
      :mask="{ closable: false }"
      destroy-on-hidden
    >
      <a-form
        :model="mailAddressForm"
        :rules="mailAddressRules"
        ref="mailAddressFormRef"
        layout="vertical"
      >
        <a-form-item label="收件人：" name="username" required>
          <a-input
            v-model:value="mailAddressForm.username"
            placeholder="请输入收件人姓名"
          />
        </a-form-item>
        <a-form-item label="联系方式：" name="phone" required>
          <a-input
            v-model:value="mailAddressForm.phone"
            placeholder="请输入联系方式"
          />
        </a-form-item>
        <a-form-item label="收件地址：" name="address" required>
          <a-input
            v-model:value="mailAddressForm.address"
            placeholder="请输入收件地址"
          />
        </a-form-item>
      </a-form>
      <template #footer>
        <span class="dialog-footer">
          <a-button @click="showAddMailAddressDialog = false">
            <template #icon><CloseOutlined /></template>取消
          </a-button>
          <a-button type="primary" @click="confirmAddMailAddress">
            <template #icon><CheckOutlined /></template>确定
          </a-button>
        </span>
      </template>
    </a-modal>

    <!-- 添加电子邮箱弹窗 -->
    <a-modal
      v-model:open="showAddEmailDialog"
      title="添加电子邮箱"
      :width="400"
      :mask="{ closable: false }"
      destroy-on-hidden
    >
      <a-form
        :model="emailForm"
        :rules="emailRules"
        ref="emailFormRef"
        layout="vertical"
      >
        <a-form-item label="电子邮箱：" name="email" required>
          <a-input v-model:value="emailForm.email" placeholder="请输入电子邮箱" />
        </a-form-item>
      </a-form>
      <template #footer>
        <span class="dialog-footer">
          <a-button @click="showAddEmailDialog = false">
            <template #icon><CloseOutlined /></template>取消
          </a-button>
          <a-button type="primary" @click="confirmAddEmail">
            <template #icon><CheckOutlined /></template>确定
          </a-button>
        </span>
      </template>
    </a-modal>

    <!-- 修改发票抬头弹窗 -->
    <EditFapiaoDialog v-model:show="showEditFapiaoDialog"
      :fapiao="tableData2[0] || {}" @success="getFapiaoHeaderList" />
  </hmContainer>
</template>
<script setup>
import { ref, computed } from "vue";
import { useRouter } from "vue-router";
import { App } from "antdv-next";
import editHeader from "@/components/editHeader/index.vue";
import EditFapiaoDialog from '../manage/edit.vue'
import { EyeOutlined, EditOutlined, PlusOutlined, CheckOutlined, CloseOutlined, SettingOutlined, DownOutlined } from "@antdv-next/icons";
import { fen2yuan } from "@/utils/index.js";
import dayjs from "dayjs";
import {
  applyInvoice,
  getDefaultFapiaoHeader,
  emailList,
  addEmail,
  deliveryAddressList,
  addDeliveryAddress,
  getUnFapiaoRechargeOrderList,
  getFapiaoRecordStatistics,
} from "@/api/fund/index.js";
const { message } = App.useApp()
const router = useRouter();
const page = ref(1);
const pageSize = ref(10);
const total = ref(0);
const loading = ref(false);
const form = ref({
  deliveryAddressId: 0,
  emailAddress: "",
  fapiaoHeaderId: 0,
  expressType: 1,
  proofType: 2,
  orderList: [],
});

const expressTypeOptions = [
  { value: 1, label: '电子' },
  { value: 2, label: '纸质' },
]

const proofTypeOptions = [
  { value: 1, label: '专票' },
  { value: 2, label: '普票' },
]
const selectedOrderList = ref([]);
const selectedRowKeys = ref([]);
const fapiaoStatistics = ref({
  canInvoiceAmount: 0,
  historyInvoiceAmount: 0,
  historyInvoicingAmount: 0,
  totalRechargeAmount: 0,
});
// 弹窗控制
const showAddMailAddressDialog = ref(false);
const showAddEmailDialog = ref(false);
const showEditFapiaoDialog = ref(false);
// 选中的开票金额
const selectedInvoiceAmount = ref(0);
const selectedInvoiceAmountText = computed(() => fen2yuan(selectedInvoiceAmount.value))
// 表单数据
const mailAddressForm = ref({
  address: "",
  phone: "",
  username: "",
});

const emailForm = ref({
  email: "",
});

// 表单引用
const mailAddressFormRef = ref();
const emailFormRef = ref();
// 表单验证规则
const mailAddressRules = {
  username: [{ required: true, message: "请输入收件人姓名", trigger: "blur" }],
  phone: [
    { required: true, message: "请输入联系方式", trigger: "blur" },
    {
      pattern: /^1[3-9]\d{9}$|^0\d{2,3}-?\d{7,8}$/,
      message: "请输入正确的联系方式",
      trigger: "blur",
    },
  ],
  address: [{ required: true, message: "请输入收件地址", trigger: "blur" }],
};

const emailRules = {
  email: [
    { required: true, message: "请输入邮箱地址", trigger: "blur" },
    { type: "email", message: "请输入正确的邮箱格式", trigger: "blur" },
  ],
};

// 电子邮箱数据
const emailData = ref([]);

const rowSelection = computed(() => ({
  selectedRowKeys: selectedRowKeys.value,
  onChange: (keys, rows) => {
    selectedRowKeys.value = keys
    selectedOrderList.value = rows
    selectedInvoiceAmount.value = rows.reduce(
      (total, item) => total + item.amount,
      0,
    );
  },
}))
// 确认添加邮寄地址
const confirmAddMailAddress = async () => {
  try {
    await mailAddressFormRef.value.validate();
  } catch {
    // 表单验证失败
    return;
  }
  try {
    const res = await addDeliveryAddress(mailAddressForm.value);
    if (res.code === 0) {
      message.success("添加邮寄地址成功");
      getDeliveryAddressList(); // 刷新地址列表

      mailAddressForm.value = {
        address: "",
        phone: "",
        username: "",
      };
      mailAddressFormRef.value?.resetFields();
      showAddMailAddressDialog.value = false;
    }
  } catch (error) {
    message.error("添加邮寄地址失败");
    console.error(error);
  }
};

// 确认添加电子邮箱
const confirmAddEmail = async () => {
  try {
    await emailFormRef.value.validate();
  } catch {
    // 表单验证失败
    return;
  }
  try {
    const res = await addEmail(emailForm.value);
    if (res.code === 0) {
      message.success("添加邮箱成功");
      getEmailList(); // 刷新邮箱列表

      emailForm.value = {
        email: "",
      };
      emailFormRef.value?.resetFields();
      showAddEmailDialog.value = false;
    }
  } catch (error) {
    message.error("添加邮箱失败");
    console.error(error);
  }
};

// 展开全部邮寄地址
const showAllAddresses = () => {
  console.log("展开全部邮寄地址");
  // 这里可以实现展开全部地址的逻辑，比如跳转到地址管理页面或显示更多地址
};

// 展开全部邮箱
const showAllEmails = () => {
  console.log("展开全部邮箱");
  // 这里可以实现展开全部邮箱的逻辑，比如跳转到邮箱管理页面或显示更多邮箱
};

const toManage = () => {
  router.push({
    path: "/cost/invoice/manage",
  });
};

const tableData = ref([]);
const tableData2 = ref([]);
const tableData3 = ref([]);
// 获取发票抬头
const getFapiaoHeaderList = async () => {
  const res = await getDefaultFapiaoHeader();
  if (res.code == 0) {
    tableData2.value = [res.data];
    form.value.fapiaoHeaderId = res.data.id;
  }
};

// 获取邮寄地址
const getDeliveryAddressList = async () => {
  const res = await deliveryAddressList();
  if (res.code == 0) {
    tableData3.value = res.data;
    let defaultAddress = res.data.find((item) => item.isDefault == 1);
    if (defaultAddress) {
      form.value.deliveryAddressId = defaultAddress.id;
    } else if (res.data.length) {
      form.value.deliveryAddressId = res.data[0].id;
    }
  }
};
const getEmailList = async () => {
  const res = await emailList();
  if (res.code == 0) {
    emailData.value = res.data;
    let defaultEmail = res.data.find((item) => item.isDefault == 1);
    if (defaultEmail) {
      form.value.emailAddress = defaultEmail.email;
    } else if (res.data.length) {
      form.value.emailAddress = res.data[0].email;
    }
  }
};
getDeliveryAddressList();
getFapiaoHeaderList();
getEmailList();

const submitInvoice = async () => {
  const orderList = selectedOrderList.value.map(
    (item) => item.serialNumber + "",
  );
  if (orderList.length == 0) {
    message.error("请至少选择一条订单");
    return;
  }
  if (form.value.fapiaoHeaderId == 0) {
    message.error("请选择发票抬头");
    return;
  }

  const params = {
    ...form.value,
    orderList,
  };
  if (params.expressType === 2) {
    if (!params.deliveryAddressId) {
      message.error("请选择邮寄地址");
      return;
    }
    delete params.emailAddress;
  }
  if (params.expressType === 1) {
    if (params.emailAddress === "") {
      message.error("请选择电子邮箱");
      return;
    }
    delete params.deliveryAddressId;
  }
  params.deliveryAddressId = Number(params.deliveryAddressId);
  params.fapiaoHeaderId = Number(params.fapiaoHeaderId);
  const res = await applyInvoice(params);
  if (res.code == 0) {
    message.success("提交成功");
    router.back();
  }
};
// 获取未开票充值订单列表
const getOrderList = async () => {
  loading.value = true
  try {
    const res = await getUnFapiaoRechargeOrderList({
      page: page.value,
      pageSize: pageSize.value,
    });
    if (res.code == 0) {
      tableData.value = res.data.list;
      total.value = res.data.page.totalCount;
    }
  } finally { loading.value = false }
};
getOrderList();
function formatDateTime(timestamp) {
  if (!timestamp || timestamp < 0) return "--";
  return dayjs(timestamp * 1000).format("YYYY-MM-DD HH:mm:ss");
}
const handleSelectAll = () => {
  const allKeys = tableData.value.map(r => r.serialNumber)
  const hasAll = allKeys.every(k => selectedRowKeys.value.includes(k))
  const oldKeys = selectedRowKeys.value
  let newKeys, newList
  if (hasAll) {
    newKeys = oldKeys.filter(k => !allKeys.includes(k))
    newList = selectedOrderList.value.filter(r => !allKeys.includes(r.serialNumber))
  } else {
    newKeys = [...new Set([...oldKeys, ...allKeys])]
    newList = [
      ...selectedOrderList.value,
      ...tableData.value.filter(r => !oldKeys.includes(r.serialNumber)),
    ]
  }
  selectedRowKeys.value = newKeys
  selectedOrderList.value = newList
  selectedInvoiceAmount.value = newList.reduce(
    (total, item) => total + item.amount,
    0,
  );
};

async function getFapiaoStatistics() {
  const res = await getFapiaoRecordStatistics();
  if (res.code == 0) {
    fapiaoStatistics.value = res.data;
  }
}

const toHistoryInvoice = (status) => {
  router.push({
    path: "/cost/invoice",
    query: {
      status: status,
    },
  });
};
getFapiaoStatistics();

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
  getOrderList()
}

const columns = [
  { title: '充值单号', dataIndex: 'serialNumber', key: 'serialNumber' },
  { title: '金额(CNY)', key: 'amount' },
  { title: '充值时间', key: 'recordTime' },
]
const headerColumns = [
  { title: '选择', key: 'select', width: 55 },
  { title: '发票抬头', dataIndex: 'title', key: 'title' },
  { title: '税号', dataIndex: 'code', key: 'code' },
  { title: '开户行', dataIndex: 'bankTitle', key: 'bankTitle' },
  { title: '开户行账号', dataIndex: 'bankAccount', key: 'bankAccount' },
  { title: '开户行地址', dataIndex: 'address', key: 'address' },
]
</script>
<style scoped lang="scss">
.money-box {
  display: flex;
  gap: 1px;
  background-color: #f5f5f5;

  .money-item {
    flex: 1;
    padding: 24px;
    background-color: #fff;
    text-align: center;

    .money-title {
      font-size: 16px;
      color: #333;
      margin-bottom: 12px;
      font-weight: 500;
    }

    .money-value {
      font-size: 20px;
      color: #606266;
      font-weight: 600;
      margin-bottom: 8px;

      &.money-value-primary {
        color: #ff8800;
        font-size: 24px;
      }
    }

    .money-link {
      font-size: 12px;
    }
    &.money-item-primary {
      // background-color: #fafafa;
      flex: 2;

      .money-title {
        font-size: 20px;
        color: #333;
      }
    }
  }
}

.address-row {
  display: flex;
  gap: 16px;
  width: 100%;
}

.address-item {
  flex: 1;
  padding: 16px;
  border: 1px solid #e4e7ed;
  border-radius: 8px;
  width: 100%;

  .address-content {
    width: 100%;

    .address-header {
      margin-bottom: 8px;

      .recipient-name {
        font-size: 14px;
        font-weight: 500;
        color: #303133;
      }
    }

    .address-details {
      .contact-info {
        font-size: 13px;
        color: #606266;
      }
    }
  }
}

.email-row {
  display: flex;
  gap: 16px;
  flex-wrap: wrap;
  width: 100%;
}

.email-item {
  flex: 1;
  padding: 16px;
  border: 1px solid #e4e7ed;
  border-radius: 8px;
  flex-shrink: 0;
  width: 100%;

  .email-content {
    width: 100%;

    .email-header {
      .email-address {
        font-size: 14px;
        font-weight: 500;
        color: #303133;
      }
    }
  }
}
</style>
