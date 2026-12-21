<script setup>
// ============================================================
// 纯手写侧边菜单（参照 hmrp 原型站侧栏 hover 机制）
// 数据契约：后端菜单树 menuOptions = defaultPage + accountRouters
//  - menuType: 1=子菜单目录, 2=叶子菜单, 4=外链
//  - perms: 叶子菜单的路由标识（通过 getRoute 转真实 path）
//  - icon: unocss 图标类名（i-ant-design:xxx）
// 交互（仅鼠标 hover，与原型 .side-nav-popover 一致）：
//  - hover 含子菜单的一级目录 → 右侧弹出 640px 大面板（高度撑满侧栏）
//  - 面板 = 2 列网格（side-nav-pop-grid），children 中的目录各为一列分组
//    （side-nav-pop-col：sub 标题 + 组内 2 列子项网格），剩余叶子合并一组
//  - hover 切换目录 → 面板内容整体切换；hover 叶子项 / 鼠标离开 → 面板消失
//  - 点击子项跳转、当前路由高亮
// 面板渲染在 .side-nav 外层（.side-nav 需滚动 overflow-y:auto，
// 会裁剪绝对定位面板），布局机制与原型保持一致
// ============================================================
import { useRoute, useRouter } from "vue-router";
import { useAppStore } from '@/stores/app';
import { LockOutlined } from '@antdv-next/icons'
import { menuItemKey, getMenuPath } from '@/utils/menu'

const emit = defineEmits(["select"])
const appStore = useAppStore();
const router = useRouter();
const route = useRoute();

// 首页入口：平台管理员 → 旧首页，企业账号 → 看板
// 默认不展示首页入口（defaultPage 为空数组，菜单不渲染该分组）
const defaultPage = computed(() => {
    return []
})

// 后端菜单树（一级目录 + 叶子混排）
// isVisible: 0=显示, 1=隐藏 —— 递归剔除隐藏菜单，同时清理被隐藏后为空的目录
// menuType: 1=目录, 2=菜单, 3=按钮/操作, 4=外链 —— 按钮(3)不是导航项，一并剔除
function filterVisibleMenus(list) {
    if (!Array.isArray(list)) return []
    return list
        .filter(item => item.isVisible !== 1 && item.menuType !== 3)
        .map(item => {
            if (item.children?.length) {
                const children = filterVisibleMenus(item.children)
                return { ...item, children }
            }
            return item
        })
        .filter(item => !(item.menuType === 1 && item.children?.length === 0))
}

const menuOptions = computed(e => {
    let menu;
    if (e) {
        menu = e
    } else {
        menu = [...defaultPage.value, ...appStore.accountRouters]
    }
    return filterVisibleMenus(menu)
});

// 是否还有业务菜单：用过滤后的 menuOptions 判断（避免 accountRouters 非空但全被隐藏/全为按钮时误显示空白）
const hasBusinessMenus = computed(() => menuOptions.value.length > 0)

// 叶子导航项：仅菜单(2)与外链(4)可渲染/跳转；目录(1)只作分组标题，按钮(3)等一律不是导航项
function isNavLeaf(item) {
    return item && (item.menuType === 2 || item.menuType === 4)
}

// 当前路由命中的叶子菜单项（用于 active 高亮 + 父级定位）
const activeItem = computed(() => {
    const path = getMenuPath(route.path)
    let hit = null
    const find = (list) => {
        for (const item of list || []) {
            if (isNavLeaf(item) && menuItemKey(item) === path) {
                hit = item
                return
            }
            if (item.children) find(item.children)
        }
    }
    find(menuOptions.value)
    return hit
})

// 当前路由所在的一级目录（侧栏该项高亮）
// 递归向上查找 leaf 的祖先（支持任意层级目录嵌套，不止 2 层）
const activeParent = computed(() => {
    const leaf = activeItem.value
    if (!leaf) return null
    const findAncestor = (list) => {
        for (const item of list || []) {
            if (item.children?.length) {
                const isAncestor = item.children.some(c =>
                    c === leaf || (c.children?.length && containsLeaf(c, leaf))
                )
                if (isAncestor) return item
                const deeper = findAncestor(item.children)
                if (deeper) return deeper
            }
        }
        return null
    }
    return findAncestor(menuOptions.value)
})

// 判断 node 子树中是否包含 leaf（含 node 自身）
function containsLeaf(node, leaf) {
    if (node === leaf) return true
    return (node.children || []).some(c => containsLeaf(c, leaf))
}

// ---------- hover 机制（参照原型 .side-nav-popover） ----------
// 被 hover 的一级目录 key；hover 叶子项 / 鼠标离开时清空
const hoveredParentKey = ref('')
let clearHoverTimer = null

function setHovered(key) {
    if (clearHoverTimer) clearTimeout(clearHoverTimer)
    clearHoverTimer = null
    hoveredParentKey.value = key
}

// hover 无子菜单的叶子项：仅当面板已弹出时收起（避免误关其他目录 hover 弹出的面板）
function hoverLeaf() {
    if (!hoveredParentKey.value) return
    if (clearHoverTimer) clearTimeout(clearHoverTimer)
    clearHoverTimer = null
    hoveredParentKey.value = ''
}

// 鼠标离开目录项时延迟清空，给移动到面板留出时间
function clearHovered() {
    if (clearHoverTimer) clearTimeout(clearHoverTimer)
    clearHoverTimer = setTimeout(() => {
        hoveredParentKey.value = ''
    }, 180)
}

// 鼠标进入面板：锁定 hover 状态，面板内点击不中断
function lockHovered() {
    if (clearHoverTimer) clearTimeout(clearHoverTimer)
    clearHoverTimer = null
}

// 当前弹出的面板对应的一级目录（仅 hover 驱动，无 hover 时收起）
const popoverParent = computed(() => {
    if (!hoveredParentKey.value) return null
    return (menuOptions.value || []).find(item =>
        item.menuType === 1 && item.children?.length && menuItemKey(item) === hoveredParentKey.value
    ) || null
})

// 面板内容分组：children 中的目录各自成组（sub 标题 + 组内子项），
// 剩余叶子（菜单2/外链4）合并为一组；全部为叶子时以父级名为组标题
const popoverGroups = computed(() => {
    const parent = popoverParent.value
    if (!parent || !parent.children?.length) return []
    const groups = []
    const leaves = []
    for (const child of parent.children) {
        if (child.menuType === 1 && child.children?.length) {
            groups.push({ title: child.menuName, items: child.children.filter(isNavLeaf) })
        } else if (isNavLeaf(child)) {
            leaves.push(child)
        }
    }
    if (leaves.length) {
        groups.push({ title: groups.length ? '' : parent.menuName, items: leaves })
    }
    return groups
})

// 点击叶子菜单：跳转（外链新窗口），同时收起面板
function handleItemClick(item) {
    // 外链（menuType 4）：直接用 url 新窗口打开，不依赖 perms/path（可能为空）
    if (item.menuType === 4) {
        if (item.url) window.open(item.url, '_blank')
        hoveredParentKey.value = ''
        return
    }
    const key = menuItemKey(item)
    emit("select", key)
    hoveredParentKey.value = ''
    if (/^https?:\/\//.test(key)) {
        window.open(key, '_blank')
        return
    }
    router.push(getMenuPath(key))
}

// 图标渲染：menu.icon 是 unocss 图标类名（i-ant-design:xxx）
function renderIcon(icon) {
    if (!icon || icon.length <= 2) return null
    return h('div', { class: ['side-nav-iconfont', icon] })
}

// 供模板 <component :is> 使用的图标渲染
function iconRender(icon) {
    return renderIcon(icon)
}

// 叶子菜单是否处于当前路由高亮
function isActive(item) {
    return activeItem.value === item
}
</script>

<template>
    <div class="menu-wrapper">
        <div class="side-nav">
            <!-- 一级菜单项 -->
            <template v-for="item in menuOptions" :key="menuItemKey(item)">
                <!-- 含子菜单的目录：hover 弹出右侧面板 -->
                <div v-if="item.menuType === 1 && item.children?.length" class="side-nav-item submenu-trigger"
                    :class="{ active: activeParent === item }"
                    @mouseenter="setHovered(menuItemKey(item))"
                    @mouseleave="clearHovered()">
                    <span class="side-nav-icon">
                        <component :is="iconRender(item.icon)" />
                    </span>
                    <span class="side-nav-label">{{ item.menuName }}</span>
                </div>

                <!-- 叶子菜单：hover 收起面板，点击跳转 -->
                <div v-else-if="isNavLeaf(item)" class="side-nav-item" :class="{ active: isActive(item) }"
                    @mouseenter="hoverLeaf()" @click="handleItemClick(item)">
                    <span class="side-nav-icon">
                        <component :is="iconRender(item.icon)" />
                    </span>
                    <span class="side-nav-label">{{ item.menuName }}</span>
                </div>
            </template>
        </div>

        <!-- hover 面板（参照原型 .side-nav-popover）：渲染在 .side-nav 外层
             避免滚动裁剪；hover 目录项弹出、切换内容，hover 叶子/离开消失 -->
        <transition name="pop">
            <div v-if="popoverParent" class="side-nav-popover" @mouseenter="lockHovered()" @mouseleave="clearHovered()">
                <div class="side-nav-pop-grid">
                    <div v-for="(group, gi) in popoverGroups" :key="'g' + gi" class="side-nav-pop-col">
                        <div v-if="group.title" class="side-nav-pop-sub">{{ group.title }}</div>
                        <div class="side-nav-pop-items">
                            <div v-for="(leaf, li) in group.items" :key="'i' + gi + '-' + li" class="side-nav-pop-item"
                                :class="{ active: isActive(leaf) }" @click="handleItemClick(leaf)">
                                {{ leaf.menuName }}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </transition>

        <!-- 无业务菜单提示 -->
        <div v-if="!hasBusinessMenus" class="empty-menu-tip">
            <LockOutlined :style="{ fontSize: '32px', color: '#c0c4cc' }" />
            <p>完成企业认证后</p>
            <p>即可解锁更多功能菜单</p>
        </div>
    </div>
</template>

<style scoped lang="scss">
.menu-wrapper {
    height: 100%;
    position: relative;
    display: flex;
    flex-direction: column;
    background: #fff;
    border-right: 1px solid #e4e7ed;
    width: 90px;
}

/* ---------- 一级导航（参照原型 90px 窄栏） ---------- */
.side-nav {
    flex: 1;
    overflow-y: auto;
    overflow-x: hidden;
    min-height: 0;
    padding: 8px 0;
    box-sizing: border-box;
}

.side-nav-item {
    position: relative;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    width: 74px;
    height: 56px;
    margin: 4px auto;
    border-radius: 8px;
    cursor: pointer;
    box-sizing: border-box;
    color: #555;
    transition: background-color .15s, color .15s;

    &:hover,
    &.active {
        background: #fff7e6;
        color: #ff6a00;
        .side-nav-iconfont {
            color: #ff6a00;
        }
    }
}

.side-nav-icon {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 18px;
    height: 18px;
    margin-bottom: 4px;
    font-size: 18px;
    color: inherit;

    /* 无图标时的占位圆点（.side-nav-iconfont 存在时隐藏） */
    &:empty::after {
        content: '';
        width: 6px;
        height: 6px;
        border-radius: 50%;
        background: currentColor;
        opacity: .6;
    }
}

.side-nav-iconfont {
    width: 18px;
    height: 18px;
    font-size: 18px;
    color: #555;
    transition: color .15s;
}

.side-nav-label {
    display: block;
    max-width: 58px;
    font-size: 12px;
    line-height: 1.2;
    text-align: center;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    color: inherit;
}

/* ---------- hover 大面板（参照原型 .side-nav-popover） ---------- */
.side-nav-popover {
    position: absolute;
    top: 0;
    left: 90px;
    width: 320px;
    height: 100%;
    background: #fff;
    border-radius: 0 8px 8px 0;
    box-shadow: 6px 6px 16px rgba(0, 0, 0, .12), 0 0 4px rgba(0, 0, 0, .04);
    z-index: 1200;
    box-sizing: border-box;
}

.side-nav-pop-grid {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    row-gap: 20px;
    padding: 20px 24px;
    height: 100%;
    overflow-y: auto;
    box-sizing: border-box;
    align-content: start;
}

.side-nav-pop-sub {
    font-size: 15px;
    font-weight: 600;
    color: #333;
    margin-bottom: 10px;
    padding-bottom: 10px;
    border-bottom: 1px solid #f0f0f0;
}

.side-nav-pop-items {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 6px 12px;
}

.side-nav-pop-item {
    padding: 6px 8px;
    border-radius: 4px;
    font-size: 13px;
    color: #666;
    cursor: pointer;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    transition: background-color .15s, color .15s;

    &:hover,
    &.active {
        background: #fff7e6;
        color: #ff6a00;
    }

    &.active {
        font-weight: 600;
    }
}

/* 面板显隐过渡 */
.pop-enter-active,
.pop-leave-active {
    transition: opacity .15s ease;
}

.pop-enter-from,
.pop-leave-to {
    opacity: 0;
}

/* ---------- 折叠区（默认展开，无折叠开关） ---------- */
.empty-menu-tip {
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: 32px 8px;
    color: #c0c4cc;
    font-size: 12px;
    line-height: 1.6;
    text-align: center;
}

.empty-menu-tip p {
    margin: 0;
}
</style>
