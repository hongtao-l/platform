<template>
    <a-form-item name="limitCardMerchant" label="限定卡商">
        <a-radio-group v-model:value="form.limitCardMerchant" :options="limitOptions" />
    </a-form-item>
    <a-form-item name="cards" label="指定卡商" v-if="form.limitCardMerchant == 1">
        <a-checkbox-group v-model:value="form.cards" :options="cardOptions" />
    </a-form-item>
</template>
<script setup>
import { ref, computed } from 'vue'
const form = defineModel("form")

const limitOptions = [
    { label: '限定卡商', value: 1 },
    { label: '取消限定', value: 0 },
]

const cardMerchants = ref([])
const cardOptions = computed(() => cardMerchants.value.map(item => ({ label: item.merchantName, value: item.id })))
import { getCardMerchantOptions } from "@/api/4G"
const getList = async () => {
    const res = await getCardMerchantOptions()
    cardMerchants.value = res.data.list
}
getList()
</script>
<style></style>
