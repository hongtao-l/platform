<script setup>
import { ref, computed } from 'vue'
import MallUserGroup from './mall.vue'
import RecommendedUserGroup from './recommended.vue'
import ActivityUserGroup from './activity.vue'
import AdUserGroup from './ad.vue'

const activeTab = ref('mall')

const tabItems = computed(() => [
    { key: 'mall', label: '商城用户分群' },
    { key: 'recommend', label: '推荐用户分群' },
    { key: 'activity', label: '活动用户分群' },
    { key: 'ad', label: '广告用户分群' },
])
</script>

<template>
    <hm-container>
        <a-card variant="borderless">
            <a-tabs v-model:active-key="activeTab" :items="tabItems" />
            <div v-show="activeTab === 'mall'"><MallUserGroup /></div>
            <div v-show="activeTab === 'recommend'"><RecommendedUserGroup /></div>
            <div v-show="activeTab === 'activity'"><ActivityUserGroup /></div>
            <div v-show="activeTab === 'ad'"><AdUserGroup /></div>
        </a-card>
    </hm-container>
</template>
