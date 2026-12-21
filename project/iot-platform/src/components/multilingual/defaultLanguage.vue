<template>
    <a-select v-model:value="currentLanguage" :options="languageOptions" />
</template>

<script setup>
const currentLanguage = defineModel();
import language from "./language.json"
const languages = ref(language)

// 由数据派生 select options（skill 推荐 :options 写法）
const languageOptions = computed(() => languages.value.map(item => ({ value: item.value, label: item.label })))
</script>
