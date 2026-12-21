<template>
    <hmContainer hide-title>
        <a-space vertical style="width: 100%">
            <!-- 查询表单 -->
            <a-card :loading="pageLoading">
                <editHeader title="覆盖设备明细" />
                <a-descriptions :items="summaryItems" :column="4" class="mt-24 ota-summary-descriptions">
                    <template #contentRender="{ item }">
                        <template v-if="item.key === 'firmware'">
                            <b>{{ upgradeInfo.firmwareName ? `${upgradeInfo.firmwareName} / ${upgradeInfo.firmwareVersion}` : (upgradeInfo.firmwareVersion || "-") }}</b>
                        </template>
                        <template v-else-if="item.key === 'firmwareVersionType'">
                            <template v-if="firmwareOTA.upgradeFirmwareVersionType === 0">
                                不限版本（任意版本均可升级）
                            </template>
                            <template v-if="firmwareOTA.upgradeFirmwareVersionType === 1">
                                <a-button type="link" size="small" @click="otaDialogsRef.openFirmwareVersionDialog()">
                                    <template #icon><EyeOutlined /></template>
                                    查看
                                </a-button>
                            </template>
                            <template v-else>-</template>
                        </template>
                        <template v-else-if="item.key === 'upgradeType'">
                            <span>{{ upgradeTypeText }}</span>
                            <template v-if="halfHourPoints.length">
                                <br />
                                <span class="text-12 color-#909399">推送时间点：</span>
                                <a-tag v-for="(point, idx) in halfHourPoints" :key="idx" color="red" class="ml-4">{{ point }}</a-tag>
                            </template>
                        </template>
                        <template v-else-if="item.key === 'upgradeScope'">
                            <template v-if="firmwareOTA.upgradeScopeType === 1">全部设备</template>
                            <template v-else-if="firmwareOTA.upgradeScopeType === 2">
                                <a-button type="link" size="small" @click="otaDialogsRef.openRegionDialog()"><template #icon><EyeOutlined /></template>查看区域</a-button>
                            </template>
                            <template v-else-if="firmwareOTA.upgradeScopeType === 3">
                                <a-button type="link" size="small" @click="otaDialogsRef.openDeviceDialog()"><template #icon><EyeOutlined /></template>查看设备</a-button>
                            </template>
                            <template v-else>-</template>
                        </template>
                        <template v-else-if="item.key === 'content'">
                            <multilingual v-model="upgradeContentLanguages" buttonText="查看" disabled />
                        </template>
                        <template v-else>
                            {{ item.content }}
                        </template>
                    </template>
                </a-descriptions>

                <OtaDetailDialogs ref="otaDialogsRef" :firmwareOTA="firmwareOTA" :firmwareName="upgradeInfo.firmwareName" :taskId="route.query.id" />

                <a-form :model="searchForm" ref="formRef" layout="inline">
                    <a-form-item name="license">
                        <a-input v-model:value="searchForm.license" placeholder="请输入License" allow-clear
                            style="width: 200px;" />
                    </a-form-item>
                    <a-form-item name="status">
                        <a-select v-model:value="searchForm.status" placeholder="请选择升级状态" allow-clear
                            style="width: 160px;" :options="statusOptions" />
                    </a-form-item>
                    <a-form-item name="reportTime">
                        <a-range-picker :placeholder="['上报开始时间', '上报结束时间']" v-model:value="searchForm.reportTime" value-format="X" show-time
                            :format="'YYYY-MM-DD HH:mm:ss'" style="width: 360px;" />
                    </a-form-item>
                    <a-form-item>
                        <a-button type="primary" @click="handleSearch">
                            <template #icon><SearchOutlined /></template>
                            查询
                        </a-button>
                        <a-button class="ml-12" @click="handleReset">
                            <template #icon><ReloadOutlined /></template>
                            重置
                        </a-button>
                    </a-form-item>
                </a-form>
            </a-card>

            <!-- 数据表格 -->
            <a-card>
                <a-alert v-if="showFindingTip" class="mb-12" type="warning" show-icon :closable="false"
                    title="固件查找设备中，请等待～" />
                <a-table :data-source="tableData" :columns="columns" bordered :loading="loading"
                    row-key="license" :pagination="tablePagination" @change="handlePageChange"
                    :scroll="{ x: 1100 }">
                    <template #bodyCell="{ column, record, index }">
                        <template v-if="column.key === 'index'">
                            {{ (page - 1) * pageSize + index + 1 }}
                        </template>
                        <template v-else-if="column.key === 'license'">
                            {{ record.license }}
                        </template>
                        <template v-else-if="column.key === 'status'">
                            <a-tag v-if="record.status == '1'" color="green">升级成功</a-tag>
                            <a-tag v-else-if="record.status == '2'" color="default">已推送</a-tag>
                            <a-tag v-else-if="record.status == '3'" color="red">升级失败</a-tag>
                            <a-tag v-else color="default">待发布</a-tag>
                        </template>
                        <template v-else-if="column.key === 'pushCount'">
                            {{ record.pushCount }}
                        </template>
                        <template v-else-if="column.key === 'failedCount'">
                            {{ record.failedCount }}
                        </template>
                        <template v-else-if="column.key === 'updatedAt'">
                            {{ formatterTime(record.updatedAt) }}
                        </template>
                        <template v-else-if="column.key === 'action'">
                            <a-button type="link" size="small" @click="handleView(record)">
                                <template #icon><EyeOutlined /></template>
                                查看详情
                            </a-button>
                        </template>
                    </template>
                </a-table>
            </a-card>
        </a-space>

        <!-- 设备升级详情抽屉 -->
        <a-drawer v-model:open="drawerVisible" title="设备升级详情" size="50%" destroy-on-hidden>
            <div class="drawer-content">
                <!-- License 信息 -->
                <div class="license-info">
                    <span class="label">License：</span>
                    <span class="value">{{ currentDevice.license || '-' }}</span>
                </div>

                <!-- 升级记录表格 -->
                <a-table :data-source="detailTableData" :columns="detailColumns" bordered class="mt-16"
                    row-key="createdAt" :pagination="detailTablePagination" @change="handleDetailPageChange">
                    <template #bodyCell="{ column, record, index }">
                        <template v-if="column.key === 'index'">
                            {{ (detailPage - 1) * detailPageSize + index + 1 }}
                        </template>
                        <template v-else-if="column.key === 'status'">
                            <a-tag v-if="record.status == '1'" color="green">升级成功</a-tag>
                            <a-tag v-else-if="record.status == '2'" color="default">已推送</a-tag>
                            <a-tag v-else-if="record.status == '3'" color="red">升级失败</a-tag>
                        </template>
                        <template v-else-if="column.key === 'desc'">
                            {{ record.desc || '-' }}
                        </template>
                        <template v-else-if="column.key === 'createdAt'">
                            {{ formatterTime(record.createdAt) }}
                        </template>
                    </template>
                </a-table>
            </div>
        </a-drawer>
    </hmContainer>
</template>

<script setup>
import { getDeviceUpgradeList, getDeviceUpgradeStatistics, getFirmwareUpgradeAPI, getFirmwareUpgradeDetailAPI } from '@/api/device/firmwareOta.js'
import { ref, reactive, onMounted, computed, nextTick } from 'vue'
import { useRoute } from 'vue-router'
import { getRegionList } from '@/api/common.js'
import { useAppStore } from '@/stores/app'
import editHeader from "@/components/editHeader/index.vue"
import multilingual from "@/components/multilingual/index.vue"
import { SearchOutlined, ReloadOutlined, EyeOutlined } from '@antdv-next/icons'
import dayjs from 'dayjs'
import { upgradeTypeMap } from './enmu.js'
import { getHalfHourPoints } from '@/utils/ota.js'
import OtaDetailDialogs from './components/OtaDetailDialogs.vue'

const route = useRoute()

// 页面加载状态
const pageLoading = ref(true)
const loading = ref(false)

// 表单引用
const formRef = ref(null)

// 升级信息
const upgradeInfo = ref({})

// OTA详情信息
const firmwareOTA = ref({})
const regionList = ref([])
const app = useAppStore()

// 弹窗组件引用
const otaDialogsRef = ref(null)

// 计算属性 - 处理升级方式显示
const upgradeTypeText = computed(() => {
    const type = firmwareOTA.value.upgradeType
    if (!type) return '-'
    let text = upgradeTypeMap[type] || '-'
    if (type === 1) {
        text += firmwareOTA.value.isForcedUpgrade === 1 ? '-强制' : '-非强制'
    }
    if (type === 2 && firmwareOTA.value.upgradeStartTime && firmwareOTA.value.upgradeEndTime) {
        text += ` (${firmwareOTA.value.upgradeStartTime} - ${firmwareOTA.value.upgradeEndTime})`
    }
    return text
})

// 静默升级：计算所有半点推送时间
const halfHourPoints = computed(() => {
    if (firmwareOTA.value.upgradeType !== 2) return []
    return getHalfHourPoints(
        firmwareOTA.value.upgradeStartTime,
        firmwareOTA.value.upgradeEndTime
    )
})

// 计算属性 - 处理升级内容多语言对象
const upgradeContentLanguages = computed(() => {
    if (!firmwareOTA.value.descLanguage) return {};
    try {
        return JSON.parse(firmwareOTA.value.descLanguage);
    } catch {
        return {};
    }
});

// 搜索表单
const searchForm = reactive({
    license: '',
    status: '0',
    reportTime: []
})

// 升级状态下拉
const statusOptions = [
    { label: '全部', value: '0' },
    { label: '升级成功', value: '1' },
    { label: '已推送', value: '2' },
    { label: '升级失败', value: '3' },
]

// 描述信息 items（每行 span 总和必须 === column=4，否则 antd 报警告）
const summaryItems = computed(() => [
    { key: 'firmware', label: '固件名称' },
    { key: 'createdAt', label: '任务创建时间', content: (firmwareOTA.value.createdAt || upgradeInfo.value.createdAt) ? dayjs.utc(firmwareOTA.value.createdAt || upgradeInfo.value.createdAt).local().format('YYYY-MM-DD HH:mm:ss') : '-' },
    { key: 'firmwareVersionType', label: '基于固件版本' },
    { key: 'productName', label: '产品名称', content: upgradeInfo.value.productName || "-" },
    { key: 'productId', label: '产品Id', content: upgradeInfo.value.productId || '-' },
    { key: 'upgradeType', label: '升级方式', span: 2 },
    { key: 'upgradeScope', label: '待升级设备' },
    { key: 'content', label: '升级内容', span: 4 },
])

// 表格数据
const tableData = ref([])

// 明细列表为空（加载完成后）时提示固件仍在查找设备
const showFindingTip = computed(() => !loading.value && tableData.value.length === 0)

const page = ref(1)
const pageSize = ref(10)
const total = ref(0)

// 列表表格分页配置（纯配置，翻页事件绑定在 a-table 的 @change 上）
const tablePagination = computed(() => ({
    current: page.value,
    pageSize: pageSize.value,
    total: total.value,
    showSizeChanger: true,
    showTotal: (t) => `共${t}条记录`,
}))

// 列表表格列定义
const columns = [
    { key: 'index', title: '序号', width: 60, align: 'center' },
    { key: 'license', title: 'License', width: 180, ellipsis: true },
    { key: 'status', title: '最新状态', width: 120, align: 'center' },
    { key: 'pushCount', title: '推送次数', width: 120 },
    { key: 'failedCount', title: '升级失败次数', width: 140 },
    { key: 'updatedAt', title: '更新时间', width: 180 },
    { key: 'action', title: '操作', width: 100, fixed: 'right' },
]

// 抽屉相关
const drawerVisible = ref(false)
const currentDevice = ref({})
const detailTableData = ref([])
const detailPage = ref(1)
const detailPageSize = ref(10)
const detailTotal = ref(0)

// 抽屉内明细表格分页配置（纯配置，翻页事件绑定在 a-table 的 @change 上）
const detailTablePagination = computed(() => ({
    current: detailPage.value,
    pageSize: detailPageSize.value,
    total: detailTotal.value,
    showSizeChanger: true,
    showTotal: (t) => `共${t}条记录`,
}))

// 抽屉内明细表格列定义
const detailColumns = [
    { key: 'index', title: '序号', width: 60, align: 'center' },
    { key: 'status', title: '升级状态', width: 120, align: 'center' },
    { key: 'desc', title: '升级失败原因', ellipsis: true },
    { key: 'createdAt', title: '触发时间(UTC)', width: 180, align: 'center' },
]

// 初始化页面数据
async function initPageData() {
    pageLoading.value = true
    try {
        // 根据路由参数获取升级任务信息
        const taskId = route.query.id || route.params.id
        if (!taskId) return;

        // 并行获取统计数据和OTA详情
        const statisticsPromise = getDeviceUpgradeStatistics(taskId).then(result => {
            if (result.code === 0 && result.data) {
                upgradeInfo.value = result.data;
            }
        });

        const otaPromise = getFirmwareUpgradeAPI(taskId).then(async result => {
            if (result.code === 0 && result.data) {
                firmwareOTA.value = result.data;
                // 如果 regionName 不存在但 region 存在，则匹配地区名称
                if (!firmwareOTA.value.regionName && firmwareOTA.value.region) {
                    await loadRegionName();
                }
            }
        });

        await Promise.all([statisticsPromise, otaPromise]);
    } catch (error) {
        console.error('初始化页面数据失败啦:', error)
    } finally {
        pageLoading.value = false
    }
}

// 获取升级明细列表
async function getUpgradeDetailList() {
    loading.value = true
    try {
        const params = {
            id: route.query.id || route.params.id,
            license: searchForm.license,
            status: searchForm.status,
            startTime: searchForm.reportTime?.[0],
            endTime: searchForm.reportTime?.[1],
            page: page.value,
            pageSize: pageSize.value
        }
        const result = await getDeviceUpgradeList(params)
        if (result.code === 0 && result.data) {
            tableData.value = result.data.list
            total.value = result.data.page.totalCount
        }

    } catch (error) {
        console.error('获取升级明细列表失败:', error)
    } finally {
        loading.value = false
    }
}

// 搜索
function handleSearch() {
    page.value = 1
    getUpgradeDetailList()
}

// 重置
function handleReset() {
    searchForm.license = ''
    searchForm.status = ''
    searchForm.reportTime = []
    page.value = 1
    getUpgradeDetailList()
}

// 分页变化回调（在 script 中定义，避免模板内联 .value 写入解包后的值）
function handlePageChange(pager) {
    page.value = pager.current
    pageSize.value = pager.pageSize
    getUpgradeDetailList()
}

function handleDetailPageChange(pager) {
    detailPage.value = pager.current
    detailPageSize.value = pager.pageSize
    getDeviceDetailList()
}
function formatterTime(time) {
    return time ? dayjs.unix(time).format('YYYY-MM-DD HH:mm:ss') : '-'
}

// 查看设备详情
function handleView(row) {
    currentDevice.value = row
    drawerVisible.value = true
    detailPage.value = 1
    nextTick(() => {
        getDeviceDetailList()
    })
}

// 获取地区列表并匹配地区名称
async function loadRegionName() {
    try {
        if (regionList.value.length === 0) {
            const result = await getRegionList(app.companyId);
            if (result.code === 0 && result.data) {
                regionList.value = result.data;
            }
        }
        // 递归查找匹配的地区名称
        const findRegionName = (list, regionCode) => {
            for (const item of list) {
                if (item.region === regionCode) {
                    return item.name;
                }
                if (item.children && item.children.length > 0) {
                    const found = findRegionName(item.children, regionCode);
                    if (found) return found;
                }
            }
            return null;
        };
        const regionName = findRegionName(regionList.value, firmwareOTA.value.region);
        if (regionName) {
            firmwareOTA.value.regionName = regionName;
        }
    } catch (error) {
        console.error('获取地区名称失败:', error);
    }
}

// 获取设备升级详情列表
async function getDeviceDetailList() {
    try {
        const params = {
            taskId: route.query.id || route.params.id,
            license: currentDevice.value.license,
            page: detailPage.value,
            pageSize: detailPageSize.value
        }
        const result = await getFirmwareUpgradeDetailAPI(params)
        if (result.code === 0 && result.data) {
            detailTableData.value = result.data.list
            detailTotal.value = result.data.page.totalCount
        }
    } catch (error) {
        console.error('获取设备升级详情失败:', error)
    }
}

initPageData()
getUpgradeDetailList()

</script>

<style scoped lang="scss">
/* 非 bordered 的 a-descriptions 表宽是 auto，长内容（如「推送时间点」标签串）
   会按 max-content 抢占列宽，把其余列压成逐字换行；固定列宽后各列均分 */
.ota-summary-descriptions :deep(.ant-descriptions-view table) {
    width: 100%;
    table-layout: fixed;
}

/* 值单元格默认是 inline-flex，内部 a-tag 不会换行且 min-content 极大，
   会把同一格的标签压成逐字换行；改为块级并允许收缩，让标签正常折行 */
.ota-summary-descriptions :deep(.ant-descriptions-item-label) {
    flex: none;
    white-space: nowrap;
}

.ota-summary-descriptions :deep(.ant-descriptions-item-content) {
    display: block;
    flex: 1;
    min-width: 0;
}

.drawer-content {
    padding: 0 20px 20px;
}

.license-info {
    font-size: 14px;
    padding: 16px;
    background: #f5f7fa;
    border-radius: 4px;

    .label {
        color: #606266;
        font-weight: 500;
    }

    .value {
        color: #303133;
        font-weight: bold;
    }
}

.time-tips {
    padding: 16px;
    background: #fffbe6;
    border: 1px solid #ffe58f;
    border-radius: 4px;
    font-size: 14px;

    .tip-title {
        color: #faad14;
        font-weight: 500;
        margin-bottom: 8px;
    }

    .tip-content {
        color: #606266;
        line-height: 1.8;

        div {
            margin-bottom: 4px;

            &:last-child {
                margin-bottom: 0;
            }
        }
    }
}
</style>
