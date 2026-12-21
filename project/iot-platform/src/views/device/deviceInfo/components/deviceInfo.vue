<template>
  <!-- 加载中 -->
  <template v-if="loading || !deviceData">
    <a-row :gutter="20">
      <a-col :span="11">
        <a-card class="mb-16"><a-skeleton :paragraph="{ rows: 5 }" active /></a-card>
        <SaaSBindingCard :saasList="[]" :loading="true" />
        <a-card class="mb-20"><a-skeleton :paragraph="{ rows: 2 }" active /></a-card>
      </a-col>
      <a-col :span="13">
        <a-card><a-skeleton :paragraph="{ rows: 10 }" active /></a-card>
      </a-col>
    </a-row>
  </template>

  <!-- 内容 -->
  <template v-else>
    <a-row :gutter="20">
      <!-- ========== 左栏 Col(11) ========== -->
      <a-col :span="11">
        <!-- ① 基础信息卡片 -->
        <a-card class="mb-16" title="设备基础信息">
          <a-descriptions :column="1" size="middle" :items="baseInfoItems">
            <template #contentRender="{ item }">
              <template v-if="item.key === 'license'">
                <span>{{ deviceData.license || "-" }}</span>
                <a-button v-if="deviceData.license" type="link" size="small" class="ml-6"
                  @click="copyText(deviceData.license)"><template #icon><CopyOutlined /></template>复制</a-button>
              </template>
              <template v-else-if="item.key === 'saasDid'">
                <span>{{ dynamicData.saasDid || "-" }}</span>
                <a-button v-if="dynamicData.saasDid" type="link" size="small" class="ml-6"
                  @click="copyText(dynamicData.saasDid)"><template #icon><CopyOutlined /></template>复制</a-button>
              </template>
              <template v-else-if="item.key === 'productName'">
                <span>{{ deviceData.productName || "-" }}</span>
                <a-button v-if="deviceData.productName" type="link" size="small" class="ml-6"
                  @click="copyText(deviceData.productName)">
                  <template #icon><CopyOutlined /></template>
                  复制
                </a-button>
              </template>
              <template v-else-if="item.key === 'company'">
                <span>{{ deviceData.companyName || "-" }}</span>
                <span class="company-id">({{ deviceData.companyId || "-" }})</span>
              </template>
              <template v-else>
                <span>{{ item.content }}</span>
              </template>
            </template>
          </a-descriptions>
        </a-card>

        <!-- ② 绑定SaaS节点卡片 -->
        <SaaSBindingCard :saasList="saasList" :loading="saasLoading" />

        <!-- ③ 归属用户信息 -->
        <a-card class="mb-20 user-info-card" variant="borderless">
          <template #title>
            <div class="card-header">
              <span class="header-bar" style="background: #722ed1;"></span>
              归属用户信息
            </div>
          </template>
          <template v-if="userInfo">
            <a-descriptions :column="2" size="middle" :items="userInfoItems" />
          </template>
          <a-empty v-else description="暂无用户绑定信息" />
        </a-card>
      </a-col>

      <!-- ========== 右栏 Col(13) ========== -->
      <a-col :span="13">
        <a-card class="device-status-card" variant="borderless">
          <template #title>
            <div class="card-header">
              <span class="header-bar" style="background: #52c41a;"></span>
              当前状态
            </div>
          </template>

          <!-- 组1：设备状态 -->
          <div class="status-group">
            <div class="group-title" style="color: #1890ff;">设备状态</div>
            <a-descriptions :column="2" size="small" :items="deviceStatusItems">
              <template #contentRender="{ item }">
                <template v-if="item.key === 'online'">
                  <span class="status-dot" :class="getStatusClass(dynamicData.onlineStatus)"></span>
                  {{ getStatusText(dynamicData.onlineStatus) }}
                </template>
                <template v-else>
                  <span>{{ item.content }}</span>
                </template>
              </template>
            </a-descriptions>
          </div>

          <!-- 定时录像 -->
          <div class="status-group">
            <div class="group-title" style="color: #722ed1;">定时录像</div>
            <div v-for="(item, key) in dynamicData.struTimePolicy" :key="key" class="time-policy-item">
              <template v-if="item">
                时间段{{ key.replace('T', '') }}: {{ formatSecondsToTime(item.StartTime) }}~{{ formatSecondsToTime(item.EndTime) }}
                <a-tag :color="item.OpenFlag ? 'success' : 'default'" class="ml-8">
                  {{ item.OpenFlag ? '开启' : '关闭' }}
                </a-tag>
              </template>
            </div>
            <div v-if="!hasTimePolicy" class="time-policy-empty">用户/设备未配置</div>
          </div>

          <!-- 组2：激活与绑定 —— 公版SaaS -->
          <div class="status-group">
            <div class="group-title" style="color: #52c41a;">激活与绑定 —— 公版SaaS</div>
            <a-descriptions :column="2" size="small" :items="bindStatusItems">
              <template #contentRender="{ item }">
                <template v-if="item.key === 'activeStatus'">
                  <a-tag :color="dynamicData.activeStatus === 1 ? 'success' : 'default'">
                    {{ dynamicData.activeStatus === 1 ? '已激活' : '未激活' }}
                  </a-tag>
                </template>
                <template v-else-if="item.key === 'bindStatus'">
                  <a-tag :color="dynamicData.bindStatus === 1 ? 'success' : 'default'">
                    {{ dynamicData.bindStatus === 1 ? '已被绑定' : '未绑定' }}
                  </a-tag>
                </template>
                <template v-else>
                  <span>{{ item.content }}</span>
                </template>
              </template>
            </a-descriptions>
          </div>

          <!-- 组3：时间信息 -->
          <div class="status-group">
            <div class="group-title" style="color: #fa8c16;">时间信息</div>
            <a-descriptions :column="2" size="small" :items="timeInfoItems" />
          </div>

          <!-- 固件版本 -->
          <div class="firmware-block">
            <div class="firmware-label">固件版本</div>
            <div class="firmware-version">{{ dynamicData.firmwareVersion || '—' }}</div>
          </div>
        </a-card>
      </a-col>
    </a-row>
  </template>
</template>

<script setup>
import { computed } from "vue";
import { App } from "antdv-next";
import { CopyOutlined } from '@antdv-next/icons';
import dayjs from "dayjs";
import { useAppStore } from "@/stores/app";
import { useClipboard } from '@vueuse/core';
import SaaSBindingCard from './SaaSBindingCard.vue';

const app = useAppStore();
const { message } = App.useApp()
const { copy: clipboardCopy } = useClipboard();

const props = defineProps({
  loading: {
    type: Boolean,
    default: false,
  },
  deviceData: {
    type: Object,
    default: null,
  },
  regionList: {
    type: Array,
    default: () => [],
  },
  saasLoading: {
    type: Boolean,
    default: false,
  },
  saasList: {
    type: Array,
    default: () => [],
  },
});

const dynamicData = computed(() => props.deviceData?.dynamicData || {});
const userInfo = computed(() => props.deviceData?.userInfo || null);

const baseInfoItems = computed(() => [
  { key: 'license', label: 'License' },
  { key: 'saasDid', label: '设备id' },
  { key: 'productName', label: '产品信息' },
  { key: 'network', label: '联网方式', content: dynamicData.value.networkInfo || "-" },
  { key: 'area', label: '首次绑定区域', content: dynamicData.value.bindArea || "-" },
  { key: 'ownRegion', label: '设备归属域', content: dynamicData.value.regionStr || "-" },
  { key: 'ipLocation', label: '设备联网IP所在地', content: [dynamicData.value.CountryCode, dynamicData.value.ProvinceCode].filter(Boolean).join('-') || "-" },
  { key: 'order', label: '生产工单', content: props.deviceData?.produceOrderName || "-" },
  ...(app.isPlatform ? [{ key: 'company', label: '生产企业' }] : []),
]);

const userInfoItems = computed(() => [
  { key: 'account', label: '用户账号', content: userInfo.value?.email || userInfo.value?.phone || '—' },
  { key: 'loginArea', label: '登录地区', content: userInfo.value?.loginArea || '—' },
  { key: 'ownerId', label: '用户UID', content: dynamicData.value.OwnerID || '—' },
]);

const deviceStatusItems = computed(() => [
  { key: 'online', label: '在线状态' },
  { key: 'tf', label: 'TF卡', content: dynamicData.value.hasTFCard ? '存在' : '不存在' },
  { key: 'battery', label: '当前电量', content: dynamicData.value.currentBattery != null ? dynamicData.value.currentBattery + '%' : '—' },
  { key: 'lastCharge', label: '最后充电时间', content: formatTime(dynamicData.value.lastChargeTime) },
]);

const bindStatusItems = computed(() => [
  { key: 'activeStatus', label: '激活状态' },
  { key: 'activeTime', label: '激活时间', content: formatTime(dynamicData.value.activeTime) },
  { key: 'bindStatus', label: '绑定状态' },
  { key: 'firstBind', label: '首次绑定', content: formatTime(dynamicData.value.firstBindTime) },
  { key: 'lastBind', label: '最后绑定', content: formatTime(dynamicData.value.lastBindTime) },
]);

const timeInfoItems = computed(() => [
  { key: 'createdAt', label: '创建时间', content: formatTime(props.deviceData?.createdAt) },
  { key: 'produceTime', label: '生产时间', content: props.deviceData?.produceTime > 10000 ? formatTime(props.deviceData?.produceTime) : '—' },
  { key: 'lastOnline', label: '最后上线', content: formatTime(dynamicData.value.lastOnlineTime) },
  { key: 'lastOffline', label: '最后离线', content: formatTime(dynamicData.value.lastOfflineTime) },
]);

const hasTimePolicy = computed(() => {
  const policy = dynamicData.value?.struTimePolicy;
  if (!policy || typeof policy !== "object") return false;
  return Object.values(policy).some((v) => v != null);
});

function formatSecondsToTime(seconds) {
  if (seconds == null) return "--:--";
  return dayjs().startOf("day").add(seconds, "second").format("HH:mm");
}

function copyText(text) {
  clipboardCopy(text);
  message.success("已复制到剪贴板");
}

function getStatusClass(status) {
  if (status === 1) return "online";
  if (status === 2) return "offline";
  if (status === 3) return "sleep";
  return "";
}

function getStatusText(status) {
  if (status === 1) return "在线";
  if (status === 2) return "离线";
  if (status === 3) return "休眠";
  return "离线";
}

function formatTime(timestamp) {
  if (!timestamp) return "—";
  return dayjs(timestamp * 1000).format("YYYY-MM-DD HH:mm:ss");
}
</script>

<style scoped>
.card-header {
  display: flex;
  align-items: center;
  font-weight: 600;
  font-size: 14px;
}

.header-bar {
  display: inline-block;
  width: 4px;
  height: 16px;
  border-radius: 2px;
  margin-right: 8px;
  flex-shrink: 0;
}

.status-group {
  background: #fafafa;
  padding: 12px;
  margin-bottom: 12px;
  border-radius: 6px;
}

.group-title {
  font-weight: 600;
  margin-bottom: 8px;
  font-size: 13px;
}

.firmware-block {
  background: #e6f7ff;
  padding: 12px;
  text-align: center;
  border-radius: 4px;
  margin-top: 16px;
}

.firmware-label {
  color: #8c8c8c;
  font-size: 12px;
}

.firmware-version {
  font-size: 20px;
  font-weight: bold;
  color: #1890ff;
  margin-top: 4px;
}

.status-dot {
  display: inline-block;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  margin-right: 6px;
}

.company-id {
  color: #999;
  font-size: 12px;
  margin-left: 2px;
}

.status-dot.online { background-color: #67c23a; }
.status-dot.offline { background-color: #f56c6c; }
.status-dot.sleep { background-color: #e6a23c; }

.time-policy-item {
  margin-bottom: 4px;
  font-size: 13px;
  color: #333;
}

.time-policy-empty {
  font-size: 12px;
  color: #999;
}

.device-status-card {
  border-radius: 8px;
}

.user-info-card {
  border-radius: 8px;
}
</style>
