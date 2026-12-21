<script setup>
import { ref } from 'vue'
import RechargeAuditTable from './components/RechargeAuditTable.vue'
import RechargeAccountTable from './components/RechargeAccountTable.vue'

const activeTab = ref('audit')

const tabItems = [
    { key: 'audit', label: '充值审核' },
    { key: 'account', label: '充值账户' },
]
</script>

<template>
    <hmContainer>
        <a-card variant="borderless">
            <a-tabs v-model:active-key="activeTab" :items="tabItems">
                <template #contentRender="{ item }">
                    <RechargeAuditTable v-if="item.key === 'audit'" />
                    <RechargeAccountTable v-else />
                </template>
            </a-tabs>
        </a-card>
    </hmContainer>
</template>
