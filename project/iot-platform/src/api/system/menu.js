
import { request } from "@/utils/request.js";

// 同步角色菜单：菜单结构调整后，对角色已配置的菜单权限丢失展示进行补齐
export function syncRoleMenus() {
    return request.Post(`/menu/syncRoleMenu`, {}, {
        meta: {
            
        }
    });
}

// 创建菜单
export function createMenu(data) {
    return request.Post(`/menu/create`, data, {
        meta: {
            
        }
    });
}
// 更新菜单
export function updateMenu(data) {
    return request.Post(`/menu/update`, data, {
        meta: {
            
        }
    });
}

// 删除菜单
export function deleteMenu(id) {
    return request.Delete(`/menu/delete/${id}`, {}, {
        meta: {
            
        }
    });
}
export function getMenu(id) {
    return request.Get(`/menu/detail/${id}`, {
        meta: {
            
        }
    });
}

// 菜单列表
export function getMenus() {
    return request.Get(`/menu/list`, {
        meta: {
            
        }
    });
}

// 获取用户菜单树
export function getMenuTree() {
    return request.Get(`/menu/tree`, {
        meta: {
            
        }
    });
}



// 根据角色ID获取菜单树
export function getRoleMenuTree(roleId) {
    return request.Get(`/menu/getRoleMenuTree`, {
        params:{
           roleId 
        },
        meta: {
            
        }
    });
}

