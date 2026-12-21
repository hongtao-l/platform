<template><CapabilityCard :name="name" :item="item"><slot /></CapabilityCard></template>
<script setup>
import CapabilityCard from '../CapabilityCard.vue'
defineProps({ name: String, item: Object })
</script>
