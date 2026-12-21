<script setup>
import PackageForm from '../form.vue'

const show = defineModel('show', { default: false })
const props = defineProps({
    packageId: { type: Number, default: undefined },
    companyId: { type: String, default: '0' },
    defaultCategoryId: { type: Number, default: undefined },
})
const emit = defineEmits(['success'])

function handleSuccess() {
    show.value = false
    emit('success')
}

function handleCancel() {
    show.value = false
}
</script>

<template>
    <a-drawer v-model:open="show" :title="props.packageId ? '流量套餐详情' : '创建流量套餐'" :size="760" destroy-on-hidden>
        <PackageForm :package-id="props.packageId" :company-id="props.companyId"
            :default-category-id="props.defaultCategoryId" @success="handleSuccess" @cancel="handleCancel" />
    </a-drawer>
</template>

<style scoped>
:deep(.ant-drawer-body) {
    padding-top: 12px;
}
</style>
