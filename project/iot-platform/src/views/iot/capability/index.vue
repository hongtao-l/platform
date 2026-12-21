<template>
    <hmContainer>
        <Top @check="checkCategory" />
        <a-card variant="borderless">
            <a-tabs v-model:active-key="form.share_type" :items="tabItems" @change="getCapabilityList">
                <template #contentRender="{ item }">
                    <template v-if="item.key === '1'">
                        <Standard ref="StandardInst" :category="currentCategory" />
                    </template>
                    <template v-else-if="item.key === '3'">
                        <Custom ref="CustomInst" :category="currentCategory" />
                    </template>
                </template>
            </a-tabs>
        </a-card>
    </hmContainer>
</template>
<script setup>
import Standard from './standard/index.vue';
// import Advanced from './advanced/index.vue';
import Custom from './custom/index.vue';
import Top from '../components/topCategory.vue';
import { nextTick, watch, ref, computed } from 'vue';
import { useAppStore } from '@/stores/app';
const app = useAppStore();
function getCapabilityList() {
    
}
const tabItems = computed(() => {
    const items = [{ key: '1', label: '标准能力' }]
    if (app.isCompany) {
        items.push({ key: '3', label: '自定义能力' })
    }
    return items
})
const StandardInst = ref(null);
const AdvancedInst = ref(null);
const currentCategory = ref({})
async function checkCategory(e) {
    currentCategory.value = JSON.parse(JSON.stringify(e))
}
const form = ref({
    share_type: "1"
})
</script>
<style scoped></style>
