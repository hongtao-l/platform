<template>
    <HmContainer>
        <a-card>
            <AuditList :status="2" />
        </a-card>
    </HmContainer>
</template>

<script setup>
import HmContainer from '@/layouts/hmContainer.vue'
import AuditList from './auditList.vue'
</script>
