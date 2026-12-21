<template>
    <a-modal v-model:open="visible" title="修改运营方式" :width="420" destroy-on-hidden :mask="{ closable: true }">
        <div class="mode-info">
            <div class="mb-16">
                <span class="text-gray-500">系统平台：</span>
                <span>{{ getPlatformTypeText(data.platformType) }}</span>
            </div>
            <div class="mb-16">
                <span class="text-gray-500">当前运营方式：</span>
                <a-tag v-if="data.operationMode === 1" color="success">企业自运营</a-tag>
                <a-tag v-else-if="data.operationMode === 2" color="warning">平台代运营</a-tag>
                <span v-else>—</span>
            </div>
            <div>
                <span class="text-gray-500">新运营方式：</span>
                <a-radio-group v-model:value="form.newMode" :options="modeOptions" />
            </div>
        </div>
        <template #footer>
            <a-button @click="visible = false"><template #icon><CloseOutlined /></template>取消</a-button>
            <a-button type="primary" :loading="submitting" @click="handleSubmit"><template #icon><CheckOutlined /></template>确定</a-button>
        </template>
    </a-modal>
</template>

<script setup>
import { CheckOutlined, CloseOutlined } from '@antdv-next/icons'

import { ref, watch } from 'vue'
import { updateOperationMode } from '@/api/app/index'
import { App } from 'antdv-next'
import { platformTypeKV } from '../../merchant/enmu'

const { message } = App.useApp()

const visible = defineModel({ type: Boolean, default: false })

const props = defineProps({
    data: { type: Object, default: () => ({}) },
})

const emit = defineEmits(['success'])

const submitting = ref(false)
const form = ref({ newMode: 1 })

const modeOptions = [
    { label: '企业自运营', value: 1 },
    { label: '平台代运营', value: 2 },
]

const getPlatformTypeText = (type) => {
    return platformTypeKV[type] || '未知'
}

watch(visible, (val) => {
    if (val) {
        form.value = { newMode: props.data.operationMode ?? 1 }
    }
})

const handleSubmit = async () => {
    if (form.value.newMode === props.data.operationMode) {
        message.info('运营方式未变更')
        return
    }
    submitting.value = true
    try {
        const res = await updateOperationMode({
            id: props.data.id,
            operationMode: form.value.newMode,
        })
        if (res?.code === 0) {
            message.success('运营方式修改成功')
            visible.value = false
            emit('success')
        }
    } catch (error) {
        console.error('修改运营方式失败:', error)
        message.error('修改运营方式失败')
    } finally {
        submitting.value = false
    }
}
</script>
