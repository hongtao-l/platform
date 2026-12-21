<script setup>
import InstallGuide from './installGuide.vue'
import AppUseScope from './appUseScope.vue'
import DefaultConfig from './defaultConfig.vue'
import { useRoute } from 'vue-router'

const route = useRoute()
const productId = route.query.productId
const activeMenu = ref('installGuide')

const menus = [
    { key: 'installGuide', label: '安装指引', desc: '引导用户完成安装' },
    { key: 'appUseScope', label: 'App 使用范围', desc: '设置产品使用权限' },
    { key: 'defaultConfig', label: '默认配置', desc: 'App 基础交互逻辑' },
]

// 切换菜单（模板内联 ref 赋值会因解包失效，统一走函数）
const selectMenu = (key) => {
    activeMenu.value = key
}
</script>

<template>
    <hmContainer hide-title>
        <a-card class="mb-16">
            <editHeader title="App 功能配置" />
            <span class="header-desc">配置产品在 App 端的交互与展示</span>
        </a-card>

        <div class="main-layout">
            <a-card class="sidebar-card">
                <div v-for="menu in menus" :key="menu.key" class="menu-item"
                    :class="{ 'is-active': activeMenu === menu.key }" @click="selectMenu(menu.key)">
                    <div class="menu-label">{{ menu.label }}</div>
                    <div class="menu-desc">{{ menu.desc }}</div>
                </div>
            </a-card>

            <a-card class="content-card">
                <InstallGuide v-if="activeMenu === 'installGuide'" :product-id="productId" />
                <AppUseScope v-else-if="activeMenu === 'appUseScope'" :product-id="productId" />
                <DefaultConfig v-else-if="activeMenu === 'defaultConfig'" :product-id="productId" />
            </a-card>
        </div>
    </hmContainer>
</template>

<style scoped>
.header-desc { font-size: 13px; color: #909399; margin-top: 4px; display: block; }
.main-layout { display: flex; gap: 16px; align-items: flex-start; }
.sidebar-card { width: 220px; flex-shrink: 0; }
.sidebar-card :deep(.ant-card-body) { padding: 8px 4px; }
.menu-item { padding: 14px 20px; cursor: pointer; transition: background 0.15s; border-radius: 4px; }
.menu-item:hover { background: #f5f5f5; }
.menu-item.is-active { background: #e6f4ff; }
.menu-item.is-active .menu-label { color: #1677ff; font-weight: 600; }
.menu-label { font-size: 14px; color: #303133; line-height: 1.4; }
.menu-desc { font-size: 12px; color: #909399; margin-top: 3px; }
.content-card { flex: 1; min-width: 0; }
</style>
