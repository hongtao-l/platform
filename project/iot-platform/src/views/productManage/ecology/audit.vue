<template>
    <a-modal v-model:open="show" title="审核操作" :width="400" :mask="{ closable: false }">
        <a-form :model="form" ref="formRef" :label-col="{ flex: '100px' }">
            <a-form-item label="审核是否通过" name="approved">
                <a-radio-group v-model:value="form.approved">
                    <a-radio :value="true">是</a-radio>
                    <a-radio :value="false">否</a-radio>
                </a-radio-group>
            </a-form-item>
        </a-form>
        <template #footer>
            <a-button @click="show = false" :disabled="loading"><template #icon><CloseOutlined /></template>取消</a-button>
            <a-button type="primary" @click="submit" :loading="loading" :disabled="loading"><template #icon><CheckOutlined /></template>确定</a-button>
        </template>
    </a-modal>
</template>

<script setup>
import { CheckOutlined, CloseOutlined } from '@antdv-next/icons'

import { ref, watch } from 'vue'
const show = defineModel('show', { default: false })
const formRef = ref(null)
const { row } = defineProps(["row"])
const emit = defineEmits(["success"])
const form = ref({ approved: true })
const loading = ref(false)

// 打开时重置审核结果，防止上次选择残留
watch(show, (val) => {
    if (val) form.value.approved = true
})

async function submit() {
    loading.value = true
    try {
        await formRef.value?.validate();
        const res = await ecoProductAudit(row.id, form.value.approved ? 2 : 3)
        if (res.code === 0) {
            emit("success")
            show.value = false
        }
    } finally {
        loading.value = false
    }
}
</script>
