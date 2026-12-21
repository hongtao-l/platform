<template>
    <hmContainer hide-title>
        <a-card variant="borderless">
            <editHeader title="管理发票信息与接收方式" />
            <a-tabs v-model:active-key="activeTab" :items="tabItems">
                <template #contentRender="{ item }">
                    <a-alert v-if="item.key === 'top'" type="info" show-icon :closable="false">
                        <template #title>
                            <span class="color-#f07f30">鹤梦云平台的发票抬头</span>，企业提现/划转给平台开票时，会以此发票抬头信息为开票信息。
                        </template>
                    </a-alert>
                    <a-alert v-else-if="item.key === 'receive'" type="info" show-icon :closable="false">
                        <template #title>
                            <span class="color-#f07f30">
                                鹤梦云平台的收票地址</span>，企业给平台开纸质发票，会以此作为邮寄地址。
                        </template>
                    </a-alert>
                </template>
            </a-tabs>
        </a-card>
        <keep-alive>
            <component :is="activeTabComponent" />
        </keep-alive>
    </hmContainer>
</template>

<script setup>
import editHeader from '@/components/editHeader/index.vue';
import top from './top.vue';
import receive from './receive.vue';
import { ref, computed } from 'vue';
const activeTab = ref('top');
const tabItems = [
    { key: 'top', label: '发票信息' },
    { key: 'receive', label: '接收方式' },
];
const activeTabComponent = computed(() => {
    return activeTab.value === 'top' ? top : receive;
});
</script>

<style scoped lang="scss"></style>
