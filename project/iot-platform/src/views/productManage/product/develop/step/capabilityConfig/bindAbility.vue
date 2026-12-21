<template>
    <div>
        <div>
            <div class="mb-10 mt-24 flex items-center">
                <a-tooltip title="由平台提供的标准功能定义，可直接选用，与固件、APP控制台面板相关" placement="top">
                    <h3 class="flex items-center">
                        标准能力
                        <QuestionCircleOutlined class="ml-1" />
                    </h3>
                </a-tooltip>
                <a-button v-if="!disabled && productInfo.productSourceType !== 2" type="primary" class="ml-auto"
                    @click="standardShow = true">
                    <template #icon><PlusOutlined /></template>
                    添加标准能力
                </a-button>
            </div>
            <AbilityTable :preview="disabled" v-model:selectedList="standardTable.selected" :category-id="categoryId"
                @delete="row => { if (disabled) return; standardTable.optional.push({ ...row }) }" />
        </div>
        <div>
            <div class="mb-10 mt-24 flex items-baseline">
                <a-tooltip title="如果你的产品功能不在标准功能中，可以添加自定义功能。在物模型管理-能力库中可以管理您自己定义的功能" placement="top">
                    <h3 class="mr-24 flex items-center">
                        自定义能力
                        <QuestionCircleOutlined class="ml-1" />
                    </h3>

                </a-tooltip>
                <span>您所定义的每一个功能，都与固件、APP控制台面板相关</span>
                <a-button v-if="!disabled && productInfo.productSourceType !== 2" type="primary" class="ml-auto"
                    @click="customShow = true">
                    <template #icon><PlusOutlined /></template>
                    添加自定义能力
                </a-button>
            </div>
            <AbilityTable :preview="disabled" v-model:selectedList="customTable.selected"
                :category-id="categoryId"
                @delete="row => { if (disabled) return; customTable.optional.push({ ...row }) }" />
        </div>

        <MoveAbilityTanster v-model:show="standardShow" :no-select-data="standardTable.optional"
            v-model:select-data="standardTable.selected" />
        <MoveAbilityTanster v-model:show="customShow" :no-select-data="customTable.optional"
            v-model:select-data="customTable.selected">
            <template #header>
                <a-button class="mb-12" type="primary" @click="addCustomShow = true">
                    <template #icon><PlusOutlined /></template>
                    添加自定义能力
                </a-button>
            </template>
        </MoveAbilityTanster>
        <addAbility v-model:show="addCustomShow" :module="currentModule"
            :company-id="productInfo.companyId" @success="addAbilitySuccess" />
    </div>
</template>


<script setup>
import { watch, ref, computed, inject } from 'vue'
import { useRoute } from 'vue-router'
import MoveAbilityTanster from '@/views/iot/components/moveAbilityTanster.vue';
import addAbility from "@/views/iot/capability/custom/addAbility.vue"
import AbilityTable from '@/views/iot/components/abilityTable.vue';
import { QuestionCircleOutlined, PlusOutlined } from '@antdv-next/icons'

// Props
const { productInfo = {} } = defineProps(["productInfo"])
const emit = defineEmits(['refresh'])

// 注入全局禁用状态和 categoryId（若上层未提供则默认为可编辑）
const productDevelopCtx = inject('productDevelop', { disabled: ref(false), categoryId: ref('') })
const disabled = productDevelopCtx.disabled
const categoryId = productDevelopCtx.categoryId

// 通过 defineModel 绑定到父级组件
const standardTable = defineModel("standardTable", { default: () => ({ optional: [], selected: [] }) })
const customTable = defineModel("customTable", { default: () => ({ optional: [], selected: [] }) })

// 路由和状态
const route = useRoute()
// 
// 对话框显示状态
const standardShow = ref(false);
const customShow = ref(false);
const addCustomShow = ref(false);

// 当前模块
const currentModule = ref({ id: 0 });
function addAbilitySuccess() {
    console.log("新增成功")
    // 通知父组件刷新能力列表
    emit('refresh')
}
</script>

<style lang="scss" scoped>
/* 这里可以添加组件特定的样式 */
</style>
