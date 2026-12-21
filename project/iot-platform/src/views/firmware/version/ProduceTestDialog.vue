<template>
    <a-modal v-model:open="visible" title="修改生产测试项" :width="600" destroy-on-hidden>
        <a-form ref="formRef" :model="form" layout="vertical" :rules="rules">
            <a-spin :spinning="loading">
                <!-- 生产测试项 -->
                <a-form-item label="生产测试项" name="produceTest">
                    <a-checkbox-group v-model:value="form.produceTest">
                        <a-row :gutter="0">
                            <a-col :span="8" v-for="item in testList" :key="item.value">
                                <a-checkbox :value="parseInt(`${item.value}`)">{{ item.key }}</a-checkbox>
                            </a-col>
                        </a-row>
                    </a-checkbox-group>
                </a-form-item>
            </a-spin>
        </a-form>
        <template #footer>
            <a-button @click="visible = false"><template #icon><CloseOutlined /></template>取消</a-button>
            <a-button type="primary" :loading="saving" @click="handleSave"><template #icon><SaveOutlined /></template>保存</a-button>
        </template>
    </a-modal>
</template>

<script setup>
import { ref, watch } from 'vue'
import { App } from 'antdv-next'
import { CloseOutlined, SaveOutlined } from '@antdv-next/icons'
import { getFirmwareDetailAPI, updateFirmwareAPI } from '@/api/productManage/firmware.js'
import { getSystemConfigList } from '@/api/common.js'
import { getFileMd5 } from '@/utils'

const { message } = App.useApp()

const props = defineProps({
    firmwareId: { type: [Number, String], default: null },
})

const visible = defineModel({ type: Boolean, default: false })
const emit = defineEmits(['success'])

const formRef = ref(null)
const loading = ref(false)
const saving = ref(false)
const testList = ref([])
const firmwareVersion = ref('')

const form = ref({
    produceTest: [],
    isOta: 0,
    highFirmwareVersion: '',
    otaUrl: null,
    otaMd5: null,
    otaSize: null,
})

const rules = {
    produceTest: [{ required: true, message: '请至少选择一项生产测试项', trigger: 'change', type: 'array', min: 1 }],
    highFirmwareVersion: [{
        validator: (_, value) => {
            if (form.value.isOta === 1 && !value) {
                return Promise.reject(new Error('请输入迭代版本号'))
            }
            return Promise.resolve()
        },
        trigger: 'blur',
    }],
}

watch(visible, async (val) => {
    if (!val || !props.firmwareId) return
    loading.value = true
    try {
        await Promise.all([fetchDetail(), fetchTestList()])
    } finally {
        loading.value = false
    }
})

async function fetchDetail() {
    const res = await getFirmwareDetailAPI(props.firmwareId)
    if (res.code === 0 && res.data) {
        const d = res.data
        firmwareVersion.value = d.firmwareVersion || ''
        let produceTest = []
        if (d.produceTest) {
            try { produceTest = JSON.parse(d.produceTest) } catch { produceTest = [] }
        }
        form.value = {
            produceTest: Array.isArray(produceTest) ? produceTest : [],
            isOta: d.isOta || 0,
            highFirmwareVersion: d.highFirmwareVersion || '',
            otaUrl: d.otaUrl || null,
            otaMd5: d.otaMd5 || null,
            otaSize: d.otaSize || null,
        }
    }
}

async function fetchTestList() {
    const res = await getSystemConfigList('produce_order_test_item')
    if (res.code === 0) {
        testList.value = res.data || []
    }
}

function handleOtaUploadSuccess(file) {
    if (!file || !file.raw) {
        message.warning('文件读取失败,请重新上传')
        return
    }
    getFileMd5(file.raw)
        .then((md5) => { form.value.otaMd5 = md5 })
        .catch(() => { message.warning('文件读取失败,请重新上传') })
    form.value.otaSize = file.size
    const url = file.response.data.fileUrl
    form.value.otaUrl = new URL(url, location.origin).href
}

async function handleSave() {
    await formRef.value.validate()
    saving.value = true
    try {
        const params = {
            id: parseInt(props.firmwareId),
            produceTest: JSON.stringify(form.value.produceTest),
            isOta: form.value.isOta,
            highFirmwareVersion: form.value.isOta === 1 ? form.value.highFirmwareVersion : undefined,
            otaUrl: form.value.isOta === 1 ? form.value.otaUrl : undefined,
            otaMd5: form.value.isOta === 1 ? form.value.otaMd5 : undefined,
            otaSize: form.value.isOta === 1 ? form.value.otaSize : undefined,
        }
        const res = await updateFirmwareAPI(params)
        if (res.code === 0) {
            message.success('保存成功')
            visible.value = false
            emit('success')
        }
    } catch (e) {
        message.error('保存失败')
        console.error(e)
    } finally {
        saving.value = false
    }
}
</script>

<style lang="scss" scoped>
.ota-check-row {
    display: flex;
    align-items: center;
    margin-bottom: 18px;
    padding: 8px 0;

    .ota-label {
        font-weight: 500;
        color: #409eff;
    }

    .ota-desc {
        color: #909399;
        font-size: 13px;
        margin-left: 4px;
    }
}

.label-desc {
    color: #909399;
    font-size: 12px;
    font-weight: normal;
}
</style>
