<template>
  <a-card variant="borderless" class="mt-16">
    <a-table :data-source="tableData" :columns="columns" bordered row-key="id" :pagination="tablePagination"
      :scroll="{ x: 1200 }" @change="handleTableChange">
      <template #bodyCell="{ column, record }">
        <template v-if="column.key === 'title'">
          {{ record.title }}
          <a-tag v-if="record.isDefault" color="blue" class="ml-8">默认</a-tag>
        </template>
        <template v-else-if="column.key === 'action'">
          <a-space :size="8">
            <a-button type="link" size="small" class="p-0" :disabled="record.isDefault" @click="handleSetDefault(record)"><template #icon><StarOutlined /></template>设为默认</a-button>
            <a-button v-hasPermi="'finance:invoice:header:edit'" type="link" size="small" class="p-0" @click="handleEdit(record)"><template #icon><EditOutlined /></template>编辑</a-button>
            <a-button v-hasPermi="'finance:invoice:header:delete'" type="link" size="small" class="p-0" danger :disabled="record.isDefault" @click="handleDelete(record)"><template #icon><DeleteOutlined /></template>删除</a-button>
          </a-space>
        </template>
      </template>
    </a-table>
    <div class="footer-table">
      <a-button v-hasPermi="'finance:invoice:header:add'" type="link" @click="handleAdd">
        <template #icon><PlusOutlined /></template>添加发票抬头
      </a-button>
    </div>
  </a-card>

  <!-- 修改发票抬头弹窗 -->
  <a-modal v-model:open="dialogVisible" :title="form.id ? '修改发票抬头' : '添加发票抬头'" :width="600"
    :mask="{ closable: false }" destroy-on-hidden>
    <a-form ref="formRef" :model="form" :rules="rules" :label-col="{ span: 6 }">
      <a-form-item label="开具类型"> 企业 </a-form-item>

      <a-form-item label="发票抬头" name="title">
        <a-input v-model:value="form.title" placeholder="请输入" />
      </a-form-item>

      <a-form-item label="纳税人识别号" name="code">
        <a-input v-model:value="form.code" placeholder="请填写您的纳税人识别号" />
      </a-form-item>

      <a-form-item label="开户银行名称" name="bankTitle">
        <a-input v-model:value="form.bankTitle" placeholder="请填写开户许可证上的开户银行" />
      </a-form-item>

      <a-form-item label="开户银行账号" name="bankAccount">
        <a-input v-model:value="form.bankAccount" placeholder="请输入开户许可证上的银行账号" />
      </a-form-item>

      <a-form-item label="注册场所地址" name="address">
        <a-input v-model:value="form.address" placeholder="请填写营业执照上的注册地址" />
      </a-form-item>

      <a-form-item label="注册固定电话" name="phone">
        <a-input v-model:value="form.phone" placeholder="请填写公司有效的联系电话" />
      </a-form-item>
    </a-form>

    <template #footer>
      <a-space>
        <a-button @click="dialogVisible = false"><template #icon><CloseOutlined /></template>取消</a-button>
        <a-button type="primary" @click="handleSubmit"><template #icon><CheckOutlined /></template>确定</a-button>
      </a-space>
    </template>
  </a-modal>
</template>

<script setup>
import { ref, computed } from "vue";
import { App } from "antdv-next";
import { PlusOutlined, StarOutlined, EditOutlined, DeleteOutlined, CloseOutlined, CheckOutlined } from "@antdv-next/icons";
import {
  getFapiaoHeaderList,
  addFapiaoHeader,
  updateFapiaoHeader,
  deleteFapiaoHeader,
  setDefaultFapiaoHeader,
} from "@/api/fund/index.js";

const { message, modal } = App.useApp()

const page = ref(1);
const pageSize = ref(10);
const total = ref(10);

// 弹窗相关
const dialogVisible = ref(false);
const formRef = ref();

// 表单数据
const form = ref({
  address: "",
  bankAccount: "",
  bankTitle: "",
  code: "",
  orderType: 0,
  phone: "",
  proofType: 0,
  title: "",
  type: 0,
  id: 0,
  expressType: 1
});

// 表单验证规则
const rules = {
  title: [{ required: true, message: "请输入发票抬头", trigger: "blur" }],
  code: [
    { required: true, message: "请输入纳税人识别号", trigger: "blur" },
  ],
  bankTitle: [
    { required: true, message: "请输入开户银行名称", trigger: "blur" },
  ],
  bankAccount: [
    { required: true, message: "请输入开户银行账号", trigger: "blur" },
  ],
};

// 表格数据
const tableData = ref([]);

// 处理编辑
const handleEdit = (row) => {
  form.value.id = row.id;
  form.value.title = row.title;
  form.value.code = row.code;
  form.value.bankTitle = row.bankTitle;
  form.value.bankAccount = row.bankAccount;
  form.value.address = row.address;
  form.value.phone = row.phone;

  dialogVisible.value = true;
};

// 处理设为默认
const handleSetDefault = async (row) => {
  const res = await setDefaultFapiaoHeader({ id: row.id });
  if (res.code == 0) {
    message.success("设置默认成功");
    getList();
  }
};

// 处理删除
const handleDelete = (row) => {
  modal.confirm({
    title: "提示",
    content: "确定删除吗？",
    okText: "确定",
    cancelText: "取消",
    onOk: async () => {
      const res = await deleteFapiaoHeader(row.id);
      if (res.code == 0) {
        message.success("删除成功");
        getList();
      }
    },
  });
};

// 处理表单提交
const handleSubmit = async () => {
  try {
    await formRef.value.validate();
  } catch {
    return;
  }
  if (form.value.id) {
    const res = await updateFapiaoHeader(form.value);
    if (res.code == 0) {
      message.success("修改成功");
      getList();
    }
  } else {
    const res = await addFapiaoHeader(form.value);
    if (res.code == 0) {
      message.success("添加成功");
      getList();
    }
  }
  dialogVisible.value = false;
  formRef.value.clearValidate();
};

const handleAdd = () => {
  dialogVisible.value = true;
  form.value.id = "";
  form.value.title = "";
  form.value.code = "";
  form.value.bankTitle = "";
  form.value.bankAccount = "";
  form.value.address = "";
  form.value.phone = "";
};

// 获取发票抬头列表
const getList = async () => {
  const res = await getFapiaoHeaderList({
    page: page.value,
    pageSize: pageSize.value,
  });
  tableData.value = res.data;
  total.value = res.data.length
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

function handleTableChange(pager) {
  page.value = pager.current
  pageSize.value = pager.pageSize
  getList()
}

const columns = [
  { title: "发票抬头", key: "title" },
  { title: "纳税人标识号", dataIndex: "code", key: "code" },
  { title: "开户银行名称", dataIndex: "bankTitle", key: "bankTitle" },
  { title: "开户银行账号", dataIndex: "bankAccount", key: "bankAccount" },
  { title: "注册场所地址", dataIndex: "address", key: "address" },
  { title: "注册固定电话", dataIndex: "phone", key: "phone" },
  { title: "操作", key: "action", width: 200, align: "center" },
]
</script>

<style scoped lang="scss">
.footer-table {
  border: 2px dashed rgba(153, 153, 153, 0.5);
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  height: 60px;
  margin-top: 16px;
  margin-bottom: 16px;
}
</style>
