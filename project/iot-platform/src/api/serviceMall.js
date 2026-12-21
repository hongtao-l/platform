import { request } from '@/utils/request.js'

// ========== 服务 SKU ==========

/** 新增服务 SKU */
export function addServiceSku(data) {
    return request.Post('/service-mall/sku', data, { meta: {} })
}

/** 编辑服务 SKU */
export function updateServiceSku(data) {
    return request.Put('/service-mall/sku', data, { meta: {} })
}

/** 切换对企业开放 */
export function updateServiceSkuOpenStatus(data) {
    return request.Post('/service-mall/sku/openStatus', data, { meta: {} })
}

/** 服务 SKU 列表 */
export function getServiceSkuList(params) {
    return request.Get('/service-mall/sku/list', { params, meta: {} })
}

/** 服务 SKU 下拉 */
export function getServiceSkuOptions() {
    return request.Get('/service-mall/sku/options', { meta: {} })
}

// ========== 商城订单 ==========

/** 商城订单列表 */
export function getMallOrderList(params) {
    return request.Get('/service-mall/order/list', { params, meta: {} })
}

// ========== 商城服务开通 ==========

/** 开通记录列表 */
export function getMallOpenList(params) {
    return request.Get('/service-mall/open/list', { params, meta: {} })
}

/** 开通记录详情 */
export function getMallOpenDetail(openNo) {
    return request.Get('/service-mall/open/detail', { params: { openNo }, meta: {} })
}

/** 后台开通 */
export function backendOpenService(data) {
    return request.Post('/service-mall/open', data, { meta: {} })
}
