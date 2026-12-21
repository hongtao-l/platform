<template>
    <!-- 基于固件版本弹窗 -->
    <a-modal v-model:open="showFirmwareVersionDialog" title="基于如下固件版本升级" :width="500" destroy-on-hidden>
        <a-table :data-source="parsedFirmwareVersions" :columns="firmwareVersionColumns" bordered size="small"
            :pagination="false" row-key="firmwareVersion" />
    </a-modal>

    <!-- 查看区域弹窗（只读树展示已选区域，无勾选框/底部按钮，保留展开折叠箭头） -->
    <a-modal v-model:open="showRegionDialog" title="已选区域" :width="500" destroy-on-hidden :footer="null">
        <a-spin :spinning="regionLoading">
            <div v-if="selectedRegionTreeData.length" class="selected-region-tree-box">
                <a-tree :tree-data="selectedRegionTreeData"
                    :field-names="{ title: 'name', key: 'code', children: 'childList' }"
                    :selectable="false" :expanded-keys="selectedRegionExpandedKeys"
                    @update:expanded-keys="selectedRegionExpandedKeys = $event" />
            </div>
            <div v-else-if="!regionLoading" class="selected-region-empty">暂无已选区域</div>
        </a-spin>
    </a-modal>

    <!-- 查看设备弹窗 -->
    <a-modal v-model:open="showDeviceDialog" title="待升级设备列表" :width="800" destroy-on-hidden>
        <a-table :data-source="deviceList" :columns="deviceColumns" bordered :loading="deviceListLoading"
            row-key="license" :pagination="deviceTablePagination" @change="handleDevicePageChange">
            <template #bodyCell="{ column, record }">
                <template v-if="column.key === 'status'">
                    <a-tag :color="deviceStatusMap[record.status]?.color">
                        {{ deviceStatusMap[record.status]?.label || record.status }}
                    </a-tag>
                </template>
                <template v-else-if="column.key === 'updatedAt'">
                    {{ record.updatedAt ? dayjs.unix(record.updatedAt).format('YYYY-MM-DD HH:mm:ss') : '-' }}
                </template>
            </template>
        </a-table>
    </a-modal>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { getDeviceUpgradeList } from '@/api/device/firmwareOta'
import { getAreaGroupTree } from '@/api/common.js'
import dayjs from 'dayjs'
import { buildSelectedRegionTree, collectExpandableKeys, normalizeAreaTree, resolveRegionCountryCodes } from '../areaGroup.js'

const props = defineProps({
    firmwareOTA: { type: Object, default: () => ({}) },
    firmwareName: { type: String, default: '' },
    taskId: { type: [String, Number], default: '' },
})

// 弹窗状态
const showFirmwareVersionDialog = ref(false)
const showRegionDialog = ref(false)
const showDeviceDialog = ref(false)

// 区域树数据（仅用于把已选国家码转成只读文本）
const regionTreeRaw = ref([])
const regionLoading = ref(false)

// 设备列表
const deviceList = ref([])
const deviceListLoading = ref(false)
const devicePage = ref(1)
const devicePageSize = ref(10)
const deviceTotal = ref(0)

// 设备列表分页配置（纯配置，翻页事件绑定在 a-table 的 @change 上）
const deviceTablePagination = computed(() => ({
    current: devicePage.value,
    pageSize: devicePageSize.value,
    total: deviceTotal.value,
    showSizeChanger: true,
    showTotal: (t) => `共${t}条记录`,
}))

// 设备状态映射（antd tag 颜色）；0=待发布：PaaS 事件未同步时用 specify_license 兜底展示
const deviceStatusMap = {
    0: { label: '待发布', color: 'default' },
    1: { label: '升级成功', color: 'green' },
    2: { label: '已推送', color: 'processing' },
    3: { label: '升级失败', color: 'red' },
}

// 固件版本表格列
const firmwareVersionColumns = [
    { key: 'firmwareName', title: '固件名称', dataIndex: 'firmwareName' },
    { key: 'firmwareVersion', title: '固件版本', dataIndex: 'firmwareVersion' },
]

// 设备列表表格列
const deviceColumns = [
    { key: 'license', title: '设备标识', dataIndex: 'license' },
    { key: 'status', title: '状态', width: 120 },
    { key: 'pushCount', title: '推送次数', dataIndex: 'pushCount', width: 100 },
    { key: 'failedCount', title: '失败次数', dataIndex: 'failedCount', width: 100 },
    { key: 'updatedAt', title: '更新时间', width: 180 },
]

// 计算属性 - 解析指定固件版本列表
const parsedFirmwareVersions = computed(() => {
    try {
        const versions = JSON.parse(props.firmwareOTA.specifyFirmwareVersion || '[]')
        const firmwareName = props.firmwareOTA.firmwareName || props.firmwareName || ''
        return versions.map(v => ({ firmwareName, firmwareVersion: v }))
    } catch {
        return []
    }
})

// 区域树数据（大区 → 次区域 → 国家）
const regionTreeData = computed(() => normalizeAreaTree(regionTreeRaw.value))

// 已选国家码 → 只读树数据（只保留已选分支；旧任务的省份码按国内 CN 归并）
const selectedRegionTreeData = computed(() => {
    const countryCodes = resolveRegionCountryCodes(props.firmwareOTA.specifyCountry, props.firmwareOTA.specifyProvince)
    return buildSelectedRegionTree(countryCodes, regionTreeData.value)
})

// 只读树的展开 keys：数据变化时默认全部展开，用户可点击箭头折叠/展开
const selectedRegionExpandedKeys = ref([])
watch(selectedRegionTreeData, (tree) => {
    selectedRegionExpandedKeys.value = collectExpandableKeys(tree)
}, { immediate: true })

// 监听设备弹窗打开，加载设备列表
watch(showDeviceDialog, (val) => {
    if (val) {
        loadDeviceList()
    }
})

// 打开固件版本弹窗
function openFirmwareVersionDialog() {
    showFirmwareVersionDialog.value = true
}

// 打开区域弹窗（只读树展示已选区域）
async function openRegionDialog() {
    showRegionDialog.value = true
    if (regionTreeRaw.value.length) {
        selectedRegionExpandedKeys.value = collectExpandableKeys(selectedRegionTreeData.value)
        return
    }
    regionLoading.value = true
    try {
        const res = await getAreaGroupTree()
        if (res.code === 0) regionTreeRaw.value = normalizeAreaTree(res.data || [])
    } catch (e) {
        console.error('获取区域列表失败:', e)
    } finally {
        selectedRegionExpandedKeys.value = collectExpandableKeys(selectedRegionTreeData.value)
        regionLoading.value = false
    }
}

// 打开设备弹窗
function openDeviceDialog() {
    devicePage.value = 1
    showDeviceDialog.value = true
}

// 分页变化回调（在 script 中定义，避免模板内联 .value 写入解包后的值）
function handleDevicePageChange(pager) {
    devicePage.value = pager.current
    devicePageSize.value = pager.pageSize
    loadDeviceList()
}

// 加载设备列表
async function loadDeviceList() {
    try {
        deviceListLoading.value = true
        const res = await getDeviceUpgradeList({
            id: props.taskId,
            page: devicePage.value,
            pageSize: devicePageSize.value,
            notStatus: 1, // 排除升级成功，只展示待升级和已失败的设备
        })
        if (res.code === 0) {
            deviceList.value = res.data.list || []
            deviceTotal.value = res.data.page?.totalCount || 0
        }
    } catch (e) {
        console.error('获取设备列表失败:', e)
    } finally {
        deviceListLoading.value = false
    }
}

defineExpose({
    openFirmwareVersionDialog,
    openRegionDialog,
    openDeviceDialog,
})
</script>

<style scoped>
.selected-region-tree-box {
    max-height: 360px;
    overflow-y: auto;
    border: 1px solid #f0f0f0;
    border-radius: 4px;
    padding: 8px;
    background-color: #fff;
}

.selected-region-empty {
    color: #909399;
    font-size: 14px;
    line-height: 24px;
}
</style>
