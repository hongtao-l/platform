<template>
  <hmContainer hide-title>
    <a-card>
      <div class="mb-24">
        <editHeader :title="'工单详情'" back-fallback="/production/productionOrder" />
        <span class="order-id-text" v-if="orderDetail.orderId">{{ orderDetail.orderId }}</span>
      </div>

      <div class="order-detail-page">
        <!-- 基本信息 -->
        <a-divider title-placement="start">基本信息</a-divider>
        <a-row :gutter="24" class="section-row">
          <a-col :span="8">
            <div class="info-item">
              <span class="label">工单名称</span>
              <div class="value">{{ orderDetail.name || "-" }}</div>
            </div>
          </a-col>
          <a-col :span="8">
            <div class="info-item">
              <span class="label">生产工具</span>
              <div class="value">{{ produceToolTypeText }}</div>
            </div>
          </a-col>
          <a-col :span="8">
            <div class="info-item">
              <span class="label">生产产品</span>
              <div class="value">
                {{ productDetail.productName || orderDetail.productName || "-" }}
                <div class="sub-info" v-if="orderDetail.productId">{{ orderDetail.productId }}</div>
              </div>
            </div>
          </a-col>
        </a-row>
        <a-row :gutter="24" class="section-row">
          <a-col :span="8">
            <div class="info-item">
              <span class="label">创建时间</span>
              <div class="value">{{ formatDateTime(orderDetail.createdAt) }}</div>
            </div>
          </a-col>
        </a-row>

        <!-- 生产授权 -->
        <a-divider title-placement="start">生产授权</a-divider>
        <a-row :gutter="24" class="section-row">
          <a-col :span="8">
            <div class="info-item">
              <span class="label">生成规则</span>
              <div class="value">{{ orderDetail.licenseInfo?.licenseRule || "-" }}</div>
            </div>
          </a-col>
          <a-col :span="8">
            <div class="info-item">
              <span class="label">生产数量</span>
              <div class="value">{{ orderDetail.licenseInfo?.licenseCount || 0 }} 个</div>
            </div>
          </a-col>
          <a-col :span="8">
            <div class="info-item">
              <span class="label">
                三方授权
                <a-tooltip title="设备写号阶段，若需烧录额外信息请上传（与授权号License一同写入设备）">
                  <InfoCircleOutlined style="margin-left: 4px; color: #909399;" />
                </a-tooltip>
              </span>
              <div class="value">
                <template v-if="orderDetail.licenseInfo?.licenseFile">
                  <a-button type="link" size="small" class="link-btn" @click="handleDownload(orderDetail.licenseInfo.licenseFile)">
                    <template #icon><DownloadOutlined /></template> 下载
                  </a-button>
                </template>
                <span v-else>-</span>
              </div>
            </div>
          </a-col>
        </a-row>

        <!-- 产测配置 (仅平台产测) -->
        <template v-if="!isPlatformProductionOrder">
          <a-divider title-placement="start">产测配置</a-divider>
          <!-- 生产固件 + 固件配置 -->
          <a-row :gutter="24" class="section-row">
            <a-col :span="8">
              <div class="info-item">
                <span class="label">生产固件</span>
                <div class="value">
                  {{ orderDetail.firmwareInfo?.firmwareName || "-" }}
                  <template v-if="orderDetail.firmwareInfo?.firmwareUrl">
                    <a-button type="link" size="small" class="link-btn ml-8" @click="handleDownload(orderDetail.firmwareInfo.firmwareUrl)">
                      <template #icon><DownloadOutlined /></template> 下载
                    </a-button>
                  </template>
                </div>
              </div>
            </a-col>
            <a-col :span="8">
              <div class="info-item">
                <span class="label">固件配置</span>
                <div class="sub-info">固件TF卡配置</div>
                <div class="value">
                  <template v-if="orderDetail.firmwareInfo?.firmwareConfig">
                    <a-button type="link" size="small" class="link-btn" @click="onViewConfig"><template #icon><EyeOutlined /></template>查看配置</a-button>
                  </template>
                  <span v-else>-</span>
                </div>
              </div>
            </a-col>
          </a-row>

          <!-- 生产测试项 -->
          <div class="mt-12" v-if="orderDetail.testItems && orderDetail.testItems.length > 0">
            <div class="info-label mb-8">生产测试项</div>
            <a-space wrap>
              <a-tag v-for="item in orderDetail.testItems" :key="item">
                {{ formatTestList(item) }}
              </a-tag>
            </a-space>
            <div class="sub-info" v-if="hasVersionTest">产测工具检测设备固件与生产固件版本是否一致</div>
          </div>

          <!-- 固件升级 -->
          <div class="mt-12">
            <div class="info-item">
              <span class="label">固件升级</span>
              <div class="value">{{ orderDetail.firmwareInfo?.otaCheckUpgrade === 1 ? '是' : '否' }}</div>
              <div class="sub-info" v-if="orderDetail.firmwareInfo?.otaCheckUpgrade === 1">产测工具会进行强制升级</div>
            </div>
          </div>

          <!-- OTA能力检测 -->
          <template v-if="orderDetail.firmwareInfo?.highFirmwareVersion">
            <div class="mt-16">
              <div class="ota-info-row">
                <span class="ota-label">OTA能力检测</span>
                <span class="ota-desc">（用于检测生产固件的OTA升级能力是否丢失）</span>
              </div>
              <div class="mt-8">
                <div>高版本号：<b>{{ orderDetail.firmwareInfo.highFirmwareVersion }}</b></div>
                <div class="mt-4 flex items-center gap-8" v-if="orderDetail.firmwareInfo?.otaUrl">
                  高版本固件：<span class="sub-info">{{ getFileName(orderDetail.firmwareInfo.otaUrl) }}</span>
                  <a-button type="link" size="small" class="link-btn" @click="handleDownload(orderDetail.firmwareInfo.otaUrl)">
                    <template #icon><DownloadOutlined /></template> 下载
                  </a-button>
                </div>
              </div>
            </div>
          </template>
        </template>

        <!-- 其他配置 (仅平台产测) -->
        <template v-if="!isPlatformProductionOrder">
          <a-divider title-placement="start">其他配置</a-divider>
          <a-row :gutter="24" class="section-row">
            <a-col :span="8">
              <div class="info-item">
                <span class="label">产测分组</span>
                <div class="value">{{ orderDetail.otherInfo?.testGroupName || "-" }}</div>
              </div>
            </a-col>
            <a-col :span="8">
              <div class="info-item">
                <span class="label">写号方式</span>
                <div class="value">
                  {{ orderDetail.otherInfo?.writeNumberType === 1 ? "扫码枪" : "工具写号" }}
                </div>
              </div>
            </a-col>
            <a-col :span="8" v-if="orderDetail.otherInfo?.writeNumberType === 1">
              <div class="info-item">
                <span class="label">打标密码</span>
                <div class="value">{{ orderDetail.otherInfo?.markLabelCode || "-" }}</div>
              </div>
            </a-col>
          </a-row>
          <a-row :gutter="24" class="section-row" v-if="orderDetail.otherInfo?.remark">
            <a-col :span="24">
              <div class="info-item">
                <span class="label">备注</span>
                <div class="value">{{ orderDetail.otherInfo.remark }}</div>
              </div>
            </a-col>
          </a-row>
          <a-row :gutter="24" class="section-row" v-if="orderDetail.otherInfo?.labelTemplateId">
            <a-col :span="8">
              <div class="info-item">
                <span class="label">
                  机身标签
                  <a-button type="link" size="small" class="link-btn ml-8"
                    @click="$router.push('/production/tag')"><template #icon><SettingOutlined /></template>管理标签</a-button>
                </span>
                <div class="value">{{ orderDetail.otherInfo.labelTemplateName || orderDetail.otherInfo.labelTemplateId }}</div>
                <a-button type="link" size="small" class="link-btn" @click="previewLabel"><template #icon><EyeOutlined /></template>预览</a-button>
              </div>
            </a-col>
          </a-row>
        </template>

        <!-- 测试统计 -->
        <a-divider title-placement="start">测试统计</a-divider>
        <div class="stats-grid">
          <div class="stats-row">
            <div class="stats-card">
              <div class="stats-label">测试设备</div>
              <div class="stats-value">{{ testStatistics.testDeviceCount || 0 }} 台</div>
            </div>
            <div class="stats-card">
              <div class="stats-label">通过设备</div>
              <div class="stats-value">{{ testStatistics.passDeviceCount || 0 }} 台</div>
            </div>
            <div class="stats-card">
              <div class="stats-label">设备通过率</div>
              <div class="stats-value">{{ testStatistics.devicePassRate || "0" }}%</div>
            </div>
            <div class="stats-card">
              <div class="stats-label">故障设备</div>
              <div class="stats-value">{{ testStatistics.faultDeviceCount || 0 }} 台</div>
            </div>
            <div class="stats-card">
              <div class="stats-label">设备故障率</div>
              <div class="stats-value">{{ testStatistics.deviceFaultRate || "0" }}%</div>
            </div>
          </div>
          <div class="stats-row">
            <div class="stats-card">
              <div class="stats-label">测试总数</div>
              <div class="stats-value">{{ testStatistics.testCount || 0 }} 次</div>
            </div>
            <div class="stats-card">
              <div class="stats-label">通过次数</div>
              <div class="stats-value">{{ testStatistics.passCount || 0 }} 次</div>
            </div>
            <div class="stats-card">
              <div class="stats-label">通过率</div>
              <div class="stats-value">{{ testStatistics.passRate || "0" }}%</div>
            </div>
            <div class="stats-card">
              <div class="stats-label">故障次数</div>
              <div class="stats-value">{{ testStatistics.faultCount || 0 }} 次</div>
            </div>
            <div class="stats-card">
              <div class="stats-label">故障率</div>
              <div class="stats-value">{{ testStatistics.faultRate || "0" }}%</div>
            </div>
          </div>
        </div>

        <!-- 生产授权码 -->
        <a-divider title-placement="start">生产授权码</a-divider>
        <a-form layout="inline" class="mb-16">
          <a-form-item>
            <a-input v-model:value="searchForm.license" placeholder="请输入License" style="width: 180px" allow-clear
              @press-enter="handleSearch" />
          </a-form-item>
          <a-form-item>
            <a-select v-model:value="searchForm.status" placeholder="请选择生产状态" style="width: 140px"
              :options="statusOptions" />
          </a-form-item>
          <a-form-item>
            <a-button type="primary" @click="handleSearch">
              <template #icon><SearchOutlined /></template>
              查询
            </a-button>
          </a-form-item>
          <a-form-item>
            <a-button class="ml-12" @click="handleReset">
              <template #icon><ReloadOutlined /></template>
              重置
            </a-button>
          </a-form-item>
          <a-form-item>
            <a-button color="green" variant="solid" @click="handleExport">
              <template #icon><DownloadOutlined /></template>
              导出
            </a-button>
          </a-form-item>
        </a-form>
        <a-table :data-source="tableData" :columns="columns" bordered row-key="license" :loading="loading"
          :scroll="{ x: 700 }" :locale="{ emptyText: '暂无数据' }"
          :pagination="tablePagination" @change="handlePageChange">
          <template #bodyCell="{ column, record }">
            <!-- 生产状态 -->
            <template v-if="column.key === 'status'">
              <a-tag :color="getStatusTagType(record.status)">
                {{ getStatusText(record.status) }}
              </a-tag>
            </template>

            <!-- 三方授权 -->
            <template v-else-if="column.key === 'thirdLicense'">
              {{ record.thirdLicense || "——" }}
            </template>

            <!-- 生产时间 -->
            <template v-else-if="column.key === 'produceTime'">
              {{ record.status === 3 ? formatTime(record.produceTime) : "-" }}
            </template>

            <!-- 更新时间 -->
            <template v-else-if="column.key === 'updatedAt'">
              {{ formatTime(record.updatedAt) }}
            </template>
          </template>
        </a-table>
      </div>

      <FirmwareConfig ref="firmwareConfigRef" @close="onCloseFirmwareConfig" :config="currentFirmwareConfig" disabled />
      <a-modal v-model:open="labelPreviewVisible" title="标签预览" :width="800" destroy-on-hidden>
        <a-image :src="labelPreviewUrl" style="width: 100%; max-height: 600px" />
      </a-modal>
    </a-card>
  </hmContainer>
</template>

<script setup>
import { ref, onMounted, computed } from "vue";
import { useRoute } from "vue-router";
import { SearchOutlined, ReloadOutlined, DownloadOutlined, InfoCircleOutlined, EyeOutlined, SettingOutlined } from '@antdv-next/icons'
import { App } from 'antdv-next'
import editHeader from "@/components/editHeader/index.vue";
import FirmwareConfig from "./FirmwareConfig.vue";
import {
  getOrderInfo,
  getProduceOrderTestInfo,
  getProduceOrderLicenseList,
  produceOrderLicenseListExport,
} from "@/api/production/order.js";
import { saveAs } from "@/utils/download.js";
import { getProductDetail } from "@/api/productManage/product";
import { getSystemConfigList } from "@/api/common.js";
import { getLabeltemplateAll } from "@/api/tag.js";
import { formatDateTime } from "@/utils";
import hmContainer from "@/layouts/hmContainer.vue";
import dayjs from "dayjs";

const { message } = App.useApp()
const route = useRoute();
const page = ref(1);
const pageSize = ref(10);
const total = ref(0);
const firmwareConfigRef = ref(null);
const loading = ref(false);
const currentFirmwareConfig = ref(null);

// 工单详情数据
const orderDetail = ref({});
const testStatistics = ref({});
const productDetail = ref({});
const testList = ref([]);
const tableData = ref([]);

// ── 标签预览 ──
const labelPreviewVisible = ref(false);
const labelPreviewUrl = ref("");
const bodyLabelOptions = ref([]);

// 搜索表单数据
const searchForm = ref({
  license: "",
  status: -1,
});

const statusOptions = [
  { label: "全部", value: -1 },
  { label: "待生产", value: 0 },
  { label: "烧录中", value: 1 },
  { label: "烧录失败", value: 2 },
  { label: "烧录成功", value: 3 },
]

const columns = [
  { key: 'license', title: 'License', dataIndex: 'license', width: 180 },
  { key: 'status', title: '生产状态', width: 120 },
  { key: 'thirdLicense', title: '三方授权', width: 120 },
  { key: 'produceTime', title: '生产时间', width: 180 },
  { key: 'updatedAt', title: '更新时间', width: 180 },
]

// 判断是否为非平台产测工单（produceToolType === 2 为非平台产测）
const isPlatformProductionOrder = computed(() => {
  return orderDetail.value.produceToolType === 2;
});

// 生产工具类型文本
const produceToolTypeText = computed(() => {
  const type = orderDetail.value.produceToolType;
  if (type === 1) return "平台产测";
  if (type === 2) return "非平台产测";
  return "-";
});

// 测试项中是否包含"版本号测试"
const PRODUCTION_TEST_ITEM_ID = import.meta.env.VITE_PRODUCTION_TEST_ITEM_ID
const hasVersionTest = computed(() => {
  const items = orderDetail.value.testItems
  if (!items || !Array.isArray(items)) return false
  return items.some(item => String(item) === String(PRODUCTION_TEST_ITEM_ID))
});

// 生产状态文本
function getStatusText(status) {
  const map = { 0: "待生产", 1: "烧录中", 2: "烧录失败", 3: "烧录成功" };
  return map[status] ?? String(status);
}

// 生产状态标签颜色
function getStatusTagType(status) {
  const map = { 0: "default", 1: "warning", 2: "error", 3: "success", 4: "" };
  return map[status] ?? "default";
}

const formatTime = (time) => {
  return time ? dayjs(time * 1000).format("YYYY-MM-DD HH:mm:ss") : "-";
};

function getFileName(url) {
  if (!url) return "--";
  return url.split("/").pop().split("?")[0] || "--";
}

async function loadBodyLabelOptions(companyId) {
  try {
    const res = await getLabeltemplateAll(companyId);
    if (res.code === 0 && res.data) bodyLabelOptions.value = res.data;
  } catch (e) {
    /* ignore */
  }
}

function previewLabel() {
  const templateId = orderDetail.value.otherInfo?.labelTemplateId;
  if (!templateId) {
    message.warning("该工单未配置机身标签");
    return;
  }
  const item = bodyLabelOptions.value.find((i) => i.id === templateId);
  if (!item) {
    message.warning("未找到标签模板");
    return;
  }
  let url = "";
  if (item.content) {
    try {
      const content =
        typeof item.content === "string" ? JSON.parse(item.content) : item.content;
      if (content?.PreviewBase64)
        url = "data:image/png;base64," + content.PreviewBase64;
    } catch (e) {
      /* ignore */
    }
  }
  if (!url && item.url) url = item.url;
  if (!url) {
    message.warning("该标签模板暂无预览图片");
    return;
  }
  labelPreviewUrl.value = url;
  labelPreviewVisible.value = true;
}

// 获取产品详情
async function getProductDetailInfo(productId) {
  try {
    if (!productId) return;
    const result = await getProductDetail(productId);
    if (result.code === 0) {
      productDetail.value = result.data;
    }
  } catch (error) {
    console.error("获取产品详情失败:", error);
  }
}

// 获取工单详情
async function getOrderDetailInfo() {
  try {
    loading.value = true;
    const orderId = route.query.orderId;
    if (!orderId) {
      message.error("工单ID不能为空");
      return;
    }
    const result = await getOrderInfo(orderId);
    if (result.code === 0) {
      orderDetail.value = result.data;
      if (result.data.productId) {
        await getProductDetailInfo(result.data.productId);
      }
      // 平台管理员按工单所属企业加载机身标签选项，供预览使用
      loadBodyLabelOptions(result.data.companyId);
    } else {
      message.error(result.message || "获取工单详情失败");
    }
  } catch (error) {
    console.error("获取工单详情失败:", error);
    message.error("获取工单详情失败");
  } finally {
    loading.value = false;
  }
}

// 获取测试统计信息
async function getTestStatistics() {
  try {
    const orderId = route.query.orderId;
    if (!orderId) return;
    const result = await getProduceOrderTestInfo(orderId);
    if (result.code === 0) {
      testStatistics.value = result.data;
    }
  } catch (error) {
    console.error("获取测试统计失败:", error);
  }
}

// 获取License列表
async function getLicenseList() {
  try {
    const orderId = route.query.orderId;
    if (!orderId) return;
    const params = {
      orderId,
      page: page.value,
      pageSize: pageSize.value,
      license: searchForm.value.license || undefined,
      status: searchForm.value.status,
    };
    const result = await getProduceOrderLicenseList(params);
    if (result.code === 0) {
      tableData.value = result.data.list || [];
      total.value = result.data.page.totalCount || 0;
    }
  } catch (error) {
    console.error("获取License列表失败:", error);
  }
}

// 分页变化回调（a-table @change 首参为 pager 对象）
function handlePageChange(pager) {
  page.value = pager.current;
  pageSize.value = pager.pageSize;
  getLicenseList();
}

// a-table 内置分页（纯配置，翻页事件走 @change）
const tablePagination = computed(() => ({
  current: page.value,
  pageSize: pageSize.value,
  total: total.value,
  showSizeChanger: true,
  pageSizeOptions: ['10', '20', '50'],
  showTotal: (t) => `共${t}条记录`,
}))

function onViewConfig() {
  let config = orderDetail.value.firmwareInfo.firmwareConfig;
  if (typeof config === "string") {
    try {
      currentFirmwareConfig.value = JSON.parse(config);
    } catch {
      currentFirmwareConfig.value = config;
    }
  } else {
    currentFirmwareConfig.value = config;
  }
  firmwareConfigRef.value.open();
}

function onCloseFirmwareConfig() {
  firmwareConfigRef.value.close();
}

function handleSearch() {
  page.value = 1;
  getLicenseList();
}

function handleReset() {
  searchForm.value = {
    license: "",
    status: -1,
  };
  page.value = 1;
  getLicenseList();
}

async function handleExport() {
  try {
    const orderId = route.query.orderId;
    if (!orderId) {
      message.error("工单ID不能为空");
      return;
    }
    const params = {
      orderId,
      license: searchForm.value.license || undefined,
      status: searchForm.value.status,
    };
    const result = await produceOrderLicenseListExport(params);
    if (result) {
      const fileName = `工单License列表_${dayjs().format("YYYYMMDDHHmmss")}.xlsx`;
      saveAs(result, fileName);
      message.success("导出成功");
    } else {
      message.error("导出失败");
    }
  } catch (error) {
    console.error("导出失败:", error);
    message.error("导出失败");
  }
}

async function getTestList() {
  const result = await getSystemConfigList("produce_order_test_item");
  if (result.code === 0) {
    testList.value = result.data;
  }
}

function formatTestList(item) {
  const testItem = testList.value.find((test) => test.value == item);
  return testItem ? testItem.key : item;
}

const handleDownload = (fileUrl) => {
  if (!fileUrl) return;
  window.open(fileUrl, "_blank");
};

// 页面初始化
onMounted(() => {
  getOrderDetailInfo();
  getTestStatistics();
  getLicenseList();
  getTestList();
});
</script>

<style scoped lang="scss">
.order-id-text {
  color: #909399;
  font-size: 14px;
  margin-left: 12px;
}

.section-row {
  margin-bottom: 18px;
}

.info-item {
  margin-bottom: 6px;
  line-height: 1.8;

  .label {
    color: #909399;
    font-size: 13px;
    display: flex;
    align-items: center;
  }

  .value {
    color: #303133;
    font-size: 14px;
    font-weight: 500;
  }
}

.info-label {
  font-size: 14px;
  font-weight: 500;
  color: #303133;
}

.sub-info {
  color: #909399;
  font-size: 13px;
  margin-top: 2px;
}

.ota-info-row {
  display: flex;
  align-items: center;
  margin-top: 16px;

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

// 测试统计卡片网格
.stats-grid {
  margin-bottom: 24px;
}

.stats-row {
  display: flex;
  gap: 16px;
  margin-bottom: 12px;
}

.stats-card {
  flex: 1;
  background: #f7f8fa;
  border-radius: 6px;
  padding: 16px;
  min-width: 0;

  .stats-label {
    color: #909399;
    font-size: 13px;
    margin-bottom: 8px;
  }

  .stats-value {
    color: #303133;
    font-size: 20px;
    font-weight: 600;
  }
}

.link-btn {
  padding: 0;
  height: auto;
}

</style>
