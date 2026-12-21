<template>
    <a-card class="mb-12" :loading="categoryLoading">
        <div class="header-box">
            <a-tooltip :title="currentCategory.name">
                <span class="header-title">{{ currentCategory.name }}</span>
            </a-tooltip>
            <a-dropdown :trigger="['click']" :menu="{ items: categoryMenuItems, onClick: ({ key }) => switchCategory(categoryList[Number(key)]) }">
                <a-button type="link" class="header-link">
                    <template #icon><SwapOutlined /></template>
                    切换类目
                </a-button>
            </a-dropdown>
        </div>
        <div class="header-desc">
            切换不同类目，管理物模型基础/高级能力
        </div>
    </a-card>
</template>
<script setup>
import { SwapOutlined } from '@antdv-next/icons'
import { getIotCategoryList } from '@/api/iot/category';
import { computed } from 'vue';

function switchCategory(e) {
    currentCategory.value = e
    // 这里写切换类目的逻辑
}

const categoryLoading = ref(true)
const currentCategory = ref({ name: " " });
const categoryList = ref([])

const categoryMenuItems = computed(() => categoryList.value.map((item, index) => ({
    key: String(index),
    label: item.name,
})))

async function getCategoryList() {
    try {
        categoryLoading.value = true

        const res = await getIotCategoryList()
        if (res.code === 0) {
            categoryList.value = res.data
            if (res.data.length > 0) {
                currentCategory.value = res.data[0]
            } else {
                emit("check", {})
            }
        }
    } finally {
        emit("check", {})
        categoryLoading.value = false
    }
}
const emit = defineEmits(["check"])
getCategoryList()
watch(currentCategory, () => {
    emit("check", currentCategory.value)
})
</script>

<style lang="scss" scoped>
.header-box {
    display: flex;
    align-items: center;
    margin-bottom: 6px;
}

.header-title {
    font-size: 18px;
    font-weight: 600;
    min-width: 54px;
    max-width: 250px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    margin-right: 10px;
    height: 23px;
}

.header-link {
    font-size: 14px;
    cursor: pointer;
}

.header-desc {
    color: #909399;
    font-size: 14px;
    margin-left: 2px;
}
</style>
