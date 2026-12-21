<template>
    <div class="flex">
        <StandardList ref="StandardListInst" @check="handleModuleChange" :category />
        <div class="flex flex-col flex-1 ml-12">
            <a-spin :spinning="loading">
                <div class="mb-12">
                    <a-button v-hasPermi="'iot:capability:add'" type="primary" @click="handleAdd" :disabled="addFlag"><template #icon><PlusOutlined /></template>添加自定义能力</a-button>
                </div>
                <AbilityRenderTableColumn v-model:selectedList="tableData" :category-id="category.id">
                    <template #action="{ record }">
                        <a-space>
                            <a-button v-hasPermi="'iot:capability:edit'" type="link" @click="editRow(record)"><template #icon><EditOutlined /></template>编辑</a-button>
                            <a-popconfirm title="你确定要删除此能力吗?" @confirm="handleDelete(record)">
                                <a-button v-hasPermi="'iot:capability:delete'" type="link" danger><template #icon><DeleteOutlined /></template>删除</a-button>
                            </a-popconfirm>
                        </a-space>
                    </template>
                </AbilityRenderTableColumn>
                <a-pagination :current="page" :page-size="pageSize" :total="total" show-size-changer show-total
                    :show-quick-jumper="true"
                    @change="(p, s) => { page = p; pageSize = s; checkStandard(currentModule) }" />
            </a-spin>
        </div>
    </div>
    <addAbility v-model:show="show" :category :row="tableRow" :module="currentModule" :company-id="companyId"
        @success="() => checkStandard(currentModule)" />
</template>

<script setup>
import { DeleteOutlined, EditOutlined, PlusOutlined } from '@antdv-next/icons'

import StandardList from './standardList.vue';
import addAbility from "./addAbility.vue"
import { nextTick, watch } from 'vue';
import { deleteIotCategoCapability, getIotCategorCapabilityList } from '@/api/iot/custom.js';
import AbilityRenderTableColumn from '../../components/abilityRenderTableColumn.vue';
import { App } from 'antdv-next';
const { message } = App.useApp();
const { category = {} } = defineProps(["category"]);
const companyId = computed(() => category?.companyId)
const currentModule = ref();
const show = ref(false)
const StandardListInst = ref();
const addFlag = computed(() => !(category?.id && currentModule.value))
const tableRow = ref()
function handleAdd() {
    // 新增能力模块逻辑
    show.value = true;
    tableRow.value = undefined
}
const tableData = ref([])
const loading = ref(true)
const page = ref(1)
const pageSize = ref(10)
const total = ref(0)
// 切换能力模块属于筛选变更，必须回到第 1 页：否则会带着旧页码请求，切换后结果不足该页时列表空白
// （checkStandard 同时被翻页 @change 复用，故不能在函数内部重置页码）
function handleModuleChange(module) {
    page.value = 1
    checkStandard(module)
}
async function checkStandard(module) {
    try {
        if (!module) return
        loading.value = true;
        currentModule.value = module
        const result = await getIotCategorCapabilityList(category.id, module.id,{page: page.value, pageSize: pageSize.value});
        if (result.code === 0) {
            tableData.value = result.data.list
            total.value = result.data.page.totalCount
        }
    } finally {
        loading.value = false
    }
}
watch(() => category, async (newVal) => {
    loading.value = true
    await nextTick()
    await StandardListInst.value.loadStandard();
})

async function handleDelete(row) {
    const res = await deleteIotCategoCapability(row.id);
    if (res.code === 0) {
        message.success('删除成功')
        checkStandard(currentModule.value)
    }
}

function editRow(row) {
    tableRow.value = row;
    show.value = true;
}
</script>

<style scoped lang="scss"></style>
