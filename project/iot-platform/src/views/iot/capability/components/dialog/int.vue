<template>
    <a-space size="0">
        <a-form-item label="取值范围" :style="{ marginBottom: '24px' }" />
        <a-form-item :name="[...modelPath, 'Min']" :rules="[rules.Min]">
            <a-input-number v-model:value="json.Min" :precision="0" placeholder="请输入最小值" style="width: 200px" />
        </a-form-item>
        <span class="block text-center mb-24 ml-8 mr-8">~</span>
        <a-form-item :name="[...modelPath, 'Max']" :rules="[rules.Max]">
            <a-input-number v-model:value="json.Max" :precision="0" placeholder="请输入最大值" style="width: 200px" />
        </a-form-item>
    </a-space>

    <a-form-item label="步长" :name="[...modelPath, 'Step']">
        <a-input-number v-model:value="json.Step" :precision="0" placeholder="请输入步长" style="width: 200px" />
    </a-form-item>
    <a-form-item label="单位" :name="[...modelPath, 'Unit']">
        <a-input v-model:value="json.Unit" placeholder="请输入单位名称, 比如（个）" />
    </a-form-item>
    <a-form-item label="默认值" :name="[...modelPath, 'DefaultValue']">
        <a-textarea :rows="5" v-model:value="json.DefaultValue" placeholder="请输入默认值" style="width: 400px" />
    </a-form-item>
</template>
<script setup>
import { inject } from 'vue'
const json = defineModel("json")
const modelPath = inject('modelPath', [])

const rules = {
    // 校验值直接取自 json.value（v-model 绑定的响应式对象），避免表单 store 与动态组件 v-model 不同步
    Min: {
        validator: (_, __) => {
            const v = json.value.Min
            if (v === null || v === undefined || v === '') return Promise.reject(new Error("请输入最小值"))
            return Promise.resolve()
        },
        trigger: ['change', 'blur']
    },
    Max: {
        validator: (_, __) => {
            const v = json.value.Max
            if (v === null || v === undefined || v === '') return Promise.reject(new Error("请输入最大值"))
            return Promise.resolve()
        },
        trigger: ['change', 'blur']
    },
    AccessMode: {
        required: true,
        validator: (_, value) => {
            if (!json.value.AccessMode) return Promise.reject(new Error("请选择读写类型"))
            return Promise.resolve()
        },
        trigger: 'change'
    }
}
</script>
<style scoped>
.text-center {
    text-align: center;
}
</style>
