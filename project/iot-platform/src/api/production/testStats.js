import { request } from "@/utils/request.js";

/**
 * @description 产品维度测试统计
 */
export function getProduceTestStatsByProduct(params) {
    return request.Get("/produce/testStats/byProduct", {
        params,
        meta: {}
    });
}

/**
 * @description 工单维度测试统计
 */
export function getProduceTestStatsByOrder(params) {
    return request.Get("/produce/testStats/byOrder", {
        params,
        meta: {}
    });
}

/**
 * @description 产测账号维度测试统计
 */
export function getProduceTestStatsByAccount(params) {
    return request.Get("/produce/testStats/byAccount", {
        params,
        meta: {}
    });
}

/**
 * @description License维度测试明细
 */
export function getProduceTestStatsByLicense(params) {
    return request.Get("/produce/testStats/byLicense", {
        params,
        meta: {}
    });
}
