<template>
    <a-modal v-model:open="visible" title="固件测试" :width="700" destroy-on-hidden>
        <a-alert type="info" :closable="false" style="margin-bottom: 20px;">
            <template #description>
                <div>请输入 <strong>测试License</strong>，仅用于固件测试。
                    <a-button type="link" size="small" style="padding: 0; height: auto;" @click="openTestLicenseDialog"><template #icon><PlusOutlined /></template>还未生成License？点我去生成</a-button>
                </div>
                <div style="color: #ff4d4f; font-weight: bold; margin-top: 8px;">
                    为了避免后续返工，需要你在App绑定此License设备，并测试固件能力是否符合预期（表现正常）
                </div>
            </template>
        </a-alert>
        <a-form ref="formRef" :model="form" layout="vertical" @submit.prevent>
            <a-form-item label="选择测试 License" name="selectedRowKeys"
                :rules="[{ type: 'array', required: true, message: '请至少勾选一个 License', trigger: 'change' }]">
                <a-table
                    :data-source="availableLicenses"
                    :scroll="{ y: 300 }"
                    bordered
                    size="small"
                    :columns="columns"
                    row-key="id"
                    :pagination="false"
                    :row-selection="rowSelection"
                >
                    <template #bodyCell="{ column, record }">
                        <template v-if="column.key === 'createdAt'">{{ formatTime(record.createdAt) }}</template>
                        <template v-else-if="column.key === 'action'">
                            <a-button type="link" size="small" @click="copyLicense(record.license)"><template #icon><CopyOutlined /></template>复制</a-button>
                        </template>
                    </template>
                </a-table>
                <div v-if="availableLicenses.length === 0" style="color: #909399; text-align: center; padding: 24px 0;">
                    暂无已生成的 License，请点击上方按钮生成
                </div>
            </a-form-item>
        </a-form>
        <template #footer>
            <a-button @click="visible = false"><template #icon><CloseOutlined /></template>取消</a-button>
            <a-button type="primary" :loading="loading" @click="handleConfirm"><template #icon><SendOutlined /></template>下发测试</a-button>
        </template>
    </a-modal>
</template>

<script setup>
import { ref, reactive, computed, watch } from 'vue';
import { App } from 'antdv-next';
import { SettingOutlined, CopyOutlined, CloseOutlined, SendOutlined, PlusOutlined } from '@antdv-next/icons';
import dayjs from 'dayjs';
import { firmwareTestDispatchAPI, getFirmwareTestLicenseAvailableAPI } from '@/api/productManage/firmwareVersionTest.js';

const { message } = App.useApp()

const props = defineProps({
    row: { type: Object, default: null }
});
const emit = defineEmits(['success', 'openTestLicense']);

const visible = defineModel({ type: Boolean, default: false });
// 打开时初始化（不依赖 afterOpenChange 动画回调，保证必然执行）
watch(visible, (val) => { if (val) onOpen() });
const loading = ref(false);
const formRef = ref();
const form = reactive({ selectedRowKeys: [] });
const availableLicenses = ref([]);

const columns = [
    { key: 'license', title: 'License 编号', dataIndex: 'license', width: 180 },
    { key: 'createdAt', title: '生成时间', width: 160 },
    { key: 'action', title: '操作', width: 60 },
]

// 受控选中：selectedRowKeys 必须与 row-key（id）一致，antd 以此匹配行选中态
const rowSelection = computed(() => ({
    selectedRowKeys: form.selectedRowKeys,
    onChange: (keys) => {
        form.selectedRowKeys = keys
    },
}))

function onOpen() {
    form.selectedRowKeys = []
    availableLicenses.value = []
    loadAvailableLicenses()
}

async function loadAvailableLicenses() {
    try {
        const res = await getFirmwareTestLicenseAvailableAPI(props.row?.id, 1)
        if (res.code === 0) {
            availableLicenses.value = res.data?.list || []
        }
    } catch {
        availableLicenses.value = []
    }
}

function copyLicense(license) {
    navigator.clipboard.writeText(license)
    message.success('已复制')
}

function openTestLicenseDialog() {
    emit('openTestLicense')
}

defineExpose({ loadAvailableLicenses })

function formatTime(val) {
    return val ? dayjs.unix(val).format('YYYY-MM-DD HH:mm:ss') : '-'
}

async function handleConfirm() {
    // 由选中的 row-key（id）反查 license，提交给后端
    const selectedLicenses = availableLicenses.value
        .filter(item => form.selectedRowKeys.includes(item.id))
        .map(item => item.license)
    if (selectedLicenses.length === 0) {
        message.warning('请至少勾选一个 License')
        return
    }
    loading.value = true
    try {
        const res = await firmwareTestDispatchAPI({
            firmwareId: props.row?.id,
            licenses: selectedLicenses,
        })
        if (res.code === 0) {
            message.success('已发起固件测试')
            visible.value = false
            emit('success')
        }
    } catch (e) {
        message.error('操作异常')
    } finally {
        loading.value = false
    }
}
</script>
