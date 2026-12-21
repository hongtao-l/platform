<template>
  <HmContainer hide-title>
    <a-card>
      <div class="detail-header">
        <editHeader title="设备详情" />
        <div class="query-bar">
          <a-space-compact>
            <a-select v-model:value="queryType" class="query-type" :options="queryTypeOptions" />
            <a-input v-model:value="queryValue" :placeholder="queryType === 'license' ? '请输入License' : '请输入设备ID'"
                      class="query-input" @press-enter="handleQuery" allow-clear />
            <a-button type="primary" @click="handleQuery" :loading="loading">
              <template #icon><SearchOutlined /></template>
              查询
            </a-button>
          </a-space-compact>
        </div>
      </div>

      <!-- 未匹配状态 -->
      <a-result v-if="notFound" status="404" :title="`未找到该设备`"
                 :sub-title="`未找到 ${notFoundValue}`">
        <template #extra>
          <a-button type="primary" @click="resetQuery">
            <template #icon><ReloadOutlined /></template>
            重新查询
          </a-button>
        </template>
      </a-result>

      <!-- Tab 栏始终展示（未匹配时隐藏） -->
      <a-tabs v-if="!notFound" v-model:active-key="activeTab" :key="currentLicense" destroy-on-hidden :items="tabItems">
        <template #contentRender="{ item }">
          <deviceInfoView v-if="item.key === 'deviceInfo'" :deviceData="deviceData" :regionList="regionList" :saasList="saasList" :saasLoading="saasLoading" :loading="loading" />
          <deviceConfigView v-else-if="item.key === 'deviceConfig'" />
          <devicePackageView v-else-if="item.key === 'devicePackage'" />
          <deviceFlowCardView v-else-if="item.key === 'deviceFlowCard'" />
          <deviceOta v-else-if="item.key === 'deviceOta'" :license="currentLicense" />
          <template v-else-if="item.key === 'deviceBind'">
            <userAdd />
            <deviceOnline :license="currentLicense" />
          </template>
        </template>
      </a-tabs>

    </a-card>
  </HmContainer>
</template>

<script setup>
import { ref } from 'vue';
import { SearchOutlined, ReloadOutlined } from '@antdv-next/icons';
import { useRoute, useRouter } from 'vue-router';
import HmContainer from '@/layouts/hmContainer.vue';
import editHeader from '@/components/editHeader/index.vue';
import deviceInfoView from './components/deviceInfo.vue';
import deviceConfigView from './components/deviceConfig.vue';
import devicePackageView from './components/devicePackage.vue';
import deviceFlowCardView from './components/deviceFlowCard.vue';
import deviceOta from './components/deviceOta.vue';
import userAdd from './components/userAdd.vue';
import deviceOnline from './components/deviceOnline.vue';
import { getDeviceInfo, getDeviceSaaSBinding } from '@/api/device/deviceInfo';
import { getRegionList } from '@/api/common';
import { useAppStore } from '@/stores/app';

const app = useAppStore();
const activeTab = ref('deviceInfo');
const route = useRoute();
const router = useRouter();

const queryType = ref('license');
const queryValue = ref('');
const currentLicense = ref('');
const loading = ref(true);
const notFound = ref(false);
const notFoundValue = ref('');
const deviceLoaded = ref(false);
const deviceData = ref(null);
const saasList = ref([]);
const saasLoading = ref(false);
const regionList = ref([]);

const queryTypeOptions = [
  { label: 'License', value: 'license' },
  { label: '设备ID', value: 'did' },
]

const tabItems = [
  { key: 'deviceInfo', label: '设备信息' },
  { key: 'deviceConfig', label: '设备配置' },
  { key: 'devicePackage', label: '设备套餐' },
  { key: 'deviceFlowCard', label: '4G流量' },
  { key: 'deviceOta', label: '固件OTA' },
  { key: 'deviceBind', label: '设备记录' },
]

async function init() {
  const result = await getRegionList(app.companyId);
  if (result.code === 0) {
    regionList.value = result.data;
  }
  const routeLicense = route.query.license || route.query.did;
  if (routeLicense) {
    queryType.value = route.query.license ? 'license' : 'did';
    queryValue.value = routeLicense;
    await handleQuery();
  } else {
    loading.value = false;
  }
}
init();

async function handleQuery() {
  const val = queryValue.value.trim();
  if (!val) return;

  router.replace({ query: { [queryType.value]: val } });

  loading.value = true;
  notFound.value = false;

  try {
    const res = await getDeviceInfo(val);
    if (res.code === 0) {
      deviceData.value = res.data;
      currentLicense.value = res.data.license;
      deviceLoaded.value = true;
      notFound.value = false;
      fetchSaaSBinding();
    } else {
      showNotFound(val);
    }
  } catch {
    showNotFound(val);
  } finally {
    loading.value = false;
  }
}

async function fetchSaaSBinding() {
  saasLoading.value = true;
  try {
    const res = await getDeviceSaaSBinding(currentLicense.value);
    if (res.code === 0) {
      saasList.value = res.data.saasList || [];
    }
  } catch {
    saasList.value = [];
  } finally {
    saasLoading.value = false;
  }
}

function showNotFound(val) {
  notFound.value = true;
  notFoundValue.value = val;
  deviceLoaded.value = false;
  deviceData.value = null;
}

function resetQuery() {
  notFound.value = false;
  deviceLoaded.value = false;
  deviceData.value = null;
  queryValue.value = '';
}
</script>

<style scoped>
.detail-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16px;
}

.query-bar {
  display: flex;
  align-items: center;
  flex-shrink: 0;
}

.query-type {
  width: 110px;
}

.query-input {
  width: 280px;
}
</style>
