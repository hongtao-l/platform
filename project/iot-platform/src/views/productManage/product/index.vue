<template>
    <hmContainer>
        <a-card>
            <MyProduct :fixed-model-version="fixedModelVersion" />
        </a-card>
    </hmContainer>
</template>

<script setup>
import MyProduct from "./myProduct/index.vue"

// fixedModelVersion：1=原版产品（默认）；2=整机产品（新），由路由透传
const { fixedModelVersion = 1 } = defineProps(["fixedModelVersion"])
</script>

<style lang="scss" scoped></style>
