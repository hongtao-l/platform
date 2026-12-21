import { getEndTimeStamp } from "@/utils/index.js";
import { request } from "@/utils/request.js";

/** 获取授信额度列表 */
export function getCreditLimitList(data) {
    return request.Get("/finance/account/creditLimit/list", {
        params: data,
        meta: {  },
    });
}

/** 修改授信额度 */
export function updateCreditLimit(data) {
    return request.Put("/finance/account/creditLimit", data, {
        meta: {  },
    });
}

/** 获取授信额度详情 */
export function getCreditLimitDetail(data) {
    return request.Get(`/finance/account/creditLimit/detail?companyId=${data.companyId}`, {
        meta: {  },
    });
}

/** 获取企业信用额度变更记录 */
export function getCreditLimitLogList(params) {
    return request.Get("/finance/account/creditLimit/changeRecord/list", {
        params: {
            ...params,
            createdEndTime:getEndTimeStamp(params.createdEndTime)
        },
        meta: {  },
    });
}

/** 获取冲账记录列表 */
export function getChargebackList(params) {
    return request.Get("/finance/account/creditLimit/chargeback/list", {
        params,
        meta: {  },
    });
}

/** 发起冲账 */
export function createChargeback(data) {
    return request.Post("/finance/account/creditLimit/chargeback", data, {
        meta: {  },
    });
}
