import { useAppStore } from "@/stores/app.js";
import { getEndTimeStamp } from "@/utils/index.js";
import { request } from "@/utils/request.js";


/**
 * @description 查询工单列表
 */
export function getOrderList(params) {
    return request.Get("/produce/order/list", {
        params,
        meta: {
            
        }
    });
}
/**
 * 获取已发布产品列表
 * @param {string} companyId 所属企业ID（平台创建工单时按企业过滤产品）
 */
export function getRepleaseProductList(companyId, productKind) {
    // 兼容旧调用（传对象，如 licenseQuery/search.vue 传 {} 表示不过滤）
    const normalizedCompanyId = typeof companyId === 'string' ? companyId : undefined;
    return request.Get("/produce/productList", {
        params: {
            companyId: normalizedCompanyId,
            productKind: productKind || undefined,
        },
        meta: {  },
    });
}



/**
 * @description 烧录完成
 */
export function orderBurnCompleteAPI(data) {
    return request.Post("/produce/order/burnIn", data, {
        meta: {
            
        }
    });
}

/**
 * @description 批量修改生产工单状态（终止生产等）
 */
export function updateOrderStatusAPI(data) {
    return request.Post("/produce/order/status", data, {
        meta: {
            
        }
    });
}


/**
 * @description 批量更新工单分组
 */
export function updateOrderGroupAPI(data) {
    return request.Post("/produce/order/testGroup", data, {
        meta: {
            
        }
    });
}


/**
 * @description 保存工单
 */
export function saveOrderAPI(data) {
    return request.Post("/produce/order", data, {
        meta: {
            
        }
    });
}


/**
 * @description 保存工单
 */
export function updateOrderAPI(data) {
    return request.Put("/produce/order", data, {
        meta: {
            
        }
    });
}




/**
 * @description 获取工单详情
 */
export function getOrderInfo(id) {
    return request.Get(`/produce/order/${id}`, {
        meta: {
            
        }
    });
}



/**
 * @description 获取全部生产工单（下拉选择用）
 * @param {Object} params
 * @param {String} [params.productId] 产品ID
 * @param {Number} [params.includeVirtual] 是否包含虚拟工单：1包含、不传/0不包含（默认排除 is_virtual=1 的历史迁移虚拟工单）
 */
export function getProduceOrderAll(params = {}) {
    return request.Get(`/produce/order/all`, {
        params,
        meta: {
            
        }
    });
}

/**
 * @description 获取工单详情
 */
export function getProduceConfig2Id(productId) {
    return request.Get(`/produce/productConfig/detail`, {
        params: {
            productId
        },
        meta: {
            
        }
    });
}






/**
 * @description 获取工单测试详情
 */
export function getProduceOrderTestInfo(orderId) {
    return request.Get(`/produce/order/testStatistics`, {
        params: {
            orderId
        },
        meta: {
            
        }
    });
}




/**
 * @description 获取工单License列表
 */
export function getProduceOrderLicenseList(params) {
    return request.Get(`/produce/order/licenseList`, {
        params,
        meta: {
            
        }
    });
}

/**
 * @description 获取产品License余额
 */
export function getProductLicenseBalance(params) {
    return request.Get("/produce/product/licenseBalance", {
        params,
        meta: {
            
        }
    });
}



/**
 * @description 导出工单License列表
 */
export function produceOrderLicenseListExport(params) {
    return request.Get("/produce/order/licenseList/export", {
        params,
        meta: {
            
            requestType: "blob"
        }
    });
}



/**
 * @description 更新授权不足策略
 */
export function updateLicenseAlarmAPI(data) {
    return request.Put("/produce/order/licenseAlarm", data, {
        meta: {

        }
    });
}

/**
 * @description 远程搜索生产工单
 */
export function searchProduceOrder(params) {
    return request.Get("/produce/order/search", {
        params,
        meta: {}
    });
}
