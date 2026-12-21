<template>
  <income-drawer v-model="visible" />
</template>

<script setup>
import { ref, onMounted } from "vue";
import IncomeDrawer from "./components/IncomeDrawer.vue";

const visible = ref(false);

onMounted(() => {
  visible.value = true;
});
</script>
