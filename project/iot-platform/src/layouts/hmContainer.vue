<script setup>
import { computed } from "vue";
import { useRoute } from "vue-router";
import { useAppStore } from "@/stores/app";
import { menuItemKey, getMenuPath } from "@/utils/menu";

const { padding = true, scrollable = true, hideTitle = false } = defineProps({
  padding: { type: Boolean, default: true },
  scrollable: { type: Boolean, default: true },
  hideTitle: { type: Boolean, default: false },
});
const emit = defineEmits(["loadMore"]);
const route = useRoute();
const appStore = useAppStore();

const viewClass = computed(() => {
    const classList = ["flex", "flex-col", "bg-[#fafafa]", "min-h-100%"];
    if (padding) {
        classList.push("p-20")
    }
    return classList.join(" ")
})
function a(e) {
    emit('loadMore', e)
}

// 页面标题：优先取后台菜单树（accountRouters）中当前路由对应菜单的 menuName（后台配置的标题），
// 未命中时回退路由 meta.title
const pageTitle = computed(() => {
    const path = getMenuPath(route.path)
    let title = ""
    const find = (list) => {
        for (const item of list || []) {
            // 仅菜单(2)/外链(4)参与标题匹配（按钮3不是导航项，避免误匹配）
            if ((item.menuType === 2 || item.menuType === 4) && menuItemKey(item) === path) {
                title = item.menuName
                return true
            }
            if (item.children?.length && find(item.children)) return true
        }
        return false
    }
    find(appStore.accountRouters)
    return title || route.meta?.title || ""
})
</script>

<template>
    <div class="hm-scrollbar" :class="[viewClass, { 'hm-no-scroll': !scrollable }]" @scroll.passive="a">
        <h2 v-if="!hideTitle && pageTitle" class="hm-page-title">{{ pageTitle }}</h2>
        <slot></slot>
    </div>
</template>

<style scoped>
.hm-scrollbar {
    min-height: 100%;
    overflow-y: auto;
    overflow-x: hidden;
}
.hm-no-scroll {
    height: 100%;
    overflow: hidden;
}
.hm-page-title {
    font-size: 16px;
    font-weight: 600;
    color: #303133;
    margin: 0 0 16px;
    line-height: 1.5;
}
</style>