<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { App } from 'antdv-next'
import {
  CheckOutlined,
  CloseOutlined,
  PlusOutlined,
  SearchOutlined,
  ReloadOutlined,
} from '@antdv-next/icons'
import dayjs from 'dayjs'
import {
  enableHelpAppCustom,
  getHelpCenterApps,
  restoreHelpAppFollow,
} from '@/api/customer/csHelpCenter.js'
import { useAppStore } from '@/stores/app.js'
import HelpContentManager from './components/HelpContentManager.vue'

const { message, modal } = App.useApp()
const appStore = useAppStore()
const isPlatform = computed(() => appStore.isPlatform)

const activeTab = ref(isPlatform.value ? 'general' : 'app')
const topTabs = [
  { key: 'general', label: '通用 FAQ' },
  { key: 'app', label: '指定 APP FAQ' },
  { key: 'status', label: 'APP 配置状态' },
]

const apps = ref([])
const appsLoading = ref(false)
const selectedAppCode = ref('')

const appStatusText = (row) => {
  if (!row || row.mode !== 'custom') return '跟随通用'
  if (!row.faqOnline) return '自定义中 · 暂无已上架 FAQ'
  return '自定义中'
}
function appStatusColor(row) {
  if (!row || row.mode !== 'custom') return 'default'
  if (!row.faqOnline) return 'warning'
  return 'blue'
}
const appSelectOptions = computed(() =>
  apps.value.map(a => ({ value: a.appCode, label: `${a.appName}（${appStatusText(a)}）` })),
)
const selectedApp = computed(() => apps.value.find(a => a.appCode === selectedAppCode.value) || null)

function formatTs(ts) {
  return ts ? dayjs.unix(Number(ts)).format('YYYY-MM-DD HH:mm:ss') : '-'
}

async function fetchApps() {
  appsLoading.value = true
  try {
    const res = await getHelpCenterApps()
    if (!res || res.code !== 0) {
      message.error(res?.msg || '应用列表加载失败')
      return
    }
    apps.value = res.data?.list || []
    if (!selectedAppCode.value || !apps.value.some(a => a.appCode === selectedAppCode.value)) {
      selectedAppCode.value = apps.value[0]?.appCode || ''
    }
  } finally {
    appsLoading.value = false
  }
}

function onAppChange() {
  // 切换应用时由 HelpContentManager 监听 props 自动重新加载
}

/* ---------------- 开启自定义 ---------------- */
const enableOpen = ref(false)
const enableSaving = ref(false)
const enableTargetCode = ref('')
const enableCopyDefault = ref(true)
const enableSource = ref('preserve')
const enableTarget = computed(() => apps.value.find(a => a.appCode === enableTargetCode.value) || null)

function openEnableCustom(row) {
  if (!row) return
  enableTargetCode.value = row.appCode
  enableSource.value = row.hasPreserved ? 'preserve' : 'preserve'
  enableCopyDefault.value = true
  enableOpen.value = true
}
function closeEnable() {
  if (enableSaving.value) return
  enableOpen.value = false
}
async function submitEnableCustom() {
  const target = enableTarget.value
  if (!target) return
  let option
  if (target.hasPreserved) {
    option = enableSource.value === 'overwrite' ? 'overwrite' : 'preserve'
  } else {
    option = enableCopyDefault.value ? 'copy' : 'blank'
  }
  if (option === 'overwrite') {
    modal.confirm({
      title: '确定用通用 FAQ 覆盖原有专属内容吗？',
      content: '覆盖后原专属内容将被替换且不可恢复。',
      okText: '确定覆盖',
      okButtonProps: { danger: true },
      cancelText: '取消',
      onOk: () => doEnableCustom(target.appCode, option),
    })
    return
  }
  await doEnableCustom(target.appCode, option)
}
async function doEnableCustom(appCode, option) {
  enableSaving.value = true
  try {
    const res = await enableHelpAppCustom({ appCode, option })
    if (!res || res.code !== 0) {
      message.error(res?.msg || '操作失败，请稍后重试')
      return
    }
    const copied = option === 'copy'
    message.success(copied ? '已开启自定义 FAQ，已复制通用 FAQ 内容' : '已开启自定义 FAQ')
    enableOpen.value = false
    activeTab.value = 'app'
    selectedAppCode.value = appCode
    await fetchApps()
  } finally {
    enableSaving.value = false
  }
}

/* ---------------- 恢复跟随通用 ---------------- */
const restoreOpen = ref(false)
const restoreSaving = ref(false)
const restoreTargetCode = ref('')
const restoreTarget = computed(() => apps.value.find(a => a.appCode === restoreTargetCode.value) || null)

function openRestoreFollow(row) {
  if (!row) return
  restoreTargetCode.value = row.appCode
  restoreOpen.value = true
}
function closeRestore() {
  if (restoreSaving.value) return
  restoreOpen.value = false
}
async function submitRestoreFollow() {
  const target = restoreTarget.value
  if (!target) return
  restoreSaving.value = true
  try {
    const res = await restoreHelpAppFollow({ appCode: target.appCode })
    if (!res || res.code !== 0) {
      message.error(res?.msg || '操作失败，请稍后重试')
      return
    }
    message.success('已恢复跟随通用 FAQ')
    restoreOpen.value = false
    await fetchApps()
  } finally {
    restoreSaving.value = false
  }
}

/* ---------------- APP 配置状态 ---------------- */
const statusFilters = reactive({ keyword: '', status: 'all' })
const statusOptions = [
  { value: 'all', label: '全部状态' },
  { value: 'follow', label: '跟随通用' },
  { value: 'custom', label: '自定义中' },
]
const statusPage = ref(1)
const statusPageSize = ref(20)
const filteredApps = computed(() => {
  const kw = statusFilters.keyword.trim().toLowerCase()
  return apps.value.filter(a => {
    if (statusFilters.status === 'follow' && a.mode !== 'follow') return false
    if (statusFilters.status === 'custom' && a.mode !== 'custom') return false
    if (kw) {
      const text = `${a.appName} ${a.appCode} ${a.companyName || ''}`.toLowerCase()
      if (!text.includes(kw)) return false
    }
    return true
  })
})
const pagedApps = computed(() => {
  const start = (statusPage.value - 1) * statusPageSize.value
  return filteredApps.value.slice(start, start + statusPageSize.value)
})
const statusPagination = computed(() => ({
  current: statusPage.value,
  pageSize: statusPageSize.value,
  total: filteredApps.value.length,
  showSizeChanger: true,
  pageSizeOptions: ['10', '20', '50'],
  showTotal: t => `共 ${t} 条`,
}))
function handleStatusTableChange(pag) {
  if (!pag) return
  statusPage.value = pag.current || 1
  statusPageSize.value = pag.pageSize || 20
}
function applyStatusFilters() {
  statusPage.value = 1
}
function resetStatusFilters() {
  statusFilters.keyword = ''
  statusFilters.status = 'all'
  statusPage.value = 1
}
const statusColumns = [
  { title: 'APP 名称', key: 'appName', width: 190 },
  { title: '所属企业', key: 'companyName', width: 190, ellipsis: true },
  { title: '当前状态', key: 'status', width: 190 },
  { title: '专属 FAQ', key: 'faqCount', width: 140, align: 'center' },
  { title: '更新时间', key: 'updatedAt', width: 170 },
  { title: '操作', key: 'action', width: 220, fixed: 'right' },
]
function goAppConfig(row) {
  selectedAppCode.value = row.appCode
  activeTab.value = 'app'
}
function goGeneral() {
  activeTab.value = 'general'
}

onMounted(fetchApps)
</script>

<template>
  <hmContainer>
    <a-card>
      <div class="hc-head">
        <div>
          <h2 class="hc-title">帮助中心 / FAQ 管理</h2>
          <div class="hc-sub">维护 APP「帮助与反馈」页展示的 FAQ 内容；通用 FAQ 为默认内容，未开启自定义的 APP 默认使用通用 FAQ。</div>
        </div>
      </div>

      <a-tabs v-model:active-key="activeTab">
        <a-tab-pane v-for="tab in topTabs" :key="tab.key" :tab="tab.label" />
      </a-tabs>

      <a-spin :spinning="appsLoading">
        <!-- 通用 FAQ -->
        <div v-if="activeTab === 'general'">
          <a-alert
            type="info"
            show-icon
            class="mb-12"
            message="通用 FAQ 为默认内容，未开启自定义的 APP 将展示通用 FAQ；修改后 APP 下次拉取生效。"
          />
          <HelpContentManager
            v-if="activeTab === 'general'"
            scope-type="general"
            :editable="isPlatform"
            @changed="fetchApps"
          />
        </div>

        <!-- 指定 APP FAQ -->
        <div v-else-if="activeTab === 'app'">
          <div class="range-bar">
            <span class="range-label">配置范围：</span>
            <a-select
              v-model:value="selectedAppCode"
              show-search
              option-filter-prop="label"
              :options="appSelectOptions"
              placeholder="请选择 APP"
              style="width: 320px"
              @change="onAppChange"
            />
            <template v-if="selectedApp">
              <a-tag :color="appStatusColor(selectedApp)">{{ appStatusText(selectedApp) }}</a-tag>
              <span v-if="selectedApp.mode === 'custom'" class="text-12 text-gray-400">
                已上架 {{ selectedApp.faqOnline }}/{{ selectedApp.faqTotal }} 条
              </span>
              <div class="flex-1" />
              <a-button v-if="selectedApp.mode !== 'custom'" type="primary" @click="openEnableCustom(selectedApp)">
                <template #icon><PlusOutlined /></template>
                开启自定义
              </a-button>
              <a-button v-else @click="openRestoreFollow(selectedApp)">恢复跟随通用</a-button>
            </template>
          </div>

          <a-empty v-if="!appsLoading && !selectedApp" description="暂无可配置的应用" />

          <template v-else-if="selectedApp">
            <!-- 跟随通用视图 -->
            <a-card v-if="selectedApp.mode !== 'custom'" :styles="{ body: { padding: '28px 24px' } }" class="follow-card">
              <div class="follow-title">该 APP 当前跟随通用 FAQ</div>
              <div class="follow-desc">APP 端将展示通用 FAQ 内容，通用 FAQ 的更新会同步到该 APP。如该 APP 需要单独维护 FAQ 内容，可开启自定义（整体替代通用内容）。</div>
              <a-space :size="10">
                <a-button type="primary" @click="openEnableCustom(selectedApp)">
                  <template #icon><PlusOutlined /></template>
                  开启自定义
                </a-button>
                <a-button @click="goGeneral">查看通用 FAQ</a-button>
              </a-space>
            </a-card>

            <!-- 自定义视图 -->
            <template v-else>
              <a-alert
                v-if="selectedApp.faqOnline === 0"
                type="warning"
                show-icon
                class="mb-12"
                message="当前专属 FAQ 暂无已上架内容，APP 端将展示 FAQ 空态（不会回退通用 FAQ）。"
                description="当前 APP 使用专属 FAQ（整体替代通用内容）；通用 FAQ 的更新不会同步到此 APP。"
              />
              <a-alert
                v-else
                type="info"
                show-icon
                class="mb-12"
                message="当前 APP 使用专属 FAQ（整体替代通用内容）；通用 FAQ 的更新不会同步到此 APP。"
              />
              <HelpContentManager
                :key="'app-' + selectedAppCode"
                scope-type="app"
                :app-code="selectedAppCode"
                :app-name="selectedApp.appName"
                editable
                @changed="fetchApps"
              />
            </template>
          </template>
        </div>

        <!-- APP 配置状态 -->
        <div v-else>
          <div class="filter-bar">
            <a-input
              v-model:value="statusFilters.keyword"
              placeholder="搜索 APP 名称 / 应用标识 / 企业"
              allow-clear
              style="width: 260px"
              @press-enter="applyStatusFilters"
            />
            <a-select v-model:value="statusFilters.status" :options="statusOptions" style="width: 150px" />
            <a-button type="primary" @click="applyStatusFilters">
              <template #icon><SearchOutlined /></template>
              查询
            </a-button>
            <a-button @click="resetStatusFilters">
              <template #icon><ReloadOutlined /></template>
              重置
            </a-button>
          </div>
          <a-table
            :columns="statusColumns"
            :data-source="pagedApps"
            :pagination="statusPagination"
            row-key="appCode"
            bordered
            size="small"
            :scroll="{ x: 1050 }"
            @change="handleStatusTableChange"
          >
            <template #bodyCell="{ column, record }">
              <template v-if="column.key === 'appName'">
                <div class="font-500">{{ record.appName }}</div>
                <div class="text-12 text-gray-400">{{ record.appCode }}</div>
              </template>
              <template v-else-if="column.key === 'companyName'">
                {{ record.companyName || '-' }}
              </template>
              <template v-else-if="column.key === 'status'">
                <a-tag :color="appStatusColor(record)">{{ appStatusText(record) }}</a-tag>
              </template>
              <template v-else-if="column.key === 'faqCount'">
                <span v-if="record.mode === 'custom'">已上架 {{ record.faqOnline }}/{{ record.faqTotal }}</span>
                <span v-else class="text-gray-400">—</span>
              </template>
              <template v-else-if="column.key === 'updatedAt'">
                {{ formatTs(record.updatedAt) }}
              </template>
              <template v-else-if="column.key === 'action'">
                <a-space :size="0" wrap>
                  <a-button type="link" size="small" @click="goAppConfig(record)">进入配置</a-button>
                  <a-button v-if="record.mode !== 'custom'" type="link" size="small" @click="openEnableCustom(record)">
                    开启自定义
                  </a-button>
                  <a-button v-else type="link" size="small" @click="openRestoreFollow(record)">恢复跟随通用</a-button>
                </a-space>
              </template>
            </template>
            <template #emptyText>
              <a-empty description="暂无应用数据" />
            </template>
          </a-table>
        </div>
      </a-spin>
    </a-card>

    <!-- 开启自定义弹窗 -->
    <a-modal
      :open="enableOpen"
      title="开启自定义 FAQ"
      :width="560"
      :mask-closable="false"
      :footer="null"
      @cancel="closeEnable"
    >
      <div v-if="enableTarget">
        <div class="modal-app">目标应用：<b>{{ enableTarget.appName }}</b>（{{ enableTarget.appCode }}）</div>
        <a-alert
          type="info"
          show-icon
          class="mb-12"
          message="开启后，该 APP 将使用专属 FAQ（整体替代通用内容），APP 端不再展示通用 FAQ；通用 FAQ 的更新不会同步到此 APP。"
        />
        <!-- 首次开启 -->
        <template v-if="!enableTarget.hasPreserved">
          <div class="opt-block">
            <a-checkbox v-model:checked="enableCopyDefault">复制通用 FAQ 内容到该 APP</a-checkbox>
            <div class="opt-desc">
              <template v-if="enableCopyDefault">
                将复制当前通用 FAQ 的分类、FAQ、常见问题与多语言内容作为初始内容，之后可自由修改。
              </template>
              <template v-else>
                从空白开始配置，开启后 APP 端在配置内容前将展示 FAQ 空态。
              </template>
            </div>
          </div>
        </template>
        <!-- 存在保留的专属内容 -->
        <template v-else>
          <div class="opt-block">
            <a-radio-group v-model:value="enableSource" class="opt-radio-group">
              <a-radio value="preserve">保留原有专属 FAQ 内容</a-radio>
              <div class="opt-desc">恢复之前保留的专属内容，开启后可继续修改（默认）。</div>
              <a-radio value="overwrite" class="mt-8">用当前通用 FAQ 内容覆盖</a-radio>
              <div class="opt-desc warn">将用通用 FAQ 替换原有专属内容，此操作会覆盖原有内容，需二次确认。</div>
            </a-radio-group>
          </div>
        </template>
      </div>
      <div class="dialog-footer">
        <a-space>
          <a-button :disabled="enableSaving" @click="closeEnable">
            <template #icon><CloseOutlined /></template>
            取消
          </a-button>
          <a-button type="primary" :loading="enableSaving" @click="submitEnableCustom">
            <template #icon><CheckOutlined /></template>
            确认开启
          </a-button>
        </a-space>
      </div>
    </a-modal>

    <!-- 恢复跟随通用确认弹窗 -->
    <a-modal
      :open="restoreOpen"
      title="恢复跟随通用 FAQ"
      :width="500"
      :mask-closable="false"
      :footer="null"
      @cancel="closeRestore"
    >
      <div v-if="restoreTarget">
        <div class="modal-app">目标应用：<b>{{ restoreTarget.appName }}</b>（{{ restoreTarget.appCode }}）</div>
        <a-alert
          type="warning"
          show-icon
          message="恢复后，该 APP 将返回通用 FAQ 内容；当前专属 FAQ 会保留但不生效，再次开启自定义时可选择恢复，不会丢失。"
        />
      </div>
      <div class="dialog-footer">
        <a-space>
          <a-button :disabled="restoreSaving" @click="closeRestore">
            <template #icon><CloseOutlined /></template>
            取消
          </a-button>
          <a-button type="primary" :loading="restoreSaving" @click="submitRestoreFollow">
            <template #icon><CheckOutlined /></template>
            确认恢复
          </a-button>
        </a-space>
      </div>
    </a-modal>
  </hmContainer>
</template>

<style scoped>
.hc-head {
  margin-bottom: 8px;
}
.hc-title {
  margin: 0 0 4px;
  font-size: 18px;
  font-weight: 600;
}
.hc-sub {
  color: #8c8c8c;
  font-size: 12px;
}
.range-bar {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
  margin-bottom: 14px;
}
.range-label {
  font-size: 13px;
  color: #555;
}
.flex-1 {
  flex: 1;
}
.follow-card {
  margin-top: 4px;
}
.follow-title {
  font-size: 15px;
  font-weight: 600;
  margin-bottom: 8px;
}
.follow-desc {
  color: #666;
  font-size: 13px;
  line-height: 20px;
  margin-bottom: 16px;
  max-width: 720px;
}
.filter-bar {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 12px;
}
.modal-app {
  font-size: 13px;
  color: #555;
  margin-bottom: 10px;
}
.opt-block {
  margin-top: 4px;
}
.opt-desc {
  margin-top: 4px;
  font-size: 12px;
  line-height: 18px;
  color: #8c8c8c;
}
.opt-desc.warn {
  color: #d46b08;
}
.opt-radio-group {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
}
.dialog-footer {
  display: flex;
  justify-content: flex-end;
  padding-top: 16px;
}
.mt-8 {
  margin-top: 8px;
}
.mb-12 {
  margin-bottom: 12px;
}
</style>
