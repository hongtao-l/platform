<template>
  <div class="device-package">
    <template v-if="packageLoading">
      <a-row :gutter="16"><a-col :xs="24" :md="12"><a-card class="mb-14" variant="borderless"><a-skeleton :paragraph="{ rows: 4 }" active /></a-card></a-col></a-row>
    </template>

    <a-result v-else-if="loadError" status="error" title="套餐信息加载失败" :sub-title="loadError">
      <template #extra><a-button type="primary" @click="loadAll"><template #icon><ReloadOutlined /></template>重新加载</a-button></template>
    </a-result>

    <template v-else>
      <!-- ═══ 套餐列表 ═══ -->
      <section class="package-section">
        <div class="section-header">
          <h3 class="section-title">📦 套餐服务</h3>
          <span class="section-count" v-if="allPackages.length">{{ allPackages.length }} 个套餐</span>
        </div>

        <template v-if="allPackages.length">
          <a-row :gutter="16">
            <a-col v-for="pkg in allPackages" :key="pkg.PackageName + pkg.StartTime" :xs="24" :md="12" class="mb-12">
              <a-card variant="borderless" class="package-card">
                <div class="package-header">
                  <div class="package-name-row">
                    <PlayCircleOutlined class="package-icon" />
                    <span class="package-name">{{ getPackageDisplayName(pkg) }}</span>
                  </div>
                  <a-tag :color="getStatusColor(pkg.Status)" :class="['status-tag', getStatusClass(pkg.Status)]">
                    {{ getStatusText(pkg.Status) }}
                  </a-tag>
                </div>

                <div class="package-time-cards">
                  <div class="time-card">
                    <span class="time-card-label">服务时长</span>
                    <span class="time-card-value">{{ formatDuration(pkg.Duration) }}</span>
                    <span class="time-card-sub">{{ fmtTime(pkg.StartTime) || '--' }} ~ {{ fmtTime(pkg.ExpireTime) ||
                      '--' }}</span>
                  </div>
                  <div class="time-card">
                    <span class="time-card-label">开通时间</span>
                    <span class="time-card-value">{{ fmtTime(pkg.StartTime) || '--' }}</span>
                    <span class="time-card-sub">--</span>
                  </div>
                  <div :class="['time-card', getStatusClass(pkg.Status)]">
                    <span class="time-card-label">过期时间</span>
                    <span class="time-card-value">{{ fmtTime(pkg.ExpireTime) || '--' }}</span>
                    <span class="time-card-sub" v-if="pkg.RemainingDays != null">{{ pkg.Status === '2' ? '剩余 ' +
                      pkg.RemainingDays + ' 天' : '尚未生效' }}</span>
                    <span class="time-card-sub" v-else>--</span>
                  </div>
                </div>

                <a-divider class="package-divider" />

                <div class="package-config">
                  <span class="config-label">{{ pkg.Status === '2' ? '当前生效配置' : '待生效配置' }}</span>
                  <div class="config-grid">
                    <div class="config-item">
                      <span class="config-item-label">录制模式</span>
                      <span class="config-item-value">{{ getRecordTypeText(pkg.RecordType) }}</span>
                    </div>
                    <div class="config-item">
                      <span class="config-item-label">存储天数</span>
                      <span class="config-item-value">{{ pkg.LoopDays }} 天</span>
                    </div>
                    <div class="config-item">
                      <span class="config-item-label">录制码流</span>
                      <span class="config-item-value">{{ getStreamTypeText(pkg.StreamID) }}</span>
                    </div>
                  </div>
                </div>
              </a-card>
            </a-col>
          </a-row>
        </template>

        <a-empty v-else description="暂无生效中或待生效的套餐" />
      </section>

    </template>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import dayjs from 'dayjs'
import { PlayCircleOutlined, ReloadOutlined } from '@antdv-next/icons'
import { getDeviceConfig } from '@/api/device/deviceShadow.js'
import { getAlgorithmList } from '@/api/productManage/product.js'

const route = useRoute()
const license = computed(() => route.query.license || route.query.did || '')

const packageLoading = ref(true)
const loadError = ref('')
const cloudStorage = ref([])
// serviceId: serviceName 映射（进入页面默认请求算法列表构建）
const serviceNameMap = ref({})
const allPackages = computed(() => {
  const list = [...cloudStorage.value]
  list.sort((a, b) => {
    if (a.Status === '2' && b.Status !== '2') return -1
    if (a.Status !== '2' && b.Status === '2') return 1
    return 0
  })
  return list
})

async function loadAll() {
  packageLoading.value = true; loadError.value = ''
  if (!license.value) { loadError.value = '缺少License'; packageLoading.value = false; return }
  try {
    const res = await getDeviceConfig(license.value)
    if (res.code === 0) {
      const pkgs = (res.data.data || res.data)?.DevicePackage
      cloudStorage.value = pkgs?.CloudStorage || []
    } else { loadError.value = res.message || res.msg || '失败' }
  } catch (e) { loadError.value = e.message || '网络错误' }
  finally { packageLoading.value = false }
}

// 进入页面默认请求算法列表，构建 serviceId: serviceName 映射
async function loadAlgorithmList() {
  try {
    const res = await getAlgorithmList()
    if (res.code === 0) {
      const map = {}
      // 后端返回 AlgorithmVo[] 数组，每个算法元素内嵌 serviceList
      const algorithmList = res.data ?? []
        ; (Array.isArray(algorithmList) ? algorithmList : []).forEach(algo => {
          const services = algo?.serviceList || []
          services.forEach(item => {
            if (item && item.serviceId != null && item.serviceName) {
              map[String(item.serviceId)] = item.serviceName
            }
          })
        })
      serviceNameMap.value = map
    }
  } catch (e) {
    // 算法列表加载失败不阻塞套餐展示，映射为空时走兜底
    serviceNameMap.value = {}
  }
}

// 套餐名称封装：满足条件时通过 serviceId 映射算法名，未匹配兜底返回 PackageName
function getPackageDisplayName(pkg) {
  if (!pkg) return '--'
  // == 1 兼容数字 1 与字符串 "1"（PaaS 透传字段类型不确定，http.go 中 OpenFlag 类字段为字符串）
  const condition = pkg.DefaultOpenFlag == 1
    || !isNaN(parseInt(pkg.PackageName))
    || String(pkg.PackageID ?? '').length <= 11
  if (condition) {
    const name = serviceNameMap.value[String(pkg.PackageName ?? '')]
    if (name) return name
  }
  return pkg.PackageName || '--'
}

function fmtTime(t) { if (!t) return '--'; return dayjs(t).format('YYYY-MM-DD') }
function getStatusColor(status) {
  return status === '2' ? 'success' : 'default'
}

function getStatusClass(status) {
  return status === '2' ? 'status-active' : 'status-pending'
}

function getStatusText(status) {
  return status === '2' ? '生效中' : '待生效'
}

function formatDuration(duration) {
  const days = parseInt(duration)
  if (isNaN(days)) return '--'
  return days + '天'
}

function getRecordTypeText(recordType) {
  const map = { 1: '全天', 2: '事件' }
  return map[recordType] || '--'
}

function getStreamTypeText(streamID) {
  const map = {
    "0": "主码流",
    "1": "子码流",
    "2": "次码流"
  }
  return map[streamID] || '--'
}

onMounted(() => {
  loadAlgorithmList()
  loadAll()
})
</script>

<style scoped>
.device-package {
  min-height: 200px;
}

.section-header {
  display: flex;
  align-items: baseline;
  gap: 8px;
  margin-bottom: 16px;
}

.section-title {
  font-size: 16px;
  font-weight: 600;
  color: #303133;
  margin: 0;
}

.section-count {
  font-size: 12px;
  color: #909399;
}

.package-section {
  margin-bottom: 8px;
}

.package-card {
  margin-bottom: 14px;
  transition: transform 0.2s ease;
  background: #fff;
  border-radius: 10px;
  border: 1px solid #e8eaed;
}

.package-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 6px 20px rgba(0, 0, 0, .06);
}

.package-card :deep(.ant-card-body) {
  padding: 16px 20px;
}

.package-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16px;
}

.package-name-row {
  display: flex;
  align-items: center;
  gap: 8px;
}

.package-icon {
  color: #409eff;
  font-size: 16px;
}

.package-name {
  font-size: 16px;
  font-weight: 600;
  color: #303133;
}

.status-tag {
  font-size: 12px;
  padding: 2px 8px;
  border-radius: 4px;
}

.status-active {
  background: #f0f9eb;
  color: #67c23a;
  border-color: #e1f3d8;
}

.status-pending {
  background: #ecf5ff;
  color: #409eff;
  border-color: #dbeafe;
}

.package-time-cards {
  display: flex;
  gap: 12px;
  margin-bottom: 16px;
}

.time-card {
  flex: 1;
  background: #f5f7fa;
  border-radius: 8px;
  padding: 12px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
}

.time-card.status-active {
  background: #f0f9eb;
}

.time-card.status-pending {
  background: #ecf5ff;
}

.time-card-label {
  font-size: 12px;
  color: #909399;
}

.time-card-value {
  font-size: 18px;
  font-weight: 600;
  color: #303133;
}

.time-card-sub {
  font-size: 12px;
  color: #909399;
}

.package-divider {
  margin: 0 0 16px 0;
}

.package-config {
  margin-top: 4px;
}

.config-label {
  font-size: 12px;
  color: #909399;
  display: block;
  margin-bottom: 12px;
}

.config-grid {
  display: flex;
  gap: 24px;
}

.config-item {
  flex: 1;
}

.config-item-label {
  font-size: 12px;
  color: #909399;
  display: block;
  margin-bottom: 4px;
}

.config-item-value {
  font-size: 14px;
  font-weight: 500;
  color: #303133;
}

.flow-section {
  margin-top: 28px;
}

.flow-value {
  font-weight: 600;
  color: #409eff;
}
</style>
