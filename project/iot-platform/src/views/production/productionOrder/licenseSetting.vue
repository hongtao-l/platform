<template>
    <a-modal v-model:open="show" title="授权不足策略" :width="680" :mask="{ closable: false }" destroy-on-hidden
        @ok="handleConfirm" :confirm-loading="submitting">
        <a-form :label-col="{ flex: '110px' }" class="mt-8">
            <a-form-item label="生产授权提醒">
                <a-radio-group v-model:value="form.isLicenseAlarm" option-type="button" button-style="solid"
                    :options="[{ value: 0, label: '关闭' }, { value: 1, label: '开启' }]" />
            </a-form-item>
            <template v-if="form.isLicenseAlarm === 1">
                <a-form-item label="授权剩余">
                    <a-radio-group v-model:value="form.licenseRemainType" option-type="button" button-style="solid"
                        class="mr-8"
                        :options="[{ value: 0, label: '具体数量' }, { value: 1, label: '占工单比例' }]" />
                    <a-input-number v-model:value="form.licenseRemainCount" :min="0"
                        :max="form.licenseRemainType === 1 ? 100 : undefined" style="width: 150px;" />
                    <span class="ml-4">{{ form.licenseRemainType === 0 ? '个' : '%' }}</span>
                </a-form-item>
            </template>
        </a-form>
    </a-modal>
</template>

<script setup>
import { ref, watch } from 'vue'
import { App } from 'antdv-next'
import { updateLicenseAlarmAPI } from '@/api/production/order.js'

const { message } = App.useApp()

const props = defineProps({
    order: { type: Object, default: () => ({}) }
})

const emit = defineEmits(['success'])
const show = defineModel('show', { type: Boolean, default: false })
const submitting = ref(false)

const form = ref({
    isLicenseAlarm: 0,
    licenseRemainType: 1,
    licenseRemainCount: 5,
})

watch(() => props.order, (row) => {
    if (row && row.orderId) {
        form.value = {
            isLicenseAlarm: row.isLicenseAlarm,
            licenseRemainType: row.licenseRemainType,
            licenseRemainCount: row.licenseRemainCount,
        }
    }
}, { immediate: true })

async function handleConfirm() {
    submitting.value = true
    try {
        const res = await updateLicenseAlarmAPI({
            orderId: props.order.orderId,
            ...form.value,
        })
        if (res?.code === 0) {
            message.success('设置成功')
            show.value = false
            emit('success')
        }
    } catch (error) {
        console.error('设置失败:', error)
        message.error('设置失败')
    } finally {
        submitting.value = false
    }
}
</script>
