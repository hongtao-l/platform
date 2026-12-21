<template>
  <a-card variant="borderless" class="mb-16">
    <template #title>
      <span class="font-bold" style="font-size: 20px;">邮寄地址</span>
    </template>
    <a-table :data-source="tableData" bordered :columns="columns" row-key="id" :pagination="false">
      <template #bodyCell="{ column, record }">
        <template v-if="column.key === 'username'">
          {{ record.username }}
          <a-tag v-if="record.isDefault" color="processing">默认</a-tag>
        </template>
        <template v-else-if="column.key === 'action'">
          <a-space :size="8">
            <a-button
              type="link"
              size="small"
              class="p-0"
              @click="handleSetDefault(record)"
              :disabled="record.isDefault"
            >设为默认</a-button
            >
            <a-button type="link" size="small" class="p-0" @click="handleEdit(record)"><template #icon><EditOutlined /></template>修改</a-button>
            <a-popconfirm
              title="确定删除该发票接收地址么?"
              @confirm="handleAddressDelete(record)"
            >
              <a-button type="link" size="small" class="p-0" danger><template #icon><DeleteOutlined /></template>删除</a-button>
            </a-popconfirm>
          </a-space>
        </template>
      </template>
    </a-table>
    <div class="table-footer">
      <a-button
        type="link"
        class="mr-4"
        @click="
          () => {
            resetForm();
            showAddDialog = true;
          }
        "
      >
        <template #icon><PlusOutlined /></template>添加邮寄地址
      </a-button>
      您最多可添加50个邮寄地址
    </div>
  </a-card>
  <!-- 添加/修改邮寄地址对话框 -->
  <a-modal
    v-model:open="showAddDialog"
    :title="isEditing ? '修改邮寄地址' : '添加邮寄地址'"
    :width="500"
    :mask="{ closable: false }"
    destroy-on-hidden
  >
    <a-form
      :model="addressForm"
      :rules="addressRules"
      ref="addressFormRef"
      layout="vertical"
      class="mt-16"
    >
      <a-form-item label="收件人" name="username" required>
        <a-input
          v-model:value="addressForm.username"
          placeholder="请填写发票收件人名称"
        />
      </a-form-item>
      <a-form-item label="联系方式" name="phone" required>
        <a-input
          v-model:value="addressForm.phone"
          placeholder="请填写发票收件人联系方式"
        />
      </a-form-item>
      <a-form-item label="收件地址" name="address" required>
        <a-textarea
          v-model:value="addressForm.address"
          :rows="3"
          placeholder="请填写发票收件地址"
        />
      </a-form-item>
    </a-form>
    <template #footer>
      <a-button @click="handleCancel">
        <template #icon><CloseOutlined /></template>取消
      </a-button>
      <a-button type="primary" @click="handleAddAddress">
        <template #icon><CheckOutlined /></template>{{ isEditing ? "修改" : "添加" }}
      </a-button>
    </template>
  </a-modal>
</template>
<script setup>
import { ref } from "vue";
import { App } from "antdv-next";
import { CheckOutlined, CloseOutlined, DeleteOutlined, EditOutlined, PlusOutlined } from '@antdv-next/icons';
import {
  deliveryAddressList,
  addDeliveryAddress,
  updateDeliveryAddress,
  deleteDeliveryAddress,
  setDefaultDeliveryAddress,
} from "@/api/fund/index.js";
const { message } = App.useApp()
const page = ref(1);
const pageSize = ref(10);
const total = ref(0);

const tableData = ref([]);
// 获取地址列表
const getList = async () => {
  const res = await deliveryAddressList({
    page: page.value,
    pageSize: pageSize.value,
  });
  tableData.value = res.data;
  total.value = res.data.length;
};
getList();
// 对话框控制
const showAddDialog = ref(false);
const isEditing = ref(false);
const editingId = ref(null);

// 表单引用
const addressFormRef = ref();

// 邮寄地址表单
const addressForm = ref({
  address: "",
  phone: "",
  username: "",
});

// 表单验证规则
const addressRules = {
  username: [{ required: true, message: "请输入收件人姓名", trigger: "blur" }],
  phone: [{ required: true, message: "请输入联系方式", trigger: "blur" }],
  address: [{ required: true, message: "请输入收件地址", trigger: "blur" }],
};

const handleSetDefault = async (row) => {
  try {
    const res = await setDefaultDeliveryAddress({ id: row.id });
    if (res.code === 0) {
      message.success("设置默认地址成功");
      getList(); // 刷新列表
    }
  } catch (error) {
    message.error("设置默认地址失败");
    console.error(error);
  }
};

const handleEdit = (row) => {
  isEditing.value = true;
  editingId.value = row.id;
  addressForm.value = {
    username: row.username,
    phone: row.phone,
    address: row.address,
  };
  showAddDialog.value = true;
};
// 删除地址
const handleAddressDelete = async (row) => {
  try {
    const res = await deleteDeliveryAddress(row.id);
    if (res.code === 0) {
      message.success("删除地址成功");
      getList(); // 刷新列表
    }
  } catch (error) {
    message.error("删除地址失败");
    console.error(error);
  }
};
// 添加/修改地址
const handleAddAddress = async () => {
  try {
    await addressFormRef.value.validate();
  } catch {
    return;
  }
  try {
    if (isEditing.value) {
      // 修改地址
      const res = await updateDeliveryAddress({
        id: editingId.value,
        ...addressForm.value,
      });
      if (res.code === 0) {
        message.success("修改地址成功");
        getList(); // 刷新列表
      }
    } else {
      // 新增地址
      const res = await addDeliveryAddress(addressForm.value);
      if (res.code === 0) {
        message.success("添加地址成功");
        getList(); // 刷新列表
      }
    }

    // 重置表单和状态
    showAddDialog.value = false;
    resetForm();
  } catch (error) {
    message.error(isEditing.value ? "修改地址失败" : "添加地址失败");
    console.error(error);
  }
};

// 重置表单
const resetForm = () => {
  addressForm.value = { username: "", phone: "", address: "" };
  isEditing.value = false;
  editingId.value = null;
  addressFormRef.value?.resetFields();
};

// 取消操作
const handleCancel = () => {
  showAddDialog.value = false;
  resetForm();
};

const columns = [
  { title: '收件人', key: 'username', dataIndex: 'username' },
  { title: '联系电话', dataIndex: 'phone', key: 'phone' },
  { title: '收件地址', dataIndex: 'address', key: 'address' },
  { title: '操作', key: 'action', width: 200 },
]
</script>
<style scoped lang="scss">


.table-footer {
  border: 2px dashed rgba(153, 153, 153, 0.5);
  margin-top: 12px;
  height: 60px;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
}
</style>
