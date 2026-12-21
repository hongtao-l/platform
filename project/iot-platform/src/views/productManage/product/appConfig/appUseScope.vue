<script setup>
import { CheckOutlined, CloseOutlined, DeleteOutlined, PlusOutlined, SaveOutlined, SearchOutlined } from '@antdv-next/icons'

import { getAppDetailByAppId, getAppListAPI } from '@/api/app/index.js'
import { getAppConfigAPI, saveAppConfigAPI, getProductDetail } from '@/api/productManage/product'
import { platformTypeKV } from '@/views/applicationService/merchant/enmu.js'
import { App } from 'antdv-next'

const { message } = App.useApp()

const props = defineProps({ productId: { type: String, required: true } })
const model = ref({ isLimitApp: 0, limitAppList: [] })
const saving = ref(false)
const allApps = ref([])

// 标记是否正在初始化回显，避免 watch 在回显时误触发默认 app 预填
const isInitializing = ref(false)
// 产品所属企业ID（产品详情返回，决定“添加自有App”的列表范围）
const productCompanyId = ref('')

async function loadConfig() {
    isInitializing.value = true
    try {
        // 产品所属企业决定“自有App”范围，须取产品详情中的 companyId
        const detailRes = await getProductDetail(props.productId)
        if (detailRes.code === 0 && detailRes.data?.companyId) {
            productCompanyId.value = detailRes.data.companyId
        }
        const res = await getAppConfigAPI(props.productId)
        if (res.code === 0 && res.data) {
            model.value = {
                isLimitApp: res.data.isLimitApp ?? 0,
                limitAppList: res.data.limitAppList ?? [],
            }
        }
    } finally {
        // 等 watch 执行完后再关闭标志
        await nextTick()
        isInitializing.value = false
    }
}

async function handleSave() {
    saving.value = true
    try {
        const res = await saveAppConfigAPI({
            productId: props.productId,
            isLimitApp: model.value.isLimitApp,
            limitAppList: model.value.limitAppList,
        })
        if (res.code === 0) message.success('App 使用范围已保存')
    } finally { saving.value = false }
}



// ========== 添加自有App弹窗 ==========
const ownDialogShow = ref(false)
const transferValue = ref([])

async function openOwnDialog() {
    try {
        // 自有App指产品所属企业的App，非当前登录用户企业
        const res = await getAppListAPI(productCompanyId.value || undefined)
        if (res.code === 0 && Array.isArray(res.data)) {
            // 默认预填的 app 不属于自有 app，不在穿梭框中展示
            allApps.value = res.data.filter(a => !DEFAULT_APP_IDS.includes(a.appCode))
            // 已选中的也排除默认 app
            transferValue.value = model.value.limitAppList
                .map(a => a.appCode)
                .filter(id => !DEFAULT_APP_IDS.includes(id))
        }
    } catch { /* ignore */ }
    ownDialogShow.value = true
}

function handleOwnConfirm() {
    const selected = transferValue.value
    // 保留默认预填的 app（不属于自有列表，不受穿梭框影响）
    const defaultApps = model.value.limitAppList.filter(a => DEFAULT_APP_IDS.includes(a.appCode))
    // 保留不在自有列表中的其他 app（来自"添加其他App"的）
    const otherApps = model.value.limitAppList.filter(a =>
        !allApps.value.find(x => x.appCode === a.appCode) && !DEFAULT_APP_IDS.includes(a.appCode)
    )
    // 从自有列表中选中的
    const fromTransfer = selected.map(appCode => {
        const app = allApps.value.find(a => a.appCode === appCode) || {}
        return { ...app, appCode }
    })
    model.value.limitAppList = [...defaultApps, ...otherApps, ...fromTransfer]
    ownDialogShow.value = false
}

// ========== 添加其他App弹窗 ==========
const otherDialogShow = ref(false)
const appIdInput = ref('')
const searchLoading = ref(false)
const searchResult = ref(null)

function openOtherDialog() {
    appIdInput.value = ''
    searchResult.value = null
    otherDialogShow.value = true
}

async function searchAppById() {
    const id = appIdInput.value.trim()
    if (!id) return
    searchLoading.value = true
    searchResult.value = null
    try {
        const res = await getAppDetailByAppId(id)
        if (res.code === 0 && res.data) {
            searchResult.value = res.data
        } else {
            message.error('未找到该应用标识对应的应用')
        }
    } catch {
        message.error('查找失败')
    } finally {
        searchLoading.value = false
    }
}

function handleOtherSave() {
    if (!searchResult.value) return
    const app = searchResult.value
    if (model.value.limitAppList.some(a => a.appCode === app.appCode)) {
        message.warning('该App已在名单中')
        return
    }
    // 缓存完整数据到 allApps
    if (!allApps.value.find(a => a.appCode === app.appCode)) {
        allApps.value.push(app)
    }
    model.value.limitAppList.push({ ...app })
    otherDialogShow.value = false
}

// ========== 表格 ==========
const tableData = computed(() =>
    model.value.limitAppList.map(item => ({
        ...item,
        appName: item.appName || '-',
        platformTypes: item.platformTypes || [],
        companyName: item.companyName || '',
        companyId: item.companyId || '',
    }))
)

const removeApp = (appCode) => {
    if (DEFAULT_APP_IDS.includes(appCode)) return
    const idx = model.value.limitAppList.findIndex(a => a.appCode === appCode)
    if (idx !== -1) model.value.limitAppList.splice(idx, 1)
}

// 默认预填的应用标识
const DEFAULT_APP_IDS = ['mxafTnW92P', 'ZKnF1F57Ae']

async function preloadDefaultApps() {
    for (const appCode of DEFAULT_APP_IDS) {
        // 已存在则跳过
        if (model.value.limitAppList.some(a => a.appCode === appCode)) continue
        try {
            const res = await getAppDetailByAppId(appCode)
            if (res.code === 0 && res.data) {
                const app = res.data
                model.value.limitAppList.push({ ...app })
                if (!allApps.value.find(a => a.appCode === app.appCode)) {
                    allApps.value.push(app)
                }
            }
        } catch { /* ignore */ }
    }
}

watch(() => model.value.isLimitApp, (val) => {
    if (val === 0) {
        model.value.limitAppList.splice(0)
    } else if (val === 1) {
        // 只有用户手动打开时才预填，回显时跳过
        if (!isInitializing.value) {
            preloadDefaultApps()
        }
    }
})

onMounted(loadConfig)

const columns = computed(() => [
    { key: 'app', title: 'App 信息', width: 180 },
    { key: 'platform', title: '系统平台/端', width: 200 },
    { key: 'company', title: '所属企业', width: 200 },
    { key: 'action', title: '操作', width: 80, align: 'center' },
])

// a-transfer 数据源（key 为 appCode，title 为 appName）
const transferOptions = computed(() =>
    allApps.value.map(a => ({ key: a.appCode, title: a.appName || a.appCode }))
)
</script>

<template>
    <div class="app-use-scope">
        <!-- 开关行 -->
        <div class="scope-switch-row">
            <span class="scope-label">指定App</span>
            <a-switch v-model:checked="model.isLimitApp" :checked-value="1" :un-checked-value="0" />
            <span v-if="model.isLimitApp !== 1" class="scope-hint">未指定，产品可在鹤梦平台任意 App 激活使用。</span>
            <template v-else>
                <span class="scope-hint scope-hint--warning">产品只能在下方列表内的 App 激活使用。</span>
                <div class="ml-auto flex gap-8">
                    <a-button @click="openOwnDialog"><template #icon><PlusOutlined /></template>添加自有App</a-button>
                    <!-- <a-button @click="openOtherDialog"><template #icon><PlusOutlined /></template>添加其他App</a-button> -->
                </div>
            </template>
        </div>

        <!-- 已授权列表 -->
        <template v-if="model.isLimitApp === 1">
            <a-table :data-source="tableData" :columns="columns" bordered class="mt-16" row-key="appCode" :pagination="false"
                :locale="{ emptyText: '暂未添加任何 App' }">
                <template #bodyCell="{ column, record }">
                    <template v-if="column.key === 'app'">
                        <div class="font-500">{{ record.appName }}</div>
                        <div class="text-gray-400 text-12">应用标识: {{ record.appCode }}</div>
                    </template>
                    <template v-else-if="column.key === 'platform'">
                        <template v-if="record.platformTypes?.length">
                            <a-tag v-for="p in record.platformTypes" :key="p" class="mr-4">
                                {{ platformTypeKV[p] || '未知' }}
                            </a-tag>
                        </template>
                        <span v-else>-</span>
                    </template>
                    <template v-else-if="column.key === 'company'">
                        <div>{{ record.companyName || '-' }}</div>
                        <div class="text-gray-400 text-12">{{ record.companyId }}</div>
                    </template>
                    <template v-else-if="column.key === 'action'">
                        <template v-if="!DEFAULT_APP_IDS.includes(record.appCode)">
                            <a-button type="link" danger size="small" @click="removeApp(record.appCode)"><template #icon><DeleteOutlined /></template>移除</a-button>
                        </template>
                        <span v-else class="text-gray-400 text-12">默认</span>
                    </template>
                </template>
            </a-table>
        </template>

        <!-- 添加自有App弹窗（穿梭框） -->
        <a-modal v-model:open="ownDialogShow" title="添加自有App" :width="680" :mask="{ closable: false }">
            <a-transfer
                v-model:target-keys="transferValue"
                :data-source="transferOptions"
                :titles="['可选App', '已选App']"
                show-search
                :filter-option="(input, option) => option.title.includes(input)"
                :render="(item) => item.title"
                :styles="{ section: { width: '340px', minHeight: '420px' } }"
            />
            <template #footer>
                <a-button @click="ownDialogShow = false"><template #icon><CloseOutlined /></template>取消</a-button>
                <a-button type="primary" @click="handleOwnConfirm"><template #icon><CheckOutlined /></template>确认添加</a-button>
            </template>
        </a-modal>

        <!-- 添加其他App弹窗 -->
        <a-modal v-model:open="otherDialogShow" title="添加其他App" :width="480" :mask="{ closable: false }">
            <a-form layout="vertical">
                <a-form-item label="应用标识">
                    <div class="flex gap-8 w-full">
                        <a-input v-model:value="appIdInput" placeholder="请输入应用标识查找" allow-clear @press-enter="searchAppById" />
                        <a-button type="primary" :loading="searchLoading" @click="searchAppById"><template #icon><SearchOutlined /></template>查找</a-button>
                    </div>
                </a-form-item>
                <a-descriptions v-if="searchResult" :column="1" bordered class="mt-8"
                    :items="[
                        { key: 'appName', label: '应用名称', content: searchResult.appName },
                        { key: 'appCode', label: '应用标识', content: searchResult.appCode },
                        { key: 'company', label: '所属企业', content: searchResult.companyName || '-' },
                    ]" />
            </a-form>
            <template #footer>
                <a-button @click="otherDialogShow = false"><template #icon><CloseOutlined /></template>取消</a-button>
                <a-button type="primary" :disabled="!searchResult" @click="handleOtherSave"><template #icon><SaveOutlined /></template>保存</a-button>
            </template>
        </a-modal>

        <div class="save-bar">
            <a-button type="primary" :loading="saving" @click="handleSave"><template #icon><SaveOutlined /></template>保存使用范围</a-button>
        </div>
    </div>
</template>
<style scoped>
.app-use-scope {
    padding: 20px;
    background: #fff;
    border-radius: 6px;
    border: 1px solid #e8e8e8;
}
.scope-switch-row {
    display: flex;
    align-items: center;
    gap: 12px;
    flex-wrap: wrap;
}
.scope-label {
    font-size: 15px;
    font-weight: 600;
    color: #303133;
}
.scope-hint {
    font-size: 13px;
    color: #67c23a;
}
.scope-hint--warning {
    color: #e6a23c;
}
.save-bar {
    display: flex;
    justify-content: flex-end;
    margin-top: 20px;
    padding-top: 16px;
    border-top: 1px solid #e8e8e8;
}
</style>
