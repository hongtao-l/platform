<script setup>
import { ref } from 'vue'
import { App } from 'antdv-next'
import CustomerInfoDisplay from './CustomerInfoDisplay.vue'
import CustomerEditForm from './CustomerEditForm.vue'

const { message } = App.useApp()

const props = defineProps({ companyId: String, detail: Object, canEdit: Boolean })
const emit = defineEmits(['refresh'])

const editing = ref(false)

function enterEdit() { editing.value = true }
function cancelEdit() { editing.value = false }
function handleSaved() {
  editing.value = false
  message.success('保存成功')
  emit('refresh')
}

defineExpose({ enterEdit })
</script>

<template>
  <div>
    <CustomerInfoDisplay v-if="!editing" :detail="detail" :company-id="companyId" :can-edit="canEdit" @edit="enterEdit" />
    <CustomerEditForm v-else :company-id="companyId" :detail="detail" @success="handleSaved" @cancel="cancelEdit" />
  </div>
</template>
