
import { useAppStore } from "@/stores/app.js";
import { getEndTimeStamp } from "@/utils/index.js";
import { request } from "@/utils/request.js";
export function getCompanyListAPI(params = {}) {
    const appStore = useAppStore();
    return request.Get("/company/getSubCompanies", {
        params: {
            // companyId: "0",
            ...params,
            // TODO
            companyId: appStore.companyId
        }
    });
}


export function submitCompanyAPI(data) {
    return request.Post("/company/certification", data, {
        meta: {
            
        }
    });
}

// 重新提交认证
export function resubmitCompanyAPI(data) {
    return request.Post("/company/ResubmitCertification", data, {
        meta: {
            
        }
    });
}



export function submitUpdateCompanyAPI(data) {
    return request.Post("/company/update", data, {
        meta: {
            
        }
    });
}




export function getCompanyDetailAPI(params) {
    return request.Get("/company/detail", {
        params, meta: {
            
        }
    });
}





export function getCompanyList(data) {
    const appStore = useAppStore()
    return request.Post("/company/listSubCompanies", { companyId: appStore.companyId, ...data }, {
        meta: {
            
        }
    });
}

// /ecoplatformapi/company/

export function creeateCompany(data) {
    return request.Post("/company/addCompany", data, {
        meta: {
            
        }
    });
}



export function getCompanyList2(data) {
    return request.Post("/company/list", {
        ...data,
        endTime: getEndTimeStamp(data.endTime)
    }, {
        meta: {
            
        }
    });
}





// 企业注册审核
export function companyRegistrationAudit(data) {
    return request.Post("/company/audit", data, {
        meta: {
            
        },

    });
}

// 获取企业客户数量统计
export function getCompanyStatistics(params) {
    return request.Get("/company/statistics", {
        meta: {
            
        },
        params
    });
}

// 获取所有一级已认证企业列表
export function getAllCompanies() {
    return request.Get("/company/allList");
}


// 获取企业注册信息列表
export function cooperativeSubCompanies(data) {
    return request.Post("/company/listSubCompanies", data, {
        meta: {
            
        },
    });
}
// 修改下级企业名称（企业侧 客户-我的客户-下级企业-详情）
export function updateSubCompanyName(data) {
    return request.Post("/company/updateSubCompanyName", data, {
        meta: {

        },
    });
}

// 查询下级企业全部登录账号（企业侧）
export function listSubCompanyAccounts(data) {
    return request.Post("/company/listSubCompanyAccounts", data, {
        meta: {

        },
    });
}

// 重置下级企业登录账号密码（企业侧）
export function resetSubCompanyAccountPassword(data) {
    return request.Post("/company/resetSubCompanyAccountPassword", data, {
        meta: {

        },
    });
}

// 启用/禁用下级企业登录账号（企业侧）
export function updateSubCompanyAccountStatus(data) {
    return request.Post("/company/updateSubCompanyAccountStatus", data, {
        meta: {

        },
    });
}
