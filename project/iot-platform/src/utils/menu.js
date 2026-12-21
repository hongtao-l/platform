// 菜单树通用工具：path 归一化 + 菜单项 key 计算
// 供 menu.vue（一级导航）与 submenuList.vue（递归子面板）共享
import { getRoute } from '@/router'

// 确保 path 以 / 开头
export function getMenuPath(path) {
    if (!path) return ''
    let newPath = path.startsWith("//") ? path.replace("//", "/") : path
    newPath = newPath.startsWith("/") ? newPath : `/${newPath}`
    return newPath
}

// 菜单项 key：叶子菜单（menuType 2）用真实路由 path（跳转 + 高亮），目录用 perms/path
export function menuItemKey(item) {
    if (item.menuType === 2) {
        const routeInfo = getRoute(item.perms)
        // 路由未命中时优先回退菜单自身 path，再回退 perms：
        // 兼容存量重复菜单改 key（如 *:legacy）后仍能按配置的 path 正常跳转，避免 404
        return getMenuPath(routeInfo ? routeInfo.path : (item.path || item.perms))
    }
    // 外链（menuType 4）perms/path 可能为空，用 url 作 key
    if (item.menuType === 4 && item.url) {
        return item.url
    }
    // 目录（menuType 1）：perms/path 可能为空（后端允许只填名称），
    // 用 id/perms/path/menuName 逐级兜底，避免多个空配置目录 key 同为 '' 导致面板串台
    return item.id || item.perms || item.path || item.menuName || ''
}
