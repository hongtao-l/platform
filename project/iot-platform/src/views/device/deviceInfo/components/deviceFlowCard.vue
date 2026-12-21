<template>
  <div class="device-flow-card">
    <!-- 加载中 -->
    <template v-if="loading">
      <a-card variant="borderless"><a-skeleton :paragraph="{ rows: 4 }" active /></a-card>
    </template>

    <!-- 加载失败 -->
    <a-result v-else-if="loadError" status="error" title="4G卡信息加载失败" :sub-title="loadError">
      <template #extra><a-button type="primary" @click="loadData">
        <template #icon><ReloadOutlined /></template>
        重新加载
      </a-button></template>
    </a-result>

    <!-- 有数据 -->
    <template v-else-if="hasFlow4G">
      <a-card variant="borderless">
        <a-descriptions :column="2" bordered size="small" :items="descriptionsItems">
          <template #contentRender="{ item }">
            <template v-if="item.key === 'cardNo'">
              <span>{{ flow4G.SIMCard || '--' }}</span>
            </template>
            <template v-else-if="item.key === 'cardType'">
              <a-tag color="default">{{ flow4G.PlatCard == '1' ? '平台卡' : '外部卡' }}</a-tag>
            </template>
            <template v-else-if="item.key === 'cardStatus'">
              <a-tag :color="flow4G.Status == '0' ? 'success' : 'red'">
                {{ flow4G.Status == '0' ? '正常' : '停用' }}
              </a-tag>
            </template>
            <template v-else-if="item.key === 'totalFlow'">
              {{ (flow4G.Total || 0) == '0' && (flow4G.Remain || 0) == '0' ? '无流量' : fmtBytes(flow4G.Total) }}
            </template>
            <template v-else-if="item.key === 'remainFlow'">
              {{ (flow4G.Total || 0) == '0' && (flow4G.Remain || 0) == '0' ? '无流量' : fmtBytes(flow4G.Remain) }}
            </template>
            <template v-else-if="item.key === 'expireDate'">
              {{ flow4G.ExpireDate || '--' }}
            </template>
            <template v-else-if="item.key === 'buyFlag'">
              <a-tag :color="flow4G.BuyFlag == '1' ? 'success' : 'default'">
                {{ flow4G.BuyFlag == '1' ? '已购买' : '未购买' }}
              </a-tag>
            </template>
          </template>
        </a-descriptions>
      </a-card>
    </template>

    <!-- 无数据 -->
    <a-empty v-else description="暂无4G卡信息" />
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import { useRoute } from 'vue-router';
import { getDeviceConfig } from '@/api/device/deviceShadow.js';
import { ReloadOutlined } from '@antdv-next/icons';

const route = useRoute();
const license = computed(() => route.query.license || route.query.did || '');

const loading = ref(true);
const loadError = ref('');
const flow4G = ref(null);

const hasFlow4G = computed(() => {
  const f = flow4G.value;
  if (!f) return false;
  if (typeof f === 'object' && Object.keys(f).length === 0) return false;
  return true;
});

const descriptionsItems = [
  { key: 'cardNo', label: '卡号' },
  { key: 'cardType', label: '卡类型' },
  { key: 'cardStatus', label: '卡状态' },
  { key: 'totalFlow', label: '总流量' },
  { key: 'remainFlow', label: '剩余流量' },
  { key: 'expireDate', label: '到期时间' },
  { key: 'buyFlag', label: '购买状态' },
];

function fmtBytes(val) {
  if (val == null || val === '') return '--';
  const kb = Number(val);
  if (isNaN(kb)) return '--';
  if (kb >= 1048576) return (kb / 1048576).toFixed(2) + ' GB';
  if (kb >= 1024) return (kb / 1024).toFixed(1) + ' MB';
  return kb.toFixed(0) + ' KB';
}

async function loadData() {
  loading.value = true;
  loadError.value = '';
  if (!license.value) {
    loadError.value = '缺少参数';
    loading.value = false;
    return;
  }
  try {
    const res = await getDeviceConfig(license.value);
    if (res.code === 0) {
      const pkgs = (res.data.data || res.data)?.DevicePackage;
      flow4G.value = pkgs?.Flow4G || null;
    } else {
      loadError.value = res.message || res.msg || '请求失败';
    }
  } catch (e) {
    loadError.value = e.message || '网络错误';
  } finally {
    loading.value = false;
  }
}

onMounted(loadData);
</script>
