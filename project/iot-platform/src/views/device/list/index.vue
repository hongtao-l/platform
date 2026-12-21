<template>
  <HmContainer>
    <a-card class="mb-12">
      <a-alert type="info" class="mb-24 mt-24" show-icon title="设备列表页数据可能会存在一定的数据同步延迟，如需查看设备精准信息，请前往设备详细中查看！" />
      <!-- <h2 class="mb-24">设备明细</h2> -->
      <div class="flex">
        <a-card class="stat-card mr-24" hoverable>
          <a-select class="mb-24" style="width: 100%" placeholder="请选择节点" v-model:value="form.region" @change="handleRegionChange" :options="regionOptions" />
        </a-card>
        <a-card class="stat-card" hoverable>
          <div class="stat-content">
            <div class="stat-number">{{ statisticsValue[0] }}</div>
            <div class="stat-label">设备总数</div>
          </div>
        </a-card>
        <a-card class="stat-card ml-24 mr-24" hoverable>
          <div class="stat-content">
            <div class="stat-number success">{{ statisticsValue[1] }}</div>
            <div class="stat-label">已被绑定</div>
          </div>
        </a-card>
        <a-card class="stat-card" hoverable>
          <div class="stat-content">
            <div class="stat-number warning">{{ statisticsValue[2] }}</div>
            <div class="stat-label">昨日在线设备</div>
          </div>
        </a-card>
      </div>
    </a-card>
    <a-card>
      <SearchVue @search="searchAPI" ref="searchRef" v-model="form" />
    </a-card>
    <a-card class="mt-12">
      <a-table :data-source="tableData" :loading="loading" :columns="columns" row-key="license" bordered size="middle"
        :scroll="{ x: scrollX }" :pagination="tablePagination" @change="handlePageChange">
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'firmware'">
            <div class="product-info">
              <div class="product-name">{{ record.firmwareName }}</div>
              <div class="product-model">{{ record.firmwareVersion }}</div>
            </div>
          </template>
          <template v-else-if="column.key === 'company'">
            <div class="product-info">
              <div class="product-name">{{ record.companyName }}</div>
              <div class="product-model">{{ record.companyId }}</div>
            </div>
          </template>
          <template v-else-if="column.key === 'product'">
            <div v-if="record.productId || record.productName" class="product-info">
              <div class="product-name">{{ record.productName }}</div>
              <div class="product-model">{{ record.productId }}</div>
            </div>
            <span v-else class="text-gray-400">-</span>
          </template>
          <template v-else-if="column.key === 'solution'">
            <template v-if="record.solutionProductId">
              <div class="product-name">{{ record.solutionProductName }}</div>
              <div class="product-model">{{ record.solutionProductId }}</div>
            </template>
            <span v-else class="text-gray-400">-</span>
          </template>
          <template v-else-if="column.key === 'sourceCompany'">
            <template v-if="record.belongType === 2">
              <span v-if="record.sourceCompanyName && record.sourceCompanyName !== '已注销'">
                {{ record.sourceCompanyName }}（{{ record.sourceCompanyId }}）
              </span>
              <span v-else class="text-gray-400">企业已注销</span>
            </template>
            <span v-else class="text-gray-400">—</span>
          </template>
          <template v-else-if="column.key === 'isUserBind'">
            <a-tag v-if="record.isUserBind === 1" color="success">已绑定</a-tag>
            <a-tag v-else color="red">未绑定</a-tag>
          </template>
          <template v-else-if="column.key === 'action'">
            <a-button type="link" size="small" @click="toDetali(record)">
              <template #icon><EyeOutlined /></template>
              查看详情
            </a-button>
          </template>
        </template>
      </a-table>
    </a-card>
  </HmContainer>

</template>

<script setup>
import { getRegionList } from "@/api/common";
import { useAppStore } from "@/stores/app";
import { EyeOutlined } from "@antdv-next/icons";

import { useTransition } from "@vueuse/core";
import dayjs from "dayjs";
import { computed, ref, shallowRef } from "vue";
import {
  getMyDeviceList,
  getMyDeviceStatistics as getMyDeviceStatisticsAPI,
} from "@/api/device/myDevice.js";
const page = ref(1);
const pageSize = ref(10);
const total = ref(0);
const loading = ref(false);
const searchRef = ref();
const regionList = ref([]);
const region = ref();
const app = useAppStore();

// 分页配置（纯配置，翻页事件绑定在 a-table 的 @change 上）
const tablePagination = computed(() => ({
  current: page.value,
  pageSize: pageSize.value,
  total: total.value,
  showSizeChanger: true,
  showTotal: (t) => `共${t}条记录`,
}));

const form = ref({
  idType: "1",
  idValue: "",
  productId: "",
  isUserBind: undefined,
  firmwareVersion: "",
  region: "",
  belongType: 0,
  companyId: "",
  bindUserType: "phone",
  bindUserValue: "",
});
const regionOptions = computed(() => [
  { label: "全部节点", value: 0 },
  ...regionList.value.map((item) => ({ label: item.name, value: item.region })),
]);
// 列宽统一用 width：本项目有 fixed 列时为 fixed 布局，最小宽度写法会塌缩
const columns = computed(() => [
  { key: 'license', title: 'License', dataIndex: 'license', width: 200 },
  { key: 'did', title: '设备ID', dataIndex: 'did', width: 200 },
  { key: 'firmware', title: '固件版本号', width: 180 },
  ...(app.isPlatform ? [{ key: 'company', title: '所属企业', width: 220 }] : []),
  { key: 'product', title: '整机产品', width: 200 },
  { key: 'solution', title: '方案产品', width: 200 },
  { key: 'sourceCompany', title: '来源企业', width: 180 },
  { key: 'isUserBind', title: '用户绑定', width: 110 },
  { key: 'userEmail', title: '用户邮箱', dataIndex: 'userEmail', width: 200 },
  { key: 'userPhone', title: '用户手机号', dataIndex: 'userPhone', width: 150 },
  { key: 'appName', title: '绑定APP', dataIndex: 'appName', width: 160 },
  { key: 'action', title: '操作', width: 140, fixed: 'right' },
])
// 表格总宽取各列宽之和作为 :scroll.x —— 超出容器即出现横向滚动条；
// 有 fixed 列时必须同时配 scroll.x，否则固定列错位
const scrollX = computed(() => columns.value.reduce((total, col) => total + (col.width || 0), 0))
async function init() {
  const result = await getRegionList(app.companyId);
  if (result.code === 0) {
    regionList.value = result.data;
    form.value.region = 0; // 默认选中「全部节点」
    getMyDeviceStatistics();
    searchRef.value.search();
  }
}
init();

const getList = async () => {
  try {
    loading.value = true;
    const params = JSON.parse(JSON.stringify(form.value));
    // 删除临时字段
    if (params.idType === "1") {
      params.license = params.idValue;
    } else {
      params.did = params.idValue;
    }
    delete params.idValue;
    delete params.idType;
    // 绑定用户：下拉选中项决定写入邮箱还是手机号
    if (params.bindUserValue) {
      if (params.bindUserType === "email") {
        params.userEmail = params.bindUserValue;
      } else {
        params.userPhone = params.bindUserValue;
      }
    }
    delete params.bindUserValue;
    delete params.bindUserType;
    const result = await getMyDeviceList({
      page: page.value,
      pageSize: pageSize.value,
      bindType: 1,
      ...params,
    });
    if (result.code === 0) {
      tableData.value = result.data.list;
      total.value = result.data.page.totalCount;
    }
  } catch (e) {
    console.log(e);
  } finally {
    loading.value = false;
  }
};
const router = useRouter();
const toDetali = (row) => {
  router.push({ path: "/device/info", query: { license: row.license } });
};

// 分页变化回调（script 中定义，避免模板内联 .value 写入解包后的值）
function handlePageChange(pager) {
  page.value = pager.current;
  pageSize.value = pager.pageSize;
  getList();
}
const tableData = ref([]);
import SearchVue from "./search.vue";
import { useRouter } from "vue-router";
import HmContainer from "@/layouts/hmContainer.vue";
const searchAPI = () => {
  // 搜索/重置后必须回到第 1 页：否则会带着旧页码请求，
  // 筛选后结果不足该页时接口返回空，而分页条已回落到第 1 页，用户看到空白
  page.value = 1;
  getList();
};

const statisticsData = shallowRef([0, 0, 0]);
const statistics = useTransition(statisticsData, {
  duration: 500,
});
const statisticsValue = computed((e) => {
  return statistics.value.map((e) => parseInt(`${e}`));
});
async function getMyDeviceStatistics() {
  const res = await getMyDeviceStatisticsAPI({
    region: form.value.region,
  });
  if (res.code === 0) {
    statisticsData.value = [
      res.data.totalCount,
      res.data.bindUserCount,
      res.data.onlineCount,
    ];
  }
}

const handleRegionChange = () => {
  // 切换节点同属筛选变更，同样回到第 1 页（与搜索一致，否则同样会带旧页码请求）
  page.value = 1;
  getMyDeviceStatistics();
  getList();
};
</script>

<style scoped>
.product-info {
  display: flex;
  flex-direction: column;

  .product-name {
    font-size: 14px;
    color: #000;
  }

  .product-model {
    font-size: 12px;
    color: #999;
  }
}

.stat-card {
  min-width: 120px;
  text-align: center;
  transition: all 0.3s ease;
  flex: 1;
}

.stat-card:hover {
  transform: translateY(-2px);
}

.stat-content {
  padding: 8px;
}

.stat-number {
  font-size: 24px;
  font-weight: bold;
  color: #409eff;
  margin-bottom: 4px;
}

.stat-number.success {
  color: #67c23a;
}

.stat-number.warning {
  color: #e6a23c;
}

.stat-label {
  font-size: 14px;
  color: #606266;
}
</style>
