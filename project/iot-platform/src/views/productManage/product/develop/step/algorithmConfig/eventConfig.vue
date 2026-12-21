<script setup>
import { ref, watch, nextTick } from 'vue'
import { App } from 'antdv-next'
import { useAppStore } from '@/stores/app.js'
import { PlusOutlined, CloseOutlined, SaveOutlined, CheckOutlined } from '@antdv-next/icons'
import { getAlgorithmEventList, getCustomEventList, addAlgorithmCustEvent } from '@/api/productManage/product'

const show = defineModel('show', { default: false })
const algorithmData = defineModel('algorithmData', { default: () => ({}) })
const props = defineProps({
    productInfo: { type: Object, default: () => ({}) },
    disabled: { type: Boolean, default: false }
})

const appStore = useAppStore()
const { message } = App.useApp()
const activeTab = ref('platform')
const tabItems = [
    { key: 'platform', label: '平台事件' },
    { key: 'custom', label: '自定义事件' },
]
const loading = ref(false)

// 平台事件
const platformEvents = ref([])
const platformSelectedIds = ref([])

// 自定义事件
const customEvents = ref([])
const customSelectedIds = ref([])

// 添加自定义事件弹窗
const showAddDialog = ref(false)
const addLoading = ref(false)
const addForm = ref({ eventId: '', name: '', descr: '' })

async function loadData() {
    if (!algorithmData.value.AIIoTType) return
    loading.value = true
    try {
        const [pRes, cRes] = await Promise.all([
            getAlgorithmEventList(algorithmData.value.AIIoTType),
            getCustomEventList(props.productInfo.companyId)
        ])
        platformEvents.value = pRes.code === 0 ? (pRes.data || []) : []
        customEvents.value = cRes.code === 0 ? (cRes.data || []) : []
        await nextTick()
        restoreSelection()
    } finally {
        loading.value = false
    }
}

function restoreSelection() {
    const savedIds = new Set((algorithmData.value.EventDescriptions || []).map(e => String(e.EventID)))
    platformSelectedIds.value = platformEvents.value
        .filter(row => savedIds.has(String(row.eventId)))
        .map(row => row.eventId)
    customSelectedIds.value = customEvents.value
        .filter(row => savedIds.has(String(row.eventId)))
        .map(row => row.eventId)
}

watch(show, val => {
    if (val) {
        activeTab.value = 'platform'
        platformSelectedIds.value = []
        customSelectedIds.value = []
        loadData()
    }
})

function handlePlatformSelectionChange(keys) {
    platformSelectedIds.value = keys
}

function handleCustomSelectionChange(keys) {
    customSelectedIds.value = keys
}

function openAddDialog() {
    addForm.value = { eventId: '', name: '', descr: '' }
    showAddDialog.value = true
}

async function confirmAdd() {
    if (!addForm.value.eventId || !addForm.value.name) {
        message.warning('请填写事件ID和事件名称')
        return
    }
    addLoading.value = true
    try {
        const res = await addAlgorithmCustEvent({
            companyId: props.productInfo.companyId || appStore.companyId,
            eventId: Number(addForm.value.eventId),
            name: addForm.value.name,
            eventConfig:JSON.stringify({}),
            description: addForm.value.descr,
            id: algorithmData.value.AIIoTType
        })
        if (res.code === 0) {
            message.success('添加成功')
            showAddDialog.value = false
            const cRes = await getCustomEventList(props.productInfo.companyId)
            customEvents.value = cRes.code === 0 ? (cRes.data || []) : []
        }
    } finally {
        addLoading.value = false
    }
}

function handleSave() {
    const selectedMap = new Map()
    platformEvents.value.forEach(e => {
        if (platformSelectedIds.value.includes(e.eventId)) {
            selectedMap.set(Number(e.eventId), {
                EventID: Number(e.eventId),
                Name: e.eventName || '',
                Description: e.descr || ''
            })
        }
    })
    customEvents.value.forEach(e => {
        if (customSelectedIds.value.includes(e.eventId)) {
            selectedMap.set(Number(e.eventId), {
                EventID: Number(e.eventId),
                Name: e.name || '',
                Description: e.description || ''
            })
        }
    })
    algorithmData.value.EventDescriptions = Array.from(selectedMap.values())
    show.value = false
}

const platformColumns = [
    { key: 'eventId', title: '事件ID', dataIndex: 'eventId', width: 100, align: 'center' },
    { key: 'eventName', title: '事件名称', dataIndex: 'eventName', width: 160 },
    { key: 'descr', title: '事件描述', dataIndex: 'descr', width: 200 },
]

const customColumns = [
    { key: 'eventId', title: '事件ID', dataIndex: 'eventId', width: 100, align: 'center' },
    { key: 'name', title: '事件名称', dataIndex: 'name', width: 160 },
    { key: 'description', title: '事件描述', dataIndex: 'description', width: 200 },
]
</script>

<template>
    <a-drawer v-model:open="show" title="关联事件" :size="800" placement="right" destroy-on-hidden>
        <a-spin :spinning="loading">
            <a-tabs v-model:active-key="activeTab" :items="tabItems">
                <template #contentRender="{ item }">
                    <template v-if="item.key === 'platform'">
                        <a-table
                            :data-source="platformEvents"
                            :columns="platformColumns"
                            bordered
                            :pagination="false"
                            :row-key="(record) => record.eventId"
                            :row-selection="{
                                type: 'checkbox',
                                selectedRowKeys: platformSelectedIds,
                                onChange: handlePlatformSelectionChange,
                                getCheckboxProps: () => ({ disabled: props.disabled }),
                            }" />
                    </template>

                    <template v-else-if="item.key === 'custom'">
                        <a-button v-if="!props.disabled" type="primary" class="mb-12" @click="openAddDialog">
                            <template #icon><PlusOutlined /></template>添加事件
                        </a-button>
                        <a-table
                            :data-source="customEvents"
                            :columns="customColumns"
                            bordered
                            :pagination="false"
                            :row-key="(record) => record.eventId"
                            :row-selection="{
                                type: 'checkbox',
                                selectedRowKeys: customSelectedIds,
                                onChange: handleCustomSelectionChange,
                                getCheckboxProps: () => ({ disabled: props.disabled }),
                            }" />
                    </template>
                </template>
            </a-tabs>
        </a-spin>

        <template #footer>
            <div class="flex justify-end gap-8">
                <a-button @click="show = false">
                    <template #icon><CloseOutlined /></template>取消
                </a-button>
                <a-button v-if="!props.disabled" type="primary" @click="handleSave">
                    <template #icon><SaveOutlined /></template>保存
                </a-button>
            </div>
        </template>
    </a-drawer>

    <!-- 添加自定义事件弹窗 -->
    <a-modal v-model:open="showAddDialog" title="添加事件" :width="480" :z-index="1300">
        <a-form :model="addForm" :label-col="{ flex: '80px' }">
            <a-form-item label="事件ID">
                <a-input v-model:value="addForm.eventId" placeholder="请输入事件ID" />
            </a-form-item>
            <a-form-item label="事件名称">
                <a-input v-model:value="addForm.name" placeholder="请输入事件名称" />
            </a-form-item>
            <a-form-item label="事件描述">
                <a-textarea v-model:value="addForm.descr" :rows="3" placeholder="请输入事件描述" />
            </a-form-item>
        </a-form>
        <template #footer>
            <a-button @click="showAddDialog = false">
                <template #icon><CloseOutlined /></template>取消
            </a-button>
            <a-button type="primary" :loading="addLoading" @click="confirmAdd">
                <template #icon><CheckOutlined /></template>确定
            </a-button>
        </template>
    </a-modal>
</template>
