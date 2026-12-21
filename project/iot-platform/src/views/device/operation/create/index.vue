<template>
  <a-modal v-model:open="visible" title="创建任务" :width="600" :mask="{ closable: false }" @after-close="handleClosed">
    <a-alert show-icon type="info" title="操作说明" class="mb-12">
      <template #description>
        <div class="mb-5"><b>设备解绑：</b>解除绑定用户，需要用户重新添加设备</div>
        <div class="mb-5">
          <b>限定卡商：</b>限定卡商：对设备指定卡商4G卡上线；取消限定：已选设备变成不限任何卡商
        </div>
        <div class="mb-5"><b>设备禁用：</b>设备禁用：设备无法上线；解除禁用：设备恢复可上线</div>
        <div class="mb-5"><b>设备置新：</b>重置到未激活(产线状态)，置新完成后等同于初次激活</div>
        <div class="mb-5"><b>流量置空：</b>将设备流量卡剩余流量清零；仅支持鹤梦云平台流量卡，其他卡商暂不支持</div>
      </template>
    </a-alert>
    <a-form :model="form" ref="formRef" :label-col="{ span: 6 }" :wrapper-col="{ span: 18 }">
      <a-form-item v-if="appStore.isPlatform" label="选择企业" name="companyId" :rules="[{ required: true, message: '请选择目标企业', trigger: 'change' }]">
        <a-select v-model:value="form.companyId" placeholder="请选择目标企业" style="width: 100%" show-search allow-clear
          :options="companyOptions" :option-filter-prop="['label', 'value']" />
      </a-form-item>
      <a-form-item label="任务类型" name="type" required>
        <a-select v-model:value="form.type" placeholder="请选择任务类型" style="width: 100%" :options="typeOptions"
          @change="handleTypeChange" />
      </a-form-item>
      <!-- 设备解绑：文本域输入 License -->
      <template v-if="form.type === 1 || form.type === 5">
        <a-form-item name="licensesText">
          <template #label>
            <span class="required-label">输入设备License</span>
          </template>
          <a-textarea
            v-model:value="form.licensesText"
            :rows="6"
            placeholder="每行一个License"
          />
          <div class="text-gray-400 text-12 mt-4">{{ form.type === 5 ? '每行一个License，最多20个' : '每行一个License' }}</div>
        </a-form-item>
      </template>

      <!-- 其他类型：上传文件 -->
      <template v-else>
        <a-form-item label="上传文件" required>
          <div class="flex items-center">
            <uploadOnceFile v-model="form.file" accept=".xls,.xlsx" />
            <a-button type="link" @click="downloadTemplate" class="ml-12"><template #icon><DownloadOutlined /></template>下载模板</a-button>
          </div>
        </a-form-item>
      </template>

      <limitCard v-model:form="form" v-if="form.type == 2" />
      <unbind v-model:form="form" v-if="form.type == 3" />
    </a-form>
    <template #footer>
      <a-button @click="visible = false"><template #icon><CloseOutlined /></template>取 消</a-button>
      <a-button type="primary" @click="submit" :loading="loading"><template #icon><SendOutlined /></template>立即执行</a-button>
    </template>
  </a-modal>
</template>

<script setup>
import limitCard from "./limitCard.vue";
import unbind from "./unbind.vue";
import uploadOnceFile from "@/components/upload/uploadOnceFile.vue";
import { operationTaskAdd } from "@/api/device/operation";
import { getAllCompanies } from "@/api/company.js";
import { App } from "antdv-next";
import { CloseOutlined, DownloadOutlined, SendOutlined } from "@antdv-next/icons";
import { ref, computed } from "vue";
import { useAppStore } from "@/stores/app.js";

const { message } = App.useApp();
const appStore = useAppStore();
const visible = defineModel("open", { type: Boolean, default: false });
const emit = defineEmits(["success"]);

const typeOptions = [
  { label: "设备解绑", value: 1 },
  { label: "限定卡商", value: 2 },
  { label: "设备禁用", value: 3 },
  { label: "设备置新", value: 4 },
  { label: "流量置空", value: 5 },
];

const getInitialForm = () => ({
  type: 1,
  operationType: "1",
  cards: [],
  file: "",
  licensesText: "",
  companyId: "",
  deviceDisableType: 1,
  limitCardMerchant: 0,
});

const form = ref(getInitialForm());
const formRef = ref();
const loading = ref(false);

const companyList = ref([]);
const companyOptions = computed(() => companyList.value.map(item => ({ label: item.companyName, value: item.companyId })))
if (appStore.isPlatform) {
  getAllCompanies().then(res => {
    if (res.code === 0) {
      companyList.value = res.data.list || [];
    }
  });
}

const licenseList = computed(() => {
  if (!form.value.licensesText) return [];
  return form.value.licensesText
    .split("\n")
    .map((s) => s.trim())
    .filter(Boolean);
});

const handleTypeChange = () => {
  form.value.file = "";
  form.value.licensesText = "";
  form.value.cards = [];
  if (form.value.type === 2) {
    form.value.deviceDisableType = 1;
    form.value.limitCardMerchant = 1;
  } else if (form.value.type === 3) {
    form.value.deviceDisableType = 1;
    form.value.limitCardMerchant = 0;
  } else if (form.value.type === 4) {
    form.value.deviceDisableType = 1;
    form.value.limitCardMerchant = 0;
  }
};

const handleClosed = () => {
  form.value = getInitialForm();
};

const submit = async () => {
  try {
    loading.value = true;

    if (!form.value.type) {
      message.warning("请选择任务类型");
      return;
    }

    // 设备解绑类型校验
    if (form.value.type === 1 || form.value.type === 5) {
      if (!form.value.licensesText.trim()) {
        message.warning("请输入设备License");
        return;
      }
      if (licenseList.value.length === 0) {
        message.warning("请输入有效的设备License");
        return;
      }
      if (form.value.type === 5 && licenseList.value.length > 20) {
        message.warning("流量置空最多支持20个License");
        return;
      }
    } else {
      if (!form.value.file) {
        message.warning("请上传设备文件");
        return;
      }
    }

    const params = {
      type: form.value.type,
    };

    if (form.value.companyId) {
      params.companyId = form.value.companyId;
    }

    // 设备解绑/流量置空：传 licenses 数组
    if (form.value.type === 1 || form.value.type === 5) {
      params.licenses = licenseList.value;
    } else {
      params.file = form.value.file;
    }

    // 限定卡商类型的特殊处理
    if (form.value.type == 2) {
      params.limitCardMerchant = form.value.limitCardMerchant;
      params.specifyCardMerchant = JSON.stringify(form.value.cards);
    }

    // 设备禁用类型的特殊处理
    if (form.value.type == 3) {
      params.deviceDisableType = form.value.deviceDisableType;
    }

    // 调用创建运维任务API
    const result = await operationTaskAdd(params);

    if (result.code === 0) {
      message.success("任务创建成功");
      visible.value = false;
      emit("success");
    }
  } catch (error) {
    console.error("创建任务失败:", error);
    message.error("创建任务失败，请重试");
  } finally {
    loading.value = false;
  }
};

const downloadTemplate = () => {
  window.open("/license模版.xlsx");
};
</script>

<style scoped>
.w-full {
  width: 100%;
}

.required-label::before {
  content: "*";
  color: #f56c6c;
  margin-right: 4px;
}
</style>
