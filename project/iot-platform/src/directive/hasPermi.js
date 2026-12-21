import { useAppStore } from "@/stores/app.js";

// v-hasPermi
export default {
    created(el, { value }) {
        const hasPermissions = hasPermi(value);
        setTimeout(() => {
            if (!hasPermissions) {
                el.parentNode && el.parentNode.removeChild(el)
            }
        })
    }
}



export function hasPermi(value) {
    // Mock 模式（无后端菜单权限数据）：默认放开全部按钮权限
    if (import.meta.env.VITE_USE_MOCK === "true") return true
    const appStore = useAppStore();
    let permissions = value;
    if (!permissions) throw new Error(`请设置操作权限标签值`)
    if (typeof permissions === "string") permissions = [permissions]

    permissions = permissions.filter(e => e && e.trim() !== "")
    if (Array.isArray(permissions) && permissions.length > 0) {
        const hasPermissions = permissions.map(permission => {
            return appStore.permissions.includes(permission)
        }).filter(e => e).length > 0
        return hasPermissions
    } else {
        throw new Error(`请设置操作权限标签值`)
    }
}