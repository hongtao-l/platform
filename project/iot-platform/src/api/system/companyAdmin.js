import { request } from '@/utils/request.js'

// 企业账号管理列表（企业维度，平台侧）
export function getCompanyAccountOverviewList(data) {
    return request.Post('/company/listAccountOverview', data, {
        meta: {

        },
    })
}

// 企业管理员菜单ID集合（企业内角色菜单上限）
export function getCompanyAdminMenuIds(companyId) {
    return request.Get('/menu/companyAdminMenuIds', {
        params: { companyId },
        meta: {

        },
    })
}
