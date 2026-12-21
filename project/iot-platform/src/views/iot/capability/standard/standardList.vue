<template>
    <a-spin :spinning="loading" :classes="{ root: 'ability-module-spin' }">
        <div class="ability-module">
            <div class="ability-header">
                <a-tooltip title="可以根据能力的应用范围创建能力模块，对能力进行分类管理，未分类的能力将统一在“未分类”模块进行管理" placement="top">
                    <div class="ability-title flex items-center">能力模块 <QuestionCircleOutlined class="ml-1" />
                    </div>
                </a-tooltip>
                <a-tooltip title="新增能力模块" placement="top" v-if="app.isPlatform">
                    <a-button type="primary" size="small" shape="circle" :disabled="addFlag" @click="handleAdd">
                        <template #icon>
                            <PlusOutlined />
                        </template>
                    </a-button>
                </a-tooltip>
            </div>
            <div class="ability-list">
                <template v-if="modules.length">
                    <div v-for="item in modules" :key="item.id" :class="['ability-item', { active: isActive(item) }]"
                        @click="handleSelect(item)">
                        <div class="item-main">
                            <span class="item-title">{{ item.name }}</span>
                            <a-dropdown v-if="app.isPlatform" :trigger="['click']" :menu="{ items: moduleMenuItems }" @menu-click="handleModuleMenuClick">
                                <span class="module-more-btn" @click.stop>
                                    <MoreOutlined />
                                </span>
                            </a-dropdown>
                        </div>
                        <div class="item-count">{{ item.Identifier }}</div>
                    </div>
                </template>
                <a-empty v-else :styles="{ image: { height: '80px' } }">
                    <template #description>
                        <p style="color: #909399; font-size: 14px;">暂无能力模块</p>
                    </template>
                    <a-button v-if="app.isPlatform" type="primary" @click="handleAdd"
                        :disabled="addFlag"><template #icon><PlusOutlined /></template>添加能力模块</a-button>
                </a-empty>
            </div>
        </div>
    </a-spin>
    <AddStandard v-model:show="showDialog" :category :tableRow="checkModule" @success="loadStandard" />
</template>

<script setup>
import { computed, ref } from 'vue'
import { PlusOutlined, MoreOutlined, QuestionCircleOutlined } from '@antdv-next/icons'
import { deleteIotCategorModule, getIotCategorModuleList } from '@/api/iot/standard'
import AddStandard from './addStandard.vue'
import { App } from 'antdv-next'
import { useAppStore } from "@/stores/app"
import { useIotCategoryNameStore } from '@/stores/IotCategortyNameMap.js'

const { message, modal } = App.useApp()

const app = useAppStore()
const categoryStore = useIotCategoryNameStore()
const { category = {} } = defineProps(["category"])
const loading = ref(true)
const modules = ref([])
const showDialog = ref(false)
const activeModule = ref({id:0})
const checkModule = ref({}); // 给编辑新增用的,
let currentActionItem = null

const moduleMenuItems = [
    { key: 'edit', label: '编辑' },
    { key: 'delete', label: '删除' },
]
function isActive(item) {
    return activeModule.value?.id === item.id
}
const addFlag = computed(() => !category?.id)

function handleSelect(item) {
    activeModule.value = item;
    emit("check", item)
}

function handleAdd() {
    // 新增能力模块逻辑
    checkModule.value = {};
    showDialog.value = true;
}

function editModule(item) {
    // 编辑逻辑
    checkModule.value = JSON.parse(JSON.stringify(item));
    showDialog.value = true;
}

async function deleteModule(item) {
    loading.value = true
    const result = await deleteIotCategorModule(item.id);
    if (result && result.code === 0) {
        message.success("删除成功")
        await loadStandard();
    }
}

function handleModuleMenuClick({ key }) {
    const item = currentActionItem
    if (!item) return
    if (key === 'edit') editModule(item)
    else if (key === 'delete') {
        modal.confirm({
            title: '警告',
            content: '你确认删除此能力模块吗？',
            okText: '确认',
            cancelText: '取消',
            okButtonProps: { danger: true },
            onOk: () => deleteModule(item),
        })
    }
}
const emit = defineEmits(["check"]);
async function loadStandard() {
    try {
        loading.value = true;
        const result = await getIotCategorModuleList(category.id);
        if (result.code !== 0) return;
        modules.value = [{ id: 0, name: '全部', }, ...result.data];
        if (result.data.length > 0) {
            let current = modules.value[0]
            if (checkModule.value) {
                const check = modules.value.find(e => e.id === checkModule.value.id)
                if (check) current = check
            }
            activeModule.value = current
        }
        // 更新 Pinia store 缓存
        if (category.id) {
            await categoryStore.updateCategory(category.id);
        }
        return modules.value ? modules.value : []
    } finally {
        emit("check", activeModule.value)
        loading.value = false
    }
}
defineExpose({
    loadStandard
})
</script>

<style scoped lang="scss">
.ability-module-spin {
    display: block;
}

.ability-module {
    background: #fff;
    border-radius: 8px;
    padding: 22px 16px 16px 16px;
    border: 1px solid #f0f2f5;
    width: 260px;
    min-height: 260px;
    box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.04);
    transition: box-shadow 0.2s;
}

.ability-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 18px;
}

.ability-title {
    font-weight: 700;
    font-size: 18px;
    color: #222;
    letter-spacing: 1px;
}

.ability-list {
    display: flex;
    flex-direction: column;
    gap: 14px;
    min-height: 200px;
}

.ability-item {
    background: #fafbfc;
    border: 1.5px solid #f0f2f5;
    border-radius: 8px;
    padding: 12px 18px 8px 18px;
    cursor: pointer;
    transition: all 0.2s;
    box-shadow: 0 1px 4px 0 rgba(51, 122, 255, 0.03);
    position: relative;

    &:hover {
        background: #f0f6ff;
        border-color: #b3d1ff;
    }

    .item-main {
        display: flex;
        align-items: center;
        justify-content: space-between;
    }

    .item-title {
        font-size: 16px;
        color: #222;
        font-weight: 500;
        letter-spacing: 0.5px;
    }

    .item-count {
        font-size: 14px;
        color: #337aff;
        font-weight: 600;
        margin-top: 4px;
        margin-left: 2px;
        letter-spacing: 0.5px;
    }

    .module-more-btn {
        color: #909399;
        padding: 2px 4px;
        border-radius: 4px;
        cursor: pointer;

        &:hover {
            color: #337aff;
            background: #337aff14;
        }
    }

    &.active {
        background: linear-gradient(90deg, #337aff 0%, #5a8fff 100%);
        border-color: #337aff;
        box-shadow: 0 4px 16px 0 rgba(51, 122, 255, 0.10);

        .item-title,
        .item-count {
            color: #fff;
            text-shadow: 0 1px 4px rgba(51, 122, 255, 0.10);
        }

        .module-more-btn {
            color: #fff;
            background: #337aff44;
        }
    }
}
</style>
