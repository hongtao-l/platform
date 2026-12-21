<template>
    <a-modal v-model:open="visible" title="追加OTA测试设备" :width="700" destroy-on-hidden>
        <a-alert :closable="false" type="info" style="margin-bottom: 24px;">
            <template #title>
                <div style="font-weight: 600; margin-bottom: 8px;">测试固件OTA模块/功能是否丢失</div>
            </template>
            <template #description>
                <div style="line-height: 1.8;">
                    <div>1. 请选择要追加的 <strong>测试 License</strong>。</div>
                    <div>2. 必须上传一个<strong>高于当前版本</strong>的固件包。</div>
                    <div style="color: #e6a23c; margin-top: 8px;">
                        此项测试用于模拟真实升级场景，确保在该固件版本的升级逻辑下，设备的 OTA 功能及稳定性不会因版本迭代而丢失。
                    </div>
                </div>
            </template>
        </a-alert>

        <a-form ref="formRef" :model="form" layout="vertical" @submit.prevent>
            <a-form-item label="选择测试 License" name="selectedRowKeys"
                :rules="[{ type: 'array', required: true, message: '请至少勾选一个 License', trigger: 'change' }]">
                <a-table
                    :data-source="availableLicenses"
                    :scroll="{ y: 240 }"
                    bordered
                    size="small"
                    :columns="columns"
                    row-key="id"
                    :pagination="false"
                    :row-selection="rowSelection"
                >
                    <template #bodyCell="{ column, record }">
                        <template v-if="column.key === 'status'">
                            <a-tag v-if="record.used" color="default">已添加</a-tag>
                            <span v-else style="color: #c0c4cc;">-</span>
                        </template>
                        <template v-else-if="column.key === 'createdAt'">{{ formatTime(record.createdAt) }}</template>
                        <template v-else-if="column.key === 'action'">
                            <a-button type="link" size="small" @click="copyLicense(record.license)"><template #icon><CopyOutlined /></template>复制</a-button>
                        </template>
                    </template>
                </a-table>
                <div v-if="availableLicenses.length === 0" style="color: #909399; text-align: center; padding: 24px 0;">
                    暂无已生成的测试 License
                </div>
            </a-form-item>

            <a-form-item label="迭代版本号（高于当前版本）" name="highFirmwareVersion"
                :rules="[{ required: true, message: '请输入迭代版本号', trigger: 'blur' }]">
                <a-input v-model:value="form.highFirmwareVersion" placeholder="请输入迭代版本号，例如：v2.0.1" />
            </a-form-item>

            <a-form-item label="上传迭代固件包（需高于当前版本）" name="otaUrl"
                :rules="[{ required: true, message: '请上传固件包', trigger: 'change' }]">
                <uploadOnceFile v-model="form.otaUrl"  label="点击上传固件"
                    upload-url="/common/uploadFirmwareCos" @success="handleFirmwareUploadSuccess" />
            </a-form-item>
        </a-form>

        <template #footer>
            <a-button @click="visible = false"><template #icon><CloseOutlined /></template>取消</a-button>
            <a-button type="primary" :loading="loading || md5Computing" @click="handleConfirm">
                <template #icon><CheckOutlined /></template>
                {{ md5Computing ? 'MD5计算中...' : '确定' }}
            </a-button>
        </template>
    </a-modal>
</template>

<script setup>
import { ref, reactive, computed, watch } from 'vue';
import { App } from 'antdv-next';
import { CopyOutlined, CloseOutlined, CheckOutlined } from '@antdv-next/icons';
import dayjs from 'dayjs';
import { firmwareTestOTAAppendAPI, getFirmwareTestLicenseAvailableAPI } from '@/api/productManage/firmwareVersionTest.js';
import uploadOnceFile from '@/components/upload/uploadOnceFile.vue';
import { getFileMd5 } from '@/utils';

const { message } = App.useApp()

const props = defineProps({
    row: { type: Object, default: null }
});
const emit = defineEmits(['success']);

const visible = defineModel({ type: Boolean, default: false });
// 打开时初始化（不依赖 afterOpenChange 动画回调，保证必然执行）
watch(visible, (val) => { if (val) onOpen() });
const loading = ref(false);
const md5Computing = ref(false);
const formRef = ref();
const form = reactive({
    selectedRowKeys: [],
    highFirmwareVersion: '',
    otaUrl: '',
    otaMd5: null,
    otaSize: null
});
const availableLicenses = ref([]);

const columns = [
    { key: 'license', title: 'License 编号', dataIndex: 'license', width: 180 },
    { key: 'status', title: '状态', width: 90, align: 'center' },
    { key: 'createdAt', title: '生成时间', width: 160 },
    { key: 'action', title: '操作', width: 60 },
]

const rowSelection = computed(() => ({
    selectedRowKeys: form.selectedRowKeys,
    getCheckboxProps: (record) => ({ disabled: record.used }),
    onChange: (keys) => {
        form.selectedRowKeys = keys
    },
}))

function onOpen() {
    form.selectedRowKeys = []
    form.highFirmwareVersion = ''
    form.otaUrl = ''
    form.otaMd5 = null
    form.otaSize = null
    availableLicenses.value = []
    loadAvailableLicenses()
}

async function loadAvailableLicenses() {
    try {
        const res = await getFirmwareTestLicenseAvailableAPI(props.row?.id, 2)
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

function formatTime(val) {
    return val ? dayjs.unix(val).format('YYYY-MM-DD HH:mm:ss') : '-'
}

function handleFirmwareUploadSuccess(file) {
    if (!file || !file.raw) {
        message.warning('文件读取失败，请重新上传');
        return;
    }
    md5Computing.value = true;
    getFileMd5(file.raw).then(md5 => {
        form.otaMd5 = md5;
    }).catch(() => {
        message.warning('文件MD5计算失败，请重新上传');
    }).finally(() => {
        md5Computing.value = false;
    });
    form.otaSize = file.size;
}

async function handleConfirm() {
    if (md5Computing.value) {
        message.warning('文件MD5计算中，请稍候');
        return;
    }
    await formRef.value.validate();
    // 由选中的 row-key（id）反查 license，提交给后端
    const selectedLicenses = availableLicenses.value
        .filter(item => form.selectedRowKeys.includes(item.id))
        .map(item => item.license)
    if (selectedLicenses.length === 0) {
        message.warning('请至少勾选一个 License');
        return;
    }
    loading.value = true;
    try {
        const res = await firmwareTestOTAAppendAPI({
            firmwareId: props.row?.id,
            licenses: selectedLicenses,
            highFirmwareVersion: form.highFirmwareVersion,
            otaUrl: form.otaUrl,
            otaMd5: form.otaMd5,
            otaSize: form.otaSize
        });
        if (res.code === 0) {
            message.success('添加成功');
            visible.value = false;
            emit('success');
        }
    } catch {
        message.error('操作异常');
    } finally {
        loading.value = false;
    }
}
</script>
