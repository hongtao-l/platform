<template>
    <a-drawer v-model:open="visible" :size="700" destroy-on-hidden>
        <template #title>
            <span style="font-weight: 600; font-size: 16px;">固件测试记录</span>
            <span style="margin-left: 12px; color: #409eff; font-size: 13px; font-weight: 400;">
                版本：{{ row?.firmwareVersion }}
            </span>
        </template>

        <!-- 搜索区域 -->
        <div class="flex items-center mb-20" style="gap: 8px;">
            <a-input v-model:value="searchLicense" placeholder="输入 License 查询" style="width: 300px;" allow-clear
                @press-enter="handleSearch" />
            <a-button type="primary" @click="handleSearch"><template #icon>
                    <SearchOutlined />
                </template>查询</a-button>
            <a-button @click="handleReset"><template #icon>
                    <ReloadOutlined />
                </template>重置</a-button>
        </div>
        <a-alert class="mb-16" :closable="false" show-icon type="info" title="固件升级状态回传存在一定的延迟（10~20分钟）" />
        <!-- Tab 切换 -->
        <a-tabs v-model:active-key="activeTab" @change="handleTabChange" :items="tabItems">
            <!-- 固件测试 -->
            <template #contentRender="{ item }">
                <template v-if="item.key === 'firmware'">
                    <div class="flex mb-12">
                        <a-button type="primary" @click="openAddDevice('firmware')"><template #icon>
                                <PlusOutlined />
                            </template>添加测试设备</a-button>
                    </div>
                    <a-table :data-source="firmwareList" :loading="firmwareLoading" bordered size="small"
                        style="width: 100%" :columns="firmwareColumns" row-key="id" @change="handleFirmwarePageChange"
                        :pagination="firmwareTablePagination">
                        <template #bodyCell="{ column, record: r }">
                            <template v-if="column.key === 'createdAt'">{{ formatTime(r.createdAt) }}</template>
                            <template v-else-if="column.key === 'testStatus'">
                                <a-tag v-if="r.testStatus === 1" color="default">待升级</a-tag>
                                <a-tag v-else-if="r.testStatus === 2" color="warning">升级中</a-tag>
                                <a-tag v-else-if="r.testStatus === 3" color="success">升级成功</a-tag>
                                <div v-else-if="r.testStatus === 4" class="flex items-center" style="gap: 4px;">
                                    <a-tag color="red">升级失败</a-tag>
                                    <a-tooltip v-if="r.errMsg" :title="r.errMsg" placement="top">
                                        <WarningFilled style="color: #f56c6c; cursor: pointer;" />
                                    </a-tooltip>
                                </div>
                            </template>
                            <template v-else-if="column.key === 'deviceVersion'">
                                <a-tooltip v-if="isFirmwareVersionMismatch(r)"
                                    title="设备上报版本与 OTA 目标版本不一致，可能存在升级风险，建议删除后重新创建！" placement="top">
                                    <span style="color: #f56c6c; cursor: pointer;">{{ r.deviceFirmwareVersion || '-'
                                    }}</span>
                                </a-tooltip>
                                <span v-else>{{ r.deviceFirmwareVersion || '-' }}</span>
                            </template>
                            <template v-else-if="column.key === 'action'">
                                <a-button v-if="r.testStatus === 3 || r.testStatus === 4" type="link" size="small"
                                    @click="handleFirmwareRedispatch(r)"><template #icon>
                                        <SendOutlined />
                                    </template>再次下发</a-button>
                                <a-tooltip v-else-if="r.testStatus === 2" title="升级中，不可再次下发" placement="top">
                                    <span style="color: #c0c4cc;">再次下发</span>
                                </a-tooltip>
                                <span v-else style="color: #c0c4cc;">-</span>
                            </template>
                        </template>
                    </a-table>
                </template>

                <!-- OTA功能测试 -->
                <template v-else-if="item.key === 'ota'">
                    <div class="flex mb-12">
                        <a-button type="primary" @click="openAddDevice('ota')"><template #icon>
                                <PlusOutlined />
                            </template>添加测试设备</a-button>
                    </div>
                    <a-table :data-source="otaList" :loading="otaLoading" bordered size="small" style="width: 100%"
                        :columns="otaColumns" row-key="id" @change="handleOtaPageChange"
                        :pagination="otaTablePagination">
                        <template #bodyCell="{ column, record: r }">
                            <template v-if="column.key === 'createdAt'">{{ formatTime(r.createdAt) }}</template>
                            <template v-else-if="column.key === 'otaUrl'">
                                <a :href="r.otaUrl" target="_blank" rel="noopener">
                                    <DownloadOutlined />
                                </a>
                            </template>
                            <template v-else-if="column.key === 'testStatus'">
                                <a-tag v-if="r.testStatus === 1" color="default">待升级</a-tag>
                                <a-tag v-else-if="r.testStatus === 2" color="warning">升级中</a-tag>
                                <a-tag v-else-if="r.testStatus === 3" color="success">升级成功</a-tag>
                                <div v-else-if="r.testStatus === 4" class="flex items-center" style="gap: 4px;">
                                    <a-tag color="red">升级失败</a-tag>
                                    <a-tooltip v-if="r.errMsg" :title="r.errMsg" placement="top">
                                        <WarningFilled style="color: #f56c6c; cursor: pointer;" />
                                    </a-tooltip>
                                </div>
                            </template>
                            <template v-else-if="column.key === 'deviceVersion'">
                                <a-tooltip v-if="isOtaVersionMismatch(r)"
                                    title="设备上报版本与 OTA 目标版本不一致，可能存在升级风险，建议删除后重新创建！" placement="top">
                                    <span style="color: #f56c6c; cursor: pointer;">{{ r.deviceFirmwareVersion || '-'
                                    }}</span>
                                </a-tooltip>
                                <span v-else>{{ r.deviceFirmwareVersion || '-' }}</span>
                            </template>
                            <template v-else-if="column.key === 'action'">
                                <a-button v-if="r.testStatus === 3 || r.testStatus === 4" type="link" size="small"
                                    @click="handleOtaRedispatch(r)">
                                    <template #icon>
                                        <SendOutlined />
                                    </template>
                                    再次下发
                                </a-button>
                                <a-tooltip v-else-if="r.testStatus === 2" title="升级中，不可再次下发" placement="top">
                                    <span style="color: #c0c4cc;">再次下发</span>
                                </a-tooltip>
                                <span v-else style="color: #c0c4cc;">-</span>
                            </template>
                        </template>
                    </a-table>
                </template>
            </template>
        </a-tabs>
    </a-drawer>

    <!-- 添加测试设备弹窗（固件测试） -->
    <a-modal v-model:open="addDeviceVisible" title="添加测试设备" :width="700" destroy-on-hidden>
        <a-form layout="vertical">
            <a-form-item label="选择测试 License" required>
                <a-table :data-source="addDeviceAvailableLicenses" :scroll="{ y: 300 }" bordered size="small"
                    :columns="addDeviceColumns" row-key="id" :pagination="false" :row-selection="addDeviceRowSelection">
                    <template #bodyCell="{ column, record }">
                        <template v-if="column.key === 'status'">
                            <a-tag v-if="record.used" color="default">已添加</a-tag>
                            <span v-else style="color: #c0c4cc;">-</span>
                        </template>
                        <template v-else-if="column.key === 'createdAt'">{{ formatTime(record.createdAt) }}</template>
                        <template v-else-if="column.key === 'action'">
                            <a-button type="link" size="small" @click="copyLicense(record.license)"><template #icon>
                                    <CopyOutlined />
                                </template>复制</a-button>
                        </template>
                    </template>
                </a-table>
                <div v-if="addDeviceAvailableLicenses.length === 0"
                    style="color: #909399; text-align: center; padding: 24px 0;">
                    暂无已生成的测试 License
                </div>
            </a-form-item>
        </a-form>
        <template #footer>
            <a-button @click="addDeviceVisible = false">
                <template #icon>
                    <CloseOutlined />
                </template>
                取消
            </a-button>
            <a-button type="primary" :loading="addDeviceLoading" @click="handleAddDeviceSubmit">
                <template #icon>
                    <CheckOutlined />
                </template>
                确定
            </a-button>
        </template>
    </a-modal>

    <!-- 追加OTA测试设备弹窗 -->
    <OtaAppendDialog v-model="otaAppendVisible" :row="row" @success="onOtaAppendSuccess" />
</template>

<script setup>
import { ref, computed, watch } from 'vue';
import { CloseOutlined, CheckOutlined, SearchOutlined, ReloadOutlined, DownloadOutlined, WarningFilled, PlusOutlined, SendOutlined, CopyOutlined } from '@antdv-next/icons';
import { App } from 'antdv-next';
import dayjs from 'dayjs';
import { getFirmwareTestListAPI, getFirmwareTestOTAListAPI, firmwareTestAppendAPI, getFirmwareTestLicenseAvailableAPI, reDispatchFirmwareTestAPI } from '@/api/productManage/firmwareVersionTest.js';
import OtaAppendDialog from './OtaAppendDialog.vue';

const { message } = App.useApp()

const props = defineProps({
    row: { type: Object, default: null }
});

const visible = defineModel({ type: Boolean, default: false });

const activeTab = ref('firmware');
const otaDisabled = computed(() => props.row?.firmwareStatus !== 3 && props.row?.firmwareStatus !== 4);
const tabItems = computed(() => [
    { key: 'firmware', label: '固件测试' },
    { key: 'ota', label: 'OTA功能测试', disabled: otaDisabled.value },
]);
const searchLicense = ref('');

// 固件测试分页
const firmwareList = ref([]);
const firmwareLoading = ref(false);
const firmwarePage = ref(1);
const firmwarePageSize = ref(10);
const firmwareTotal = ref(0);

// a-table 内置分页（skill：pagination 只做配置，翻页走 a-table @change）
const firmwareTablePagination = computed(() => ({
    current: firmwarePage.value,
    pageSize: firmwarePageSize.value,
    total: firmwareTotal.value,
    pageSizeOptions: ['10', '20', '50'],
    showSizeChanger: true,
    showTotal: (t) => `共 ${t} 条`,
}));

// OTA测试分页
const otaList = ref([]);
const otaLoading = ref(false);
const otaPage = ref(1);
const otaPageSize = ref(10);
const otaTotal = ref(0);

// a-table 内置分页（skill：pagination 只做配置，翻页走 a-table @change）
const otaTablePagination = computed(() => ({
    current: otaPage.value,
    pageSize: otaPageSize.value,
    total: otaTotal.value,
    pageSizeOptions: ['10', '20', '50'],
    showSizeChanger: true,
    showTotal: (t) => `共 ${t} 条`,
}));

const firmwareColumns = [
    { key: 'createdAt', title: '测试时间', width: 180 },
    { key: 'license', title: 'License', dataIndex: 'license' },
    { key: 'testStatus', title: '升级状态', width: 120 },
    { key: 'deviceVersion', title: '设备上报固件版本', width: 160 },
    { key: 'action', title: '操作', width: 100 },
]

const otaColumns = [
    { key: 'createdAt', title: '测试时间', width: 180 },
    { key: 'license', title: 'License', dataIndex: 'license' },
    { key: 'highFirmwareVersion', title: '迭代版本号', dataIndex: 'highFirmwareVersion', width: 140 },
    { key: 'otaUrl', title: '迭代包', width: 70, align: 'center' },
    { key: 'testStatus', title: '升级状态', width: 120 },
    { key: 'deviceVersion', title: '设备上报固件版本', width: 160 },
    { key: 'action', title: '操作', width: 100 },
]

const addDeviceColumns = [
    { key: 'license', title: 'License 编号', dataIndex: 'license', width: 180 },
    { key: 'status', title: '状态', width: 90, align: 'center' },
    { key: 'createdAt', title: '生成时间', width: 160 },
    { key: 'action', title: '操作', width: 60 },
]

function formatTime(ts) {
    if (!ts) return '-';
    return dayjs.unix(ts).format('YYYY-MM-DD HH:mm:ss');
}

// 固件测试：设备上报版本 vs 当前固件版本
function isFirmwareVersionMismatch(r) {
    const cur = props.row?.firmwareVersion
    const dev = r.deviceFirmwareVersion
    return cur && dev && cur !== dev
}

// OTA测试：设备上报版本 vs OTA迭代版本号
function isOtaVersionMismatch(r) {
    const target = r.highFirmwareVersion
    const dev = r.deviceFirmwareVersion
    return target && dev && target !== dev
}
watch(() => visible.value, (val) => { if (val) onOpen() })
function onOpen() {
    activeTab.value = 'firmware';
    searchLicense.value = '';
    firmwarePage.value = 1;
    otaPage.value = 1;
    loadFirmwareList();
}

function handleTabChange(tab) {
    searchLicense.value = '';
    if (tab === 'firmware') {
        firmwarePage.value = 1;
        loadFirmwareList();
    } else {
        otaPage.value = 1;
        loadOtaList();
    }
}

function handleSearch() {
    if (activeTab.value === 'firmware') {
        firmwarePage.value = 1;
        loadFirmwareList();
    } else {
        otaPage.value = 1;
        loadOtaList();
    }
}

function handleReset() {
    searchLicense.value = '';
    handleSearch();
}

async function loadFirmwareList() {
    if (!props.row?.id) return;
    firmwareLoading.value = true;
    try {
        const res = await getFirmwareTestListAPI({
            firmwareId: props.row.id,
            license: searchLicense.value || undefined,
            page: firmwarePage.value,
            pageSize: firmwarePageSize.value
        });
        if (res.code === 0) {
            firmwareList.value = res.data.list ?? [];
            firmwareTotal.value = res.data.page?.totalCount ?? 0;
        }
    } finally {
        firmwareLoading.value = false;
    }
}

async function loadOtaList() {
    if (!props.row?.id) return;
    otaLoading.value = true;
    try {
        const res = await getFirmwareTestOTAListAPI({
            firmwareId: props.row.id,
            license: searchLicense.value || undefined,
            page: otaPage.value,
            pageSize: otaPageSize.value
        });
        if (res.code === 0) {
            otaList.value = res.data.list ?? [];
            otaTotal.value = res.data.page?.totalCount ?? 0;
        }
    } finally {
        otaLoading.value = false;
    }
}

// 分页变化回调（script 中定义，避免模板内联 .value 写入解包后的值）
function handleFirmwarePageChange(pager) {
    firmwarePage.value = pager.current;
    firmwarePageSize.value = pager.pageSize;
    loadFirmwareList();
}

function handleOtaPageChange(pager) {
    otaPage.value = pager.current;
    otaPageSize.value = pager.pageSize;
    loadOtaList();
}

async function handleFirmwareRedispatch(r) {
    try {
        const res = await reDispatchFirmwareTestAPI({ testRecordId: r.id });
        if (res.code === 0) {
            message.success('已再次下发')
            loadFirmwareList();
        }
    } catch {
        message.error('操作异常');
    }
}

async function handleOtaRedispatch(r) {
    try {
        const res = await reDispatchFirmwareTestAPI({ testRecordId: r.id });
        if (res.code === 0) {
            message.success('已再次下发');
            loadOtaList();
        }
    } catch {
        message.error('操作异常');
    }
}

// ── 添加测试设备 ──
const addDeviceVisible = ref(false);
// 打开添加测试设备弹窗时初始化（不依赖 afterOpenChange 动画回调）
watch(addDeviceVisible, (val) => { if (val) onAddDeviceOpen() });
const addDeviceLoading = ref(false);
const addDeviceAvailableLicenses = ref([]);
const addDeviceSelectedKeys = ref([]);

// OTA追加弹窗
const otaAppendVisible = ref(false);

// 受控选中：selectedRowKeys 必须与 row-key（id）一致，antd 以此匹配行选中态
const addDeviceRowSelection = computed(() => ({
    selectedRowKeys: addDeviceSelectedKeys.value,
    getCheckboxProps: (record) => ({ disabled: record.used }),
    onChange: (keys) => {
        addDeviceSelectedKeys.value = keys
    },
}))

function onAddDeviceOpen() {
    addDeviceSelectedKeys.value = []
    loadAddDeviceLicenses()
}

async function loadAddDeviceLicenses() {
    try {
        const res = await getFirmwareTestLicenseAvailableAPI(props.row?.id, 1)
        if (res.code === 0) {
            addDeviceAvailableLicenses.value = res.data?.list || []
        }
    } catch {
        addDeviceAvailableLicenses.value = []
    }
}

function copyLicense(license) {
    navigator.clipboard.writeText(license)
    message.success('已复制')
}

function openAddDevice(type) {
    if (type === 'ota') {
        otaAppendVisible.value = true;
        return;
    }
    addDeviceVisible.value = true;
}

function onOtaAppendSuccess() {
    otaPage.value = 1;
    loadOtaList();
}

async function handleAddDeviceSubmit() {
    // 由选中的 row-key（id）反查 license，提交给后端
    const selectedLicenses = addDeviceAvailableLicenses.value
        .filter(item => addDeviceSelectedKeys.value.includes(item.id))
        .map(item => item.license)
    if (selectedLicenses.length === 0) {
        message.warning('请至少勾选一个 License');
        return;
    }
    addDeviceLoading.value = true;
    try {
        const res = await firmwareTestAppendAPI({
            firmwareId: props.row.id,
            licenses: selectedLicenses,
        });
        if (res.code === 0) {
            message.success('添加成功');
            addDeviceVisible.value = false;
            firmwarePage.value = 1;
            loadFirmwareList();
        }
    } catch {
        message.error('操作异常');
    } finally {
        addDeviceLoading.value = false;
    }
}
</script>
