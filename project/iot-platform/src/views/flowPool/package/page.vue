<script setup>
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import PackageForm from './form.vue'

const route = useRoute()
const router = useRouter()

const packageId = computed(() => (route.params.id ? Number(route.params.id) : undefined))
const pageTitle = computed(() => (packageId.value ? '流量套餐详情' : '创建流量套餐'))

function back() {
    router.push('/traffic/package')
}
</script>

<template>
    <hmContainer>
        <editHeader :title="pageTitle" back-fallback="/traffic/package" />
        <PackageForm :package-id="packageId" @success="back" @cancel="back" />
    </hmContainer>
</template>
