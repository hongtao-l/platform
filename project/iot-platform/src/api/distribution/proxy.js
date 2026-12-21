import { useAppStore } from '@/stores/app.js'
import { request } from '@/utils/request.js'

/** 获取代理设备分销列表 */
export function getProxyDistributionList(params) {
    const appStore = useAppStore()
    return request.Post('/distribution/listAgentDistribution', {
        ...params,
        // 平台管理账号必须按所选企业查询；企业账号使用上下文企业
        companyId: params.companyId || (appStore.isPlatform ? '' : appStore.companyId)
    }, {
        meta: {  },
    })
}

/** 再分销 */
export function createReDistribution(data) {
    return request.Post('/distribution/redistribute', data, {
        meta: {  },
    })
}

/** 下载可再分销设备 */
export function exportAvailableDevices(id) {
    return request.Get('/distribution/exportAvailableLicense', {
        params: { id },
        meta: {  },
    })
}






/** 获取分销产品列表 */
export function getDistributionProducts(companyId) {
    return request.Get('/distribution/listProducts', {
        params: { companyId },
        meta: {  },
    })
}
