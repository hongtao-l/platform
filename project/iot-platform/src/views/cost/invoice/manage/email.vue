<template>
  <a-card variant="borderless">
    <template #title>
      <span class="font-bold" style="font-size: 20px;">电子邮件</span>
    </template>
    <a-table :data-source="tableData" bordered :columns="columns" row-key="id" :pagination="false">
      <template #bodyCell="{ column, record }">
        <template v-if="column.key === 'email'">
          {{ record.email }}
          <a-tag v-if="record.isDefault" color="processing">默认</a-tag>
        </template>
        <template v-else-if="column.key === 'createdAt'">
          {{ formatDateTime(record.createdAt) }}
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
              title="确定删除该邮箱地址么？"
              @confirm="handleEmailDelete(record)"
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
            showAddEmailDialog = true;
          }
        "
      >
        <template #icon><PlusOutlined /></template>添加电子邮箱
      </a-button>
      您最多可添加50个电子邮箱
    </div>
  </a-card>

  <!-- 添加/修改邮箱地址对话框 -->
  <a-modal
    v-model:open="showAddEmailDialog"
    :title="isEditing ? '修改邮箱地址' : '添加邮箱地址'"
    :width="500"
    :mask="{ closable: false }"
    destroy-on-hidden
  >
    <a-form
      :model="emailForm"
      :rules="emailRules"
      ref="emailFormRef"
      layout="vertical"
      class="mt-16"
    >
      <a-form-item label="电子邮箱" name="email" required>
        <a-input
          v-model:value="emailForm.email"
          placeholder="请填写发票收件人邮箱地址"
        />
      </a-form-item>
    </a-form>
    <template #footer>
      <a-button @click="handleCancel">
        <template #icon><CloseOutlined /></template>取消
      </a-button>
      <a-button type="primary" @click="handleAddEmail">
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
  emailList,
  addEmail,
  updateEmail,
  deleteEmail,
  setDefaultEmail,
} from "@/api/fund/index.js";
import dayjs from "dayjs";
const { message } = App.useApp()
const page = ref(1);
const pageSize = ref(10);
const total = ref(0);

const tableData = ref([]);
// 获取列表
const getList = async () => {
  try {
    const res = await emailList({
      page: page.value,
      pageSize: pageSize.value,
    });
    if (res.code === 0) {
      tableData.value = res.data;
      total.value = res.data.length;
    }
  } catch (error) {
    console.error("获取邮箱列表失败:", error);
  }
};
getList();
// 对话框控制
const showAddEmailDialog = ref(false);
const isEditing = ref(false);
const editingId = ref(null);

// 表单引用
const emailFormRef = ref();

// 邮箱表单
const emailForm = ref({
  email: "",
});

// 表单验证规则
const emailRules = {
  email: [
    { required: true, message: "请输入邮箱地址", trigger: "blur" },
    { type: "email", message: "请输入正确的邮箱格式", trigger: "blur" },
  ],
};

const handleSetDefault = async (row) => {
  try {
    const res = await setDefaultEmail({ id: row.id });
    if (res.code === 0) {
      message.success("设置默认邮箱成功");
      getList(); // 刷新列表
    }
  } catch (error) {
    message.error("设置默认邮箱失败");
    console.error(error);
  }
};

const handleEdit = (row) => {
  isEditing.value = true;
  editingId.value = row.id;
  emailForm.value = {
    email: row.email,
  };
  showAddEmailDialog.value = true;
};

const handleEmailDelete = async (row) => {
  try {
    const res = await deleteEmail(row.id);
    if (res.code === 0) {
      message.success("删除邮箱成功");
      getList(); // 刷新列表
    }
  } catch (error) {
    message.error("删除邮箱失败");
    console.error(error);
  }
};

const handleAddEmail = async () => {
  try {
    await emailFormRef.value.validate();
  } catch {
    return;
  }
  try {
    if (isEditing.value) {
      // 修改邮箱
      const res = await updateEmail({
        id: editingId.value,
        ...emailForm.value,
      });
      if (res.code === 0) {
        message.success("修改邮箱成功");
        getList(); // 刷新列表
      }
    } else {
      // 新增邮箱
      const res = await addEmail(emailForm.value);
      if (res.code === 0) {
        message.success("添加邮箱成功");
        getList(); // 刷新列表
      }
    }

    // 重置表单和状态
    showAddEmailDialog.value = false;
    resetForm();
  } catch (error) {
    message.error(isEditing.value ? "修改邮箱失败" : "添加邮箱失败");
    console.error(error);
  }
};

// 重置表单
const resetForm = () => {
  emailForm.value = { email: "" };
  isEditing.value = false;
  editingId.value = null;
  emailFormRef.value?.resetFields();
};

// 取消操作
const handleCancel = () => {
  showAddEmailDialog.value = false;
  resetForm();
};
// 时间格式化函数
const formatDateTime = (dateString) => {
  if (!dateString) return "-";
  return dayjs(dateString * 1000).format("YYYY-MM-DD HH:mm:ss");
};

const columns = [
  { title: '电子邮箱', key: 'email', dataIndex: 'email' },
  { title: '添加时间', key: 'createdAt', dataIndex: 'createdAt' },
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
