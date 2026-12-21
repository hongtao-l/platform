<template>
  <a-card variant="borderless" class="mt-16" title="邮寄地址">
    <a-table :data-source="tableData" :columns="columns" bordered row-key="id" :pagination="tablePagination"
      :scroll="{ x: 900 }" @change="handleTableChange">
      <template #bodyCell="{ column, record }">
        <template v-if="column.key === 'username'">
          {{ record.username }}
          <a-tag v-if="record.isDefault" color="blue">默认</a-tag>
        </template>
        <template v-else-if="column.key === 'action'">
          <a-space :size="8">
            <a-button type="link" size="small" class="p-0" :disabled="record.isDefault" @click="handleSetDefault(record)"><template #icon><StarOutlined /></template>设为默认</a-button>
            <a-button type="link" size="small" class="p-0" @click="handleEdit(record)"><template #icon><EditOutlined /></template>编辑</a-button>
            <a-button type="link" size="small" class="p-0" danger :disabled="record.isDefault" @click="handleDelete(record)"><template #icon><DeleteOutlined /></template>删除</a-button>
          </a-space>
        </template>
      </template>
    </a-table>
    <div class="footer-table">
      <a-button type="link" @click="handleAdd">
        <template #icon><PlusOutlined /></template>添加邮寄地址
      </a-button>
      <span class="color-#999"> 您最多可添加50个邮寄地址</span>
    </div>
  </a-card>

  <!-- 修改邮寄地址弹窗 -->
  <a-modal v-model:open="dialogVisible" :title="form.id ? '修改邮寄地址' : '添加邮寄地址'" :width="600"
    :mask="{ closable: false }" destroy-on-hidden>
    <a-form ref="formRef" :model="form" :rules="rules" :label-col="{ span: 6 }">
      <a-form-item label="收件人" name="username">
        <a-input v-model:value="form.username" placeholder="请输入收件人姓名" />
      </a-form-item>

      <a-form-item label="联系方式" name="phone">
        <a-input v-model:value="form.phone" placeholder="请输入联系电话" />
      </a-form-item>

      <a-form-item label="收件地址" name="address">
        <a-textarea v-model:value="form.address" :rows="3" placeholder="请输入详细收件地址" />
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
  deliveryAddressList,
  addDeliveryAddress,
  updateDeliveryAddress,
  deleteDeliveryAddress,
  setDefaultDeliveryAddress,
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
  id: "",
  address: "string",
  phone: "string",
  username: "string",
});

// 表单验证规则
const rules = {
  username: [{ required: true, message: "请输入收件人姓名", trigger: "blur" }],
  phone: [
    { required: true, message: "请输入联系方式", trigger: "blur" },
    {
      pattern: /^1\d{10}$/,
      message: "请输入正确的手机号码",
      trigger: "blur",
    },
  ],
  address: [{ required: true, message: "请输入收件地址", trigger: "blur" }],
};

// 表格数据
const tableData = ref([]);

// 处理编辑
const handleEdit = (row) => {
  form.value.id = row.id;
  form.value.address = row.address;
  form.value.phone = row.phone;
  form.value.username = row.username;

  dialogVisible.value = true;
};

// 处理设为默认
const handleSetDefault = async (row) => {
  const res = await setDefaultDeliveryAddress({ id: row.id });
  if (res.code == 0) {
    message.success("设置成功");
    getList();
  }
};

// 处理删除
const handleDelete = (row) => {
  modal.confirm({
    title: "提示",
    content: "确认删除该邮寄地址吗?",
    okText: "确定",
    cancelText: "取消",
    onOk: async () => {
      const res = await deleteDeliveryAddress(row.id);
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
    const res = await updateDeliveryAddress(form.value);
    if (res.code == 0) {
      message.success("修改成功");
      getList();
    } else {
      message.error("修改失败");
    }
  } else {
    const res = await addDeliveryAddress(form.value);
    if (res.code == 0) {
      message.success("添加成功");
      getList();
    } else {
      message.error("添加失败");
    }
  }
  dialogVisible.value = false;
  formRef.value.clearValidate();
};

const handleAdd = () => {
  dialogVisible.value = true;
  form.value.id = "";
  form.value.address = "";
  form.value.phone = "";
  form.value.username = "";
};

const getList = async () => {
  const res = await deliveryAddressList({
    page: page.value,
    pageSize: pageSize.value,
  });
  tableData.value = res.data;
  total.value = res.data.length;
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
  { title: "收件人", key: "username" },
  { title: "联系方式", dataIndex: "phone", key: "phone" },
  { title: "收件地址", dataIndex: "address", key: "address" },
  { title: "添加时间", dataIndex: "addTime", key: "addTime" },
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
