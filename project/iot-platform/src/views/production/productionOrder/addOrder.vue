<template>
  <hmContainer hide-title>
    <div class="mb-24">
      <editHeader :title="pageTitle" />
    </div>
    <a-card :loading="loading">
      <a-form layout="vertical" :model="form" :rules="rules" ref="formRef"
        :disabled="loading || saving">
        <div>
          <a-divider title-placement="start">基本信息</a-divider>
          <a-row :gutter="24">
            <a-col :span="24">
              <a-form-item label="工单名称" name="name" required>
                <a-input v-model:value="form.name" placeholder="请输入工单名称" />
              </a-form-item>
            </a-col>
          </a-row>
          <a-row :gutter="24">
            <a-col :span="8" v-if="!orderId">
              <a-form-item label="生产工具">
                <a-radio-group v-model:value="form.produceToolType" option-type="button" button-style="solid"
                  :disabled="!!orderId"
                  :options="[{ value: 1, label: '平台产测' }, { value: 2, label: '非平台产测' }]" />
              </a-form-item>
            </a-col>
            <a-col :span="8" v-if="app.isPlatform">
              <a-form-item label="所属企业" name="companyId">
                <companyAllSelect v-model="form.companyId" style="width: 100%" :disabled="!!orderId"
                  @change="handleCompanyChange" />
              </a-form-item>
            </a-col>
            <a-col :span="8">
              <a-form-item label="设备类型" name="productKind">
                <a-select v-model:value="form.productKind" :options="productKindOptions"
                  :disabled="!!orderId" @change="handleProductKindChange" />
              </a-form-item>
            </a-col>
            <a-col :span="8">
              <a-form-item label="生产产品" name="productId">
                <productRepleaseSelect v-model="form.productId" style="width: 100%" @change="handleProductChange"
                  :company-id="form.companyId" :product-kind="form.productKind"
                  :disabled="!!orderId || (app.isPlatform && !form.companyId)" />
                <div class="form-desc" v-if="product">联网方式：{{ product }}</div>
              </a-form-item>
            </a-col>
          </a-row>

          <!-- 生产授权 -->
          <div>
            <a-divider title-placement="start">生产授权</a-divider>
            <a-alert type="info" :closable="false" class="mb-24" v-if="!orderId"
              message="当前产品可生产授权余额" :description="`当前产品可生产授权余额：${licenseBalance}`" show-icon />
            <a-row :gutter="24">
              <a-col :span="8">
                <a-form-item name="licenseInfo.licenseRule" required label="生成规则" :rules="licenseRuleRules">
                  <template #label>
                    生成规则
                    <a-tooltip title="License号生成规则：企业唯一标识码 + 自定义3位 + 年月日6位 + 随机数4位">
                      <InfoCircleOutlined class="ml-4" style="color: #909399;" />
                    </a-tooltip>
                  </template>
                  <a-input v-model:value="form.licenseInfo.licenseRule" placeholder="HMY" :maxlength="3"
                    :disabled="!!orderId" />
                </a-form-item>
              </a-col>
              <a-col :span="8">
                <a-form-item label="生产数量" name="licenseInfo.licenseCount"
                  :rules="licenseCountRules">
                  <a-input-number v-model:value="form.licenseInfo.licenseCount" placeholder="请输入数量"
                    :min="0" :max="20000" style="width: 100%" :disabled="!!orderId" />
                </a-form-item>
                <div class="form-desc" v-if="!orderId">单次最大添加20000个</div>
              </a-col>
              <a-col :span="8" v-if="!orderId">
                <a-form-item>
                  <template #label>
                    三方授权
                    <a-tooltip title="设备写号阶段，若需烧录额外信息请上传（与授权号License一同写入设备）">
                      <InfoCircleOutlined class="ml-4" style="color: #909399;" />
                    </a-tooltip>
                  </template>
                  <UploadOnceFile v-model="form.licenseInfo.licenseFile" accept="xlsx">
                    <template #tip>
                      <div class="form-desc">支持 .zip、.xls、.xlsx</div>
                    </template>
                  </UploadOnceFile>
                </a-form-item>
              </a-col>
            </a-row>
          </div>

          <!-- 产测配置 (仅平台产测) -->
          <div v-if="form.produceToolType === 1">
            <a-divider title-placement="start">产测配置</a-divider>

            <!-- 生产固件 + 产品能力 + 固件配置 -->
            <a-row :gutter="24">
              <a-col :span="8">
                <a-form-item name="firmwareInfo.firmwareVersionId" :rules="firmwareVersionRules">
                  <template #label>
                    <div>
                      <div>生产固件</div>
                      <div class="form-desc">产测工具检测设备固件与生产固件版本不一致，则进行生产固件升级</div>
                    </div>
                  </template>
                  <a-select v-model:value="form.firmwareInfo.firmwareVersionId" placeholder="固件名称 / 固件版本"
                    style="width: 100%" allow-clear show-search :option-filter-prop="['firmwareName', 'firmwareVersion']"
                    :field-names="{ label: 'label', value: 'id' }" :options="firmwareSelectOptions"
                    @change="handleFirmwareSelectChange">
                    <template #optionRender="{ option }">
                      <div class="flex items-center justify-between w-full">
                        <span>{{ option.data.firmwareName }} / {{ option.data.firmwareVersion }}</span>
                        <a-tag v-if="option.data.firmwareStatus === 4" color="success" class="ml-8">已定版</a-tag>
                        <a-tag v-else color="default" class="ml-8">未定版</a-tag>
                      </div>
                    </template>
                  </a-select>
                </a-form-item>
              </a-col>
              <a-col :span="8" v-if="selectedFirmwareDetail">
                <a-form-item label="产品能力">
                  <div>
                    <div class="form-desc">产品物模型</div>
                    <a-button type="link" size="small" class="link-btn"
                      @click="openProductModelConfig"><template #icon><EyeOutlined /></template>查看配置</a-button>
                  </div>
                </a-form-item>
              </a-col>
              <a-col :span="8" v-if="selectedFirmwareDetail && !isV4Firmware">
                <a-form-item label="固件配置">
                  <div>
                    <div class="form-desc">固件TF卡配置</div>
                    <a-tooltip title="固件配置不存在或解析失败" :disabled="!!form.firmwareInfo.firmwareConfig">
                      <a-button type="link" size="small" class="link-btn"
                        :disabled="!form.firmwareInfo.firmwareConfig"
                        @click="form.firmwareInfo.firmwareConfig && (showFirmwareConfigViewer = true)"><template #icon><EyeOutlined /></template>查看配置</a-button>
                    </a-tooltip>
                  </div>
                </a-form-item>
              </a-col>
            </a-row>

            <!-- 生产测试项（只读，从固件获取） -->
            <div class="mt-12" v-if="selectedFirmwareProduceTest.length > 0">
              <div class="flex items-center mb-8">
                <span class="form-label mr-16">生产测试项</span>
              </div>
              <a-space wrap>
                <a-tag v-for="item in selectedFirmwareProduceTestLabels" :key="item">{{ item }}</a-tag>
              </a-space>
              <div class="flex items-center mt-6">
                <span class="mr-8 text-14">固件升级</span>
                <a-tooltip title="请配置生产固件的《版本号测试》项！" :disabled="hasFirmwareVersionTest">
                  <a-switch v-model:checked="form.firmwareInfo.otaCheckUpgrade" :checked-value="1" :un-checked-value="0"
                    :disabled="!hasFirmwareVersionTest" />
                </a-tooltip>
              </div>
            </div>
            <template v-if="selectedFirmwareDetail && selectedFirmwareDetail.isOta === 1">
              <!-- OTA能力检测（只读，从固件获取） -->
              <div class="mt-16">
                <div class="ota-info-row">
                  <span class="ota-label">OTA能力检测</span>
                  <span class="ota-desc">（用于检测生产固件的OTA升级能力是否丢失）</span>
                </div>
                <div class="mt-8">
                  <div>高版本号：<b>{{ selectedFirmwareDetail.highFirmwareVersion || '-' }}</b></div>
                  <div class="mt-4 flex items-center gap-8" v-if="selectedFirmwareDetail.otaUrl">
                    高版本固件：<span class="form-desc">{{ getFileName(selectedFirmwareDetail.otaUrl) }}</span>
                    <a-button type="link" size="small" class="link-btn" @click="window.open(selectedFirmwareDetail.otaUrl)">
                      <template #icon><DownloadOutlined /></template> 下载
                    </a-button>
                  </div>
                </div>
              </div>
              <a-divider />
            </template>
          </div>

          <!-- 其他配置 (仅平台产测) -->
          <div v-if="form.produceToolType === 1">
            <a-divider title-placement="start">其他配置</a-divider>
            <a-row :gutter="24">
              <a-col :span="8">
                <a-form-item name="otherInfo.testGroupId" :rules="testGroupRules">
                  <template #label>
                    产测分组（分配生产）
                  </template>
                  <a-select v-model:value="form.otherInfo.testGroupId" placeholder="请选择" :options="testGroupOptions"
                    :field-names="{ label: 'name', value: 'id' }" :disabled="app.isPlatform && !form.companyId" />
                </a-form-item>
              </a-col>
              <a-col :span="8">
                <a-form-item>
                  <template #label>
                    写号方式
                    <a-tooltip title="默认方式：产测工具的功能烧录授权码">
                      <InfoCircleOutlined class="ml-4" style="color: #909399;" />
                    </a-tooltip>
                  </template>
                  <a-radio-group v-model:value="form.otherInfo.writeNumberType" option-type="button" button-style="solid"
                    :options="[{ value: 0, label: '工具写号' }, { value: 1, label: '扫码枪' }]" />
                </a-form-item>
              </a-col>
              <a-col :span="8" v-if="form.otherInfo.writeNumberType === 1">
                <a-form-item name="otherInfo.markLabelCode" required :rules="markLabelRules">
                  <template #label>打标密码</template>
                  <a-input-password v-model:value="form.otherInfo.markLabelCode" placeholder="请输入打标密码" />
                  <div class="form-desc">防止生产人员滥打印标签</div>
                </a-form-item>
              </a-col>
            </a-row>
            <a-row :gutter="24">
              <a-col :span="24">
                <a-form-item label="备注">
                  <a-textarea v-model:value="form.otherInfo.remark" :rows="2" placeholder="请输入备注" />
                </a-form-item>
              </a-col>
            </a-row>
            <a-row :gutter="24">
              <a-col :span="8">
                <a-form-item>
                  <template #label>
                    机身标签
                    <a-button type="link" size="small" class="link-btn ml-8"
                      @click="$router.push('/production/tag')"><template #icon><SettingOutlined /></template>管理标签</a-button>
                  </template>
                  <a-select v-model:value="form.otherInfo.labelTemplateId" placeholder="请选择" style="width: 100%"
                    allow-clear :options="bodyLabelOptions" :field-names="{ label: 'name', value: 'id' }"
                    :disabled="app.isPlatform && !form.companyId" />
                  <a-button type="link" size="small" class="link-btn" @click="previewLabel"
                    :disabled="!form.otherInfo.labelTemplateId"><template #icon><EyeOutlined /></template>预览</a-button>
                </a-form-item>
              </a-col>
            </a-row>
          </div>
        </div>
        <div class="form-actions">
          <a-button @click="router.back()"><template #icon><CloseOutlined /></template>取 消</a-button>
          <a-button
            v-if="form.produceToolType === 1 && !orderId"
            color="gold"
            variant="solid"
            :disabled="form.productKind === 1"
            :title="form.productKind === 1 ? '方案产品不支持赠送套餐' : undefined"
            @click="onSaveAndGift"
            :loading="saving"
          >
            <template #icon><GiftOutlined /></template> 保存并赠送套餐
          </a-button>
          <a-button type="primary" @click="onSave" :loading="saving" class="ml-12">
            <template #icon><SaveOutlined /></template>保存工单
          </a-button>
        </div>
      </a-form>
    </a-card>
  </hmContainer>
  <FirmwareConfig v-model="showFirmwareConfigViewer" v-model:config="form.firmwareInfo.firmwareConfig" />
  <FirmwareDevelopDialog v-if="!isV4Firmware" v-model:show="showFirmwareDevelopDialog"
    :firmware-id="form.firmwareInfo.firmwareId" />
  <FirmwareV4ModelDialog v-model:open="showV4ModelDialog" :config="selectedFirmwareDetail?.firmwareConfig" />
  <a-modal v-model:open="showImageViewer" title="标签预览" :width="800" destroy-on-hidden>
    <a-image :src="currentLabelPreviewUrl" style="width: 100%; max-height: 600px" />
  </a-modal>
</template>

<script setup>
import {
  ref,
  watch,
  computed,
} from "vue";
import { InfoCircleOutlined, GiftOutlined, DownloadOutlined, CloseOutlined, EyeOutlined, SaveOutlined, SettingOutlined } from '@antdv-next/icons'
import { useRoute, useRouter } from "vue-router";
import { App } from 'antdv-next'
import editHeader from "@/components/editHeader/index.vue";
import FirmwareConfig from "./FirmwareConfig.vue";
import UploadOnceFile from "@/components/upload/uploadOnceFile.vue";
import {
  saveOrderAPI,
  updateOrderAPI,
  getOrderInfo,
  getProductLicenseBalance,
} from "@/api/production/order.js";
import { getSystemConfigList } from "@/api/common.js";
import { getLabeltemplateAll } from "@/api/tag.js";
import { getGroupListAllAPI } from "@/api/production/group";
import productRepleaseSelect from "@/components/select/productRepleaseSelect.vue";
import companyAllSelect from "@/components/select/companyAllSelect.vue";
import { getNetTypeText } from "@/views/productManage/product/enmu";
import { getFirmwareDetailAPI, getFirmwareGetListAPI } from "@/api/productManage/firmware.js";
import FirmwareDevelopDialog from "@/views/firmware/develop/dialog.vue";
import FirmwareV4ModelDialog from "./FirmwareV4ModelDialog.vue";
import { useAppStore } from "@/stores/app.js";
const app = useAppStore();
const { message } = App.useApp()
const route = useRoute();
const bodyLabelOptions = ref([]);
const bodyLabelLoaded = ref(false);
const testList = ref([]);
const produceFirmwareOptions = ref([]); // 生产固件下拉选项（已过滤）
const testGroupOptions = ref([]); // 产测分组选项
const selectedFirmwareDetail = ref(null); // 选中固件的详情
const isV4Firmware = computed(() => selectedFirmwareDetail.value?.modelVersion === 2); // 是否 V4 物模型固件
const selectedFirmwareProduceTest = ref([]); // 选中固件的生产测试项
const selectedFirmwareProduceTestLabels = ref([]); // 生产测试项标签文本
// 固件版本检测测试项ID（来自环境变量）
const FIRMWARE_VERSION_TEST_ITEM_ID = parseInt(import.meta.env.VITE_PRODUCTION_TEST_ITEM_ID) || 12
// 生产测试项中是否包含"固件版本检测"
const hasFirmwareVersionTest = computed(() => selectedFirmwareProduceTest.value.includes(FIRMWARE_VERSION_TEST_ITEM_ID))

// a-select 选项：融合固件名称/版本与状态 tag
const firmwareSelectOptions = computed(() =>
  produceFirmwareOptions.value.map(item => ({ ...item, label: `${item.firmwareName} / ${item.firmwareVersion}` }))
)

const form = ref({
  produceToolType: 1, // 生产工具类型：1-平台产测, 2-非平台产测
  productKind: 2, // 设备类型：1-方案产品, 2-整机产品
  productId: "", // 产品ID
  companyId: "", // 所属企业ID（仅平台创建工单时使用）
  name: "", // 工单名称
  licenseInfo: {
    licenseCount: 0, // 授权数量
    licenseFile: "", // 授权文件
    licenseRule: "HMY", // 授权规则
  },
  firmwareInfo: {
    firmwareConfig: "", // 固件配置（页面回显用）
    firmwareId: undefined, // 固件ID
    firmwareVersionId: undefined, // 固件版本ID（页面选择用）
    otaCheckUpgrade: 0, // 固件升级：1开启 0关闭
  },
  otherInfo: {
    labelTemplateId: undefined, // 机身标签模板
    markLabelCode: "", // 打标密码
    remark: "", // 备注
    testGroupId: undefined, // 测试分组ID
    writeNumberType: 0, // 写号类型
  },
});

const formRef = ref(null);
const licenseBalance = ref(0);
const saving = ref(false);
const loading = ref(false);
const orderId = ref(null);
const copyFromId = ref(null); // 复制工单来源ID
const pageTitle = ref("添加生产工单");
const showFirmwareConfigViewer = ref(false);
const showFirmwareDevelopDialog = ref(false);
const showV4ModelDialog = ref(false); // V4 物模型查看弹窗
// 表单验证规则
const licenseCountRules = [
  { required: true, message: "请输入生产数量", trigger: "blur" },
  {
    validator: (rule, value) => {
      if (value === null || value === undefined || value === "") {
        return Promise.resolve();
      }
      if (isNaN(Number(value)) || Number(value) <= 0) {
        return Promise.reject(new Error("生产数量必须是大于0的数字"));
      }
      if (Number(value) > 20000) {
        return Promise.reject(new Error("单次最大添加20000个"));
      }
      return Promise.resolve();
    },
    trigger: "blur",
  },
];
const rules = {
  name: [{ required: true, message: "请输入工单名称", trigger: "blur" }],
  companyId: [
    {
      validator: (rule, value) => {
        if (app.isPlatform && !value) {
          return Promise.reject(new Error("请选择所属企业"));
        } else {
          return Promise.resolve();
        }
      },
      trigger: "change",
    },
  ],
  productId: [{ required: true, message: "请选择生产产品", trigger: "change" }],
};

const licenseRuleRules = [
  { required: true, message: "请输入授权规则", trigger: "blur" },
  { max: 3, message: "生成规则最多3位", trigger: "blur" },
];

const firmwareVersionRules = [
  {
    validator: (rule, value) => {
      if (form.value.produceToolType === 1 && !value) {
        return Promise.reject(new Error("请选择生产固件"));
      } else {
        return Promise.resolve();
      }
    },
    trigger: "change",
  },
];

const testGroupRules = [
  {
    validator: (rule, value) => {
      // 只有平台产测才需要验证产测分组
      if (form.value.produceToolType === 1 && !value) {
        return Promise.reject(new Error("请选择产测分组"));
      } else {
        return Promise.resolve();
      }
    },
    trigger: "change",
  },
];

const markLabelRules = [
  {
    validator: (rule, value) => {
      if (form.value.otherInfo.writeNumberType === 1 && !value) {
        return Promise.reject(new Error("选择扫码枪模式时，请输入打标密码"));
      } else {
        return Promise.resolve();
      }
    },
    trigger: "blur",
  },
];
const product = ref("");

// 所属企业变化（仅平台）：清空产品、固件、产测分组与机身标签，并按所选企业重新拉取
function handleCompanyChange() {
  form.value.productId = "";
  form.value.firmwareInfo.firmwareId = undefined;
  form.value.firmwareInfo.firmwareVersionId = undefined;
  form.value.firmwareInfo.firmwareConfig = "";
  form.value.firmwareInfo.otaCheckUpgrade = 0;
  selectedFirmwareDetail.value = null;
  selectedFirmwareProduceTest.value = [];
  selectedFirmwareProduceTestLabels.value = [];
  product.value = "";
  licenseBalance.value = 0;
  form.value.otherInfo.testGroupId = undefined;
  form.value.otherInfo.labelTemplateId = undefined;
  getTestGroupList();
  getBodyLabelOptions();
}

const productKindOptions = [
  { value: 1, label: "方案产品" },
  { value: 2, label: "整机产品" },
];

// 设备类型变化：清空产品与固件
function handleProductKindChange() {
  form.value.productId = "";
  form.value.firmwareInfo.firmwareId = undefined;
  form.value.firmwareInfo.firmwareVersionId = undefined;
  form.value.firmwareInfo.firmwareConfig = "";
  form.value.firmwareInfo.otaCheckUpgrade = 0;
  selectedFirmwareDetail.value = null;
  selectedFirmwareProduceTest.value = [];
  selectedFirmwareProduceTestLabels.value = [];
  product.value = "";
  licenseBalance.value = 0;
}

// 产品选择变化
function handleProductChange(value, selected) {
  if (selected) {
    getProductNetType(value);
  } else {
    product.value = "";
  }
  // 清空已选固件
  form.value.firmwareInfo.firmwareId = undefined;
  form.value.firmwareInfo.firmwareVersionId = undefined;
  form.value.firmwareInfo.firmwareConfig = "";
  form.value.firmwareInfo.otaCheckUpgrade = 0;
  selectedFirmwareDetail.value = null;
  selectedFirmwareProduceTest.value = [];
  selectedFirmwareProduceTestLabels.value = [];

  if (value) {
    hanlderGetProductConfig(value);
  }
}

// 获取联网方式文本
async function getProductNetType(productId) {
  if (!productId) {
    product.value = "";
    return;
  }
  product.value = await getNetTypeText(productId);
}

// 处理固件选择变化（新版 select）
// 查看产品物模型：V4 用只读 JSON 弹窗，旧版沿用开发配置弹窗
function openProductModelConfig() {
  if (isV4Firmware.value) {
    showV4ModelDialog.value = true
    return
  }
  showFirmwareDevelopDialog.value = true
}

async function handleFirmwareSelectChange(value) {
  if (value) {
    const selected = produceFirmwareOptions.value.find(item => item.id === value);
    if (selected) {
      form.value.firmwareInfo.firmwareId = selected.id;
      await fetchSelectedFirmwareDetail(selected.id);
    }
  } else {
    form.value.firmwareInfo.firmwareId = null;
    form.value.firmwareInfo.firmwareVersionId = undefined;
    form.value.firmwareInfo.firmwareConfig = "";
    form.value.firmwareInfo.otaCheckUpgrade = 0;
    selectedFirmwareDetail.value = null;
    selectedFirmwareProduceTest.value = [];
    selectedFirmwareProduceTestLabels.value = [];
  }
}

// 获取选中固件的详情
async function fetchSelectedFirmwareDetail(firmwareId) {
  try {
    const res = await getFirmwareDetailAPI(firmwareId);
    if (res.code === 0 && res.data) {
      selectedFirmwareDetail.value = res.data;
      // 解析生产测试项
      let items = [];
      if (res.data.produceTest) {
        try { items = JSON.parse(res.data.produceTest); } catch { items = []; }
      }
      selectedFirmwareProduceTest.value = Array.isArray(items) ? items : [];
      // 映射测试项标签
      selectedFirmwareProduceTestLabels.value = selectedFirmwareProduceTest.value
        .map(val => {
          const found = testList.value.find(t => parseInt(t.value) === val);
          return found ? found.key : `测试项${val}`;
        });
      // 自动设置固件升级开关：存在"固件版本检测"则默认开启
      form.value.firmwareInfo.otaCheckUpgrade = selectedFirmwareProduceTest.value.includes(FIRMWARE_VERSION_TEST_ITEM_ID) ? 1 : 0;
      // 回填固件配置（始终用固件详情覆盖，切换固件时保证配置同步）
      // V4 的 firmwareConfig 是 V4 物模型，不属于产测固件 TF 卡配置，置空
      form.value.firmwareInfo.firmwareConfig = res.data.modelVersion === 2 ? "" : (res.data.firmwareConfig || "");
    }
  } catch (e) {
    console.error('获取固件详情失败:', e);
  }
}

// 从URL提取文件名
function getFileName(url) {
  if (!url) return '';
  return url.split('/').pop().split('?')[0];
}

async function hanlderGetProductConfig(id) {
  try {
    product.value = "";
    getProductNetType(id);

    // 获取扁平固件列表（用于生产固件下拉），平台按所选企业拉取
    const getListResult = await getFirmwareGetListAPI(form.value.companyId || app.companyId, id);
    if (getListResult.code === 0 && getListResult.data) {
      // 过滤：包含生产固件类型（位掩码 & 1）
      produceFirmwareOptions.value = getListResult.data.filter(
        item => (item.firmwareType & 1) === 1
      );
    }
  } catch (error) {
    console.error("获取固件列表失败:", error);
    message.error("获取固件列表失败");
  }
  getLicenseBalance();
}

// 获取工单详情
async function getOrderDetail() {
  try {
    loading.value = true;
    const result = await getOrderInfo(orderId.value);

    if (result.code === 0) {
      // 将获取的数据覆盖到form中
      Object.assign(form.value, result.data);
      pageTitle.value = "编辑生产工单";

      // 归一化：后端未选时返回0，前端需转为undefined避免select显示0
      if (form.value.otherInfo) {
        if (form.value.otherInfo.labelTemplateId === 0) {
          form.value.otherInfo.labelTemplateId = undefined;
        }
        if (form.value.otherInfo.testGroupId === 0) {
          form.value.otherInfo.testGroupId = undefined;
        }
      }

      // 按工单所属企业重新拉取产测分组与机身标签（平台跨企业编辑时需跟随所属企业）
      getTestGroupList();
      getBodyLabelOptions();

      // 如果有产品ID，需要重新获取产品配置信息
      if (form.value.productId) {
        await hanlderGetProductConfig(form.value.productId);
      }
      getLicenseBalance();

      // 编辑时回显生产固件：后端返回的 firmwareId 就是列表中的 item.id
      if (form.value.firmwareInfo.firmwareId) {
        const matched = produceFirmwareOptions.value.find(
          item => item.id === form.value.firmwareInfo.firmwareId
        );
        if (matched) {
          form.value.firmwareInfo.firmwareVersionId = matched.id;
        }
        // 保留工单详情接口返回的 firmwareConfig，优先于固件默认配置
        const savedFirmwareConfig = form.value.firmwareInfo.firmwareConfig;
        const savedOtaCheckUpgrade = form.value.firmwareInfo.otaCheckUpgrade;
        await fetchSelectedFirmwareDetail(form.value.firmwareInfo.firmwareId);
        if (savedFirmwareConfig) {
          form.value.firmwareInfo.firmwareConfig = savedFirmwareConfig;
        }
        if (savedOtaCheckUpgrade !== undefined) {
          form.value.firmwareInfo.otaCheckUpgrade = savedOtaCheckUpgrade;
        }
      }
    }
  } catch (error) {
    console.error("获取工单详情失败:", error);
    message.error("获取工单详情失败");
  } finally {
    loading.value = false;
  }
}

// 复制工单：加载源工单详情并回填，但作为新建工单处理
async function copyOrderDetail() {
  try {
    loading.value = true;
    const result = await getOrderInfo(copyFromId.value);

    if (result.code === 0) {
      Object.assign(form.value, result.data);
      pageTitle.value = "添加生产工单";

      // 归一化：后端未选时返回0，前端需转为undefined避免select显示0
      if (form.value.otherInfo) {
        if (form.value.otherInfo.labelTemplateId === 0) {
          form.value.otherInfo.labelTemplateId = undefined;
        }
        if (form.value.otherInfo.testGroupId === 0) {
          form.value.otherInfo.testGroupId = undefined;
        }
      }

      // 复制模式：添加授权数量始终重置为空
      form.value.licenseInfo.licenseCount = undefined;

      // 按源工单所属企业拉取产测分组与机身标签
      getTestGroupList();
      getBodyLabelOptions();

      // 如果有产品ID，需要重新获取产品配置信息
      if (form.value.productId) {
        await hanlderGetProductConfig(form.value.productId);
      }
      getLicenseBalance();

      // 回显生产固件
      if (form.value.firmwareInfo.firmwareId) {
        const matched = produceFirmwareOptions.value.find(
          item => item.id === form.value.firmwareInfo.firmwareId
        );
        if (matched) {
          form.value.firmwareInfo.firmwareVersionId = matched.id;
        }
        const savedFirmwareConfig = form.value.firmwareInfo.firmwareConfig;
        const savedOtaCheckUpgrade = form.value.firmwareInfo.otaCheckUpgrade;
        await fetchSelectedFirmwareDetail(form.value.firmwareInfo.firmwareId);
        if (savedFirmwareConfig) {
          form.value.firmwareInfo.firmwareConfig = savedFirmwareConfig;
        }
        if (savedOtaCheckUpgrade !== undefined) {
          form.value.firmwareInfo.otaCheckUpgrade = savedOtaCheckUpgrade;
        }
      }
    }
  } catch (error) {
    console.error("复制工单详情失败:", error);
    message.error("复制工单详情失败");
  } finally {
    loading.value = false;
  }
}

// 监听生产工具类型变化，重置不相关的表单数据
watch(
  () => form.value.produceToolType,
  (newType, oldType) => {
    if (newType !== oldType) {
      if (newType === 2) {
        // 切换到非平台产测时，清空其他模块的数据
        form.value.firmwareInfo = {
          firmwareConfig: "",
          firmwareId: undefined,
          firmwareVersionId: undefined,
          otaCheckUpgrade: 0,
        };
        form.value.otherInfo = {
          labelTemplateId: undefined,
          markLabelCode: "",
          remark: "",
          testGroupId: 0,
          writeNumberType: 0,
        };
      } else if (newType === 1) {
        // 切回平台产测：产测分组已被上面的重置清空，需重新拉取并选中默认分组
        getTestGroupList();
      }
    }
  }
);

// 页面初始化
// 检查路由参数中是否有orderId或copyFrom
if (route.params.orderId || route.query.orderId) {
  orderId.value = route.params.orderId || route.query.orderId;
  getOrderDetail();
} else if (route.query.copyFrom) {
  copyFromId.value = route.query.copyFrom;
  copyOrderDetail();
}
const router = useRouter();

function buildSubmitData() {
  const submitData = {
    name: form.value.name,
    produceToolType: form.value.produceToolType,
    productKind: form.value.productKind,
    productId: form.value.productId,
    companyId: form.value.companyId || "",
    licenseInfo: {
      licenseRule: form.value.licenseInfo.licenseRule,
      licenseCount: form.value.licenseInfo.licenseCount,
      licenseFile: form.value.licenseInfo.licenseFile || "",
    },
    licenseAlarm: {
      isLicenseAlarm: 0,
      licenseRemainType: 0,
      licenseRemainCount: 0,
    },
  };

  if (form.value.produceToolType === 1) {
    const rawFirmwareConfig = form.value.firmwareInfo.firmwareConfig;
    submitData.firmwareInfo = {
      firmwareId: form.value.firmwareInfo.firmwareId || 0,
      firmwareConfig: typeof rawFirmwareConfig === "string" ? rawFirmwareConfig : JSON.stringify(rawFirmwareConfig) || "",
      otaCheckUpgrade: form.value.firmwareInfo.otaCheckUpgrade || 0,
    };
    submitData.otherInfo = {
      labelTemplateId: form.value.otherInfo.labelTemplateId,
      markLabelCode: form.value.otherInfo.markLabelCode || "",
      remark: form.value.otherInfo.remark || "",
      testGroupId: form.value.otherInfo.testGroupId || 0,
      writeNumberType: form.value.otherInfo.writeNumberType || 0,
    };
  }

  return submitData;
}

async function onSave() {
  try {
    await formRef.value.validate();
  } catch (e) {
    // 校验失败：错误已显示在表单项下，这里静默返回
    return;
  }
  try {
    saving.value = true;

    if (!orderId.value && form.value.licenseInfo.licenseCount > licenseBalance.value) {
      message.error("生产授权数量超过余额，请去购买");
      saving.value = false;
      return;
    }

    const submitData = buildSubmitData();

    let result;
    if (orderId.value) {
      result = await updateOrderAPI({ ...submitData, orderId: orderId.value });
    } else {
      result = await saveOrderAPI(submitData);
    }

    if (result.code === 0) {
      message.success(orderId.value ? "工单更新成功" : "工单保存成功");
      router.back();
    }
  } catch (error) {
    if (error.message) {
      message.error(error.message);
    } else {
      message.error("保存失败，请重试");
    }
  } finally {
    saving.value = false;
  }
}

async function onSaveAndGift() {
  if (form.value.productKind === 1) {
    message.warning("方案产品不支持赠送套餐");
    return;
  }
  try {
    await formRef.value.validate();
  } catch (e) {
    // 校验失败：错误已显示在表单项下，这里静默返回
    return;
  }
  try {
    saving.value = true;

    if (form.value.licenseInfo.licenseCount > licenseBalance.value) {
      message.error("生产授权数量超过余额，请去购买");
      saving.value = false;
      return;
    }

    const submitData = buildSubmitData();
    const result = await saveOrderAPI(submitData);

    if (result.code === 0 && result.data?.orderId) {
      message.success("工单保存成功，即将跳转赠送套餐");

      sessionStorage.setItem("GIFT_FROM_ORDER", JSON.stringify({
        orderId: result.data.orderId,
        orderName: form.value.name,
        licenseCount: form.value.licenseInfo.licenseCount,
        companyId: form.value.companyId || "",
      }));

      router.push("/package/gift?openGift=1");
    }
  } catch (error) {
    if (error.message) {
      message.error(error.message);
    } else {
      message.error("保存失败，请重试");
    }
  } finally {
    saving.value = false;
  }
}
async function getTestList() {
  const result = await getSystemConfigList("produce_order_test_item");
  if (result.code === 0) {
    testList.value = result.data;
  }
}

// 获取产测分组列表（平台按所选企业，企业按自身）
async function getTestGroupList() {
  try {
    const result = await getGroupListAllAPI({ companyId: form.value.companyId || undefined });
    if (result.code === 0) {
      testGroupOptions.value = result.data || [];
      // 新增工单时（非编辑/复制），自动选中默认分组
      if (!orderId.value && !copyFromId.value && !form.value.otherInfo.testGroupId) {
        const defaultGroup = testGroupOptions.value.find(item => item.isDefault === 1);
        if (defaultGroup) {
          form.value.otherInfo.testGroupId = defaultGroup.id;
        }
      }
    }
  } catch (error) {
    console.error("获取产测分组列表失败:", error);
  }
}
async function getLicenseBalance() {
  const res = await getProductLicenseBalance({
    productId: form.value.productId,
  });
  if (res.code === 0) {
    licenseBalance.value = res.data.balance;
  }
}

async function getBodyLabelOptions() {
  try {
    const res = await getLabeltemplateAll(form.value.companyId || undefined);
    if (res.code === 0 && res.data) {
      bodyLabelOptions.value = (Array.isArray(res.data) ? res.data : []).map(e => {
        if (e.content && typeof e.content === 'string') {
          try { e = { ...e, content: JSON.parse(e.content) } } catch {}
        }
        return e
      });
    }
  } catch (error) {
    console.error('获取标签模板列表失败:', error);
  } finally {
    bodyLabelLoaded.value = true;
    if (form.value.otherInfo.labelTemplateId) {
      const matched = bodyLabelOptions.value.find(item => item.id === form.value.otherInfo.labelTemplateId);
      if (!matched) {
        form.value.otherInfo.labelTemplateId = undefined;
      }
    }
  }
}

const showImageViewer = ref(false);
const currentLabelPreviewUrl = ref("");

watch(
  [() => form.value.otherInfo.labelTemplateId, bodyLabelOptions, bodyLabelLoaded],
  ([newId, options, loaded]) => {
    if (!newId) {
      currentLabelPreviewUrl.value = "";
      return;
    }
    const selected = options.find(item => item.id === newId);
    if (!selected) {
      currentLabelPreviewUrl.value = "";
      if (loaded) {
        form.value.otherInfo.labelTemplateId = undefined;
      }
      return;
    }
    if (selected.content && selected.content.PreviewBase64) {
      currentLabelPreviewUrl.value = 'data:image/png;base64,' + selected.content.PreviewBase64;
    } else if (selected.url) {
      currentLabelPreviewUrl.value = selected.url;
    } else {
      currentLabelPreviewUrl.value = "";
    }
  }
);

function previewLabel() {
  if (!form.value.otherInfo.labelTemplateId) {
    message.warning('请先选择机身标签');
    return;
  }
  if (!currentLabelPreviewUrl.value) {
    message.warning('该标签模板暂无预览图片');
    return;
  }
  showImageViewer.value = true;
}

getTestList();
// 编辑/复制工单时，工单所属企业由详情接口异步回填，产测分组与机身标签需跟随所属企业拉取；
// 初始化阶段 companyId 尚为空，若此时拉取会得到空列表并误清空回显值，故仅在新建工单时初始化。
if (!orderId.value && !copyFromId.value) {
  getTestGroupList();
  getBodyLabelOptions();
}
</script>

<style scoped>
.form-desc {
  color: #999;
  font-size: 13px;
}

.label-desc {
  color: #999;
  font-size: 12px;
  margin-left: 2px;
}

.label-wrap {
  display: flex;
  align-items: center;
}

.label-select-row {
  display: flex;
  align-items: center;
}

.switch-label {
  font-size: 14px;
  font-weight: 500;
  margin-bottom: 2px;
}

.switch-desc {
  font-size: 12px;
  color: #999;
  margin-bottom: 8px;
}

.form-actions {
  display: flex;
  justify-content: flex-end;
  align-items: center;
  gap: 12px;
  padding-top: 24px;
}

.form-label {
  font-size: 14px;
  font-weight: 500;
  color: #303133;
}

.ota-info-row {
  display: flex;
  align-items: center;

  .ota-label {
    font-weight: 500;
    color: #409eff;
    font-size: 14px;
  }

  .ota-desc {
    color: #909399;
    font-size: 13px;
    margin-left: 4px;
  }
}

.link-btn {
  padding: 0;
  height: auto;
}
</style>
