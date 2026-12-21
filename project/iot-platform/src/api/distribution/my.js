import { useAppStore } from '@/stores/app.js'
import { request } from '@/utils/request.js'

/** 获取我的设备分销列表 */
export function getMyDistributionList(data) {
    const appStore = useAppStore()
    return request.Post('/distribution/list', {
        ...data,
        // 平台管理账号必须按所选企业查询；企业账号使用上下文企业
        parentCompanyId: data.parentCompanyId || (appStore.isPlatform ? '' : appStore.companyId)
    }, {
        meta: {  },
    })
}

/** 获取分销明细 */
export function getDistributionDetail(id) {
    return request.Get('/distribution/detail', {
        params: { id },
        meta: {  },
    })
}

/** 获取分销设备列表 */
export function getDistributionDeviceList(data) {
    return request.Post('/distribution/listDistributionLicense', data, { meta: {  }, })
}

/** 导出分销设备列表 */
export function exportDistributionDevices(id) {
    return request.Get('/distribution/exportDistributionLicense', {
        params: {
            id
        },
        meta: {  },
    })
}

/** 发起分销 */
export function createDistribution(data) {
    return request.Post('/distribution/create', data, {
        meta: {  },
    })
}

/** 获取分销可用的生产工单列表 */
export function listProduceOrders(productId, companyId) {
    return request.Get('/distribution/listProduceOrders', {
        params: { productId, companyId },
        meta: {  },
    })
}
