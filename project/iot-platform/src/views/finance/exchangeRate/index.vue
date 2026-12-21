<script setup>
import PackageRate from './components/PackageRate.vue'
import WithdrawRate from './components/WithdrawRate.vue'
</script>

<template>
    <hmContainer>
        <div class="text-18 font-600 mb-16">汇率管理</div>
        <PackageRate class="mb-20" />
        <WithdrawRate />
    </hmContainer>
</template>
