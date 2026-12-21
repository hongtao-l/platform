
import { useAppStore } from "@/stores/app.js";
import { request } from "@/utils/request.js";

// 查询角色详情-
export function getRoleDetail(id) {
    return request.Get(`/role/detail/${id}`, {
        meta: {
            
        }
    });
}



// 创建角色
export function createRole(data) {
    return request.Post(`/role/create`, data, {
        meta: {
            
        }
    });
}
// 更新角色
export function updateRole(data) {
    return request.Post(`/role/update`, data, {
        meta: {
            
        }
    });
}
// 删除角色
export function deleteRole(id) {
    return request.Delete(`/role/delete/${id}`, {}, {
        meta: {
            
        }
    });
}


// 获取角色列表
export function getRoleList(data) {
    return request.Post(`/role/list`, { ...data }, {
        meta: {
            
        }
    });
}
// 获取角色列表-不分页
export function getRoles(data = {}) {
    const app = useAppStore();
    return request.Get(`/role/GetRoleList`, {
        params: {
            companyId: app.companyId,
            ...data
        },
        meta: {
            
        }
    });
}


// 获取企业系统-角色列表
export function getCompanyRoleList(data) {
    return request.Post(`/role/listCompanySystemRole`, data, {
        meta: {
            
        }
    });
}


// 获取指定企业的角色列表-不分页（企业账号与角色管理使用；显式传企业ID，不注入当前登录企业）
export function getRoleListByCompany(companyId) {
    return request.Get(`/role/GetRoleList`, {
        params: {
            companyId
        },
        meta: {
            
        }
    });
}


// 根据系统等级获取角色（不分页）
// companyId 可选：
//   不传      → 不限企业归属（历史行为，企业认证 / 新增企业 / 新增子企业使用）
//   传 '0'    → 仅平台定义角色（company_id='0'），企业账号管理页角色筛选用
export function getLevelRole(applicableCompanyLevel, companyId) {
    const params = { applicableCompanyLevel }
    if (companyId !== undefined && companyId !== null && companyId !== '') params.companyId = companyId
    return request.Get(`/role/getRolesByCompanyLevel`, {
        params,
        meta: {
            
        }
    });
}


