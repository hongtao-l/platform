<template>
    <a-modal
        v-model:open="visible"
        title="新增关联产品"
        :width="500"
        destroy-on-hidden
    >
        <div class="mb-16 text-gray-500 text-14">
            说明：支持添加该配网单元中的配网模式产品，可多选
            <span v-if="modeNames.length" class="text-blue-500">
                （{{ modeNames.join('、') }}）
            </span>
        </div>

        <a-select
            v-model:value="selectedProductIds"
            mode="multiple"
            show-search
            placeholder="请选择产品"
            style="width: 100%"
            :loading="loading"
            :options="productOptions"
            :option-filter-prop="['productName', 'productId']"
            :field-names="{ label: 'productName', value: 'productId' }"
        >
            <template #optionRender="{ option }">
                <div class="flex justify-between items-center w-full">
                    <span>{{ option.data?.productName || option.label }}</span>
                    <span class="text-gray-400 text-12">{{ option.data?.productId || option.value }}</span>
                    <a-tag v-if="option.data?.isAssociated" color="default" class="ml-8">已关联</a-tag>
                </div>
            </template>
        </a-select>

        <template #footer>
            <a-space>
                <a-button @click="visible = false"><template #icon><CloseOutlined /></template>取消</a-button>
                <a-button type="primary" :loading="submitting" @click="handleConfirm"><template #icon><CheckOutlined /></template>确定</a-button>
            </a-space>
        </template>
    </a-modal>
</template>

<script setup>
import { CheckOutlined, CloseOutlined } from '@antdv-next/icons'

import { ref, watch, computed } from 'vue'
import { App } from 'antdv-next'
import { listNetworkConfigProductOptions, addNetworkConfigProduct } from '@/api/productManage/networkUnit'

const { message } = App.useApp()

const modeMap = {
    1: 'AP', 2: '声音', 4: 'SmartLink', 8: '摄像机识别二维码',
    16: '局域网', 32: 'App扫码', 256: '蓝牙',
}

const props = defineProps({
    configData: { type: Object, required: true },
})
const emit = defineEmits(['refresh'])
const visible = defineModel('visible', { type: Boolean, default: false })

const modeNames = computed(() => {
    if (!props.configData.setModes) return []
    return props.configData.setModes.map(m => modeMap[m] || m)
})

const loading = ref(false)
const submitting = ref(false)
const selectedProductIds = ref([])
const productOptions = ref([])

const loadProductOptions = async () => {
    loading.value = true
    try {
        const res = await listNetworkConfigProductOptions({
            configId: props.configData.id,
        })
        if (res.code === 0) {
            // 已关联的产品禁止再次选择
            productOptions.value = (res.data.list || []).map(p => ({ ...p, disabled: p.isAssociated }))
        }
    } catch { } finally {
        loading.value = false
    }
}

watch(visible, (val) => {
    if (val) {
        selectedProductIds.value = []
        productOptions.value = []
        loadProductOptions()
    }
})

const handleConfirm = async () => {
    if (selectedProductIds.value.length === 0) {
        message.warning('请选择产品')
        return
    }
    submitting.value = true
    try {
        await addNetworkConfigProduct({
            configId: props.configData.id,
            productIds: selectedProductIds.value,
        })
        message.success('产品已关联')
        visible.value = false
        emit('refresh')
    } catch { } finally {
        submitting.value = false
    }
}
</script>
