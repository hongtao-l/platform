import { getEndTimeStamp } from "@/utils/index.js"
import { request } from "@/utils/request.js"

/** 获取赠送套餐记录列表（分页） */
export function getGiftList(params) {
    return request.Get("/package/open/list", {
        params: {
            ...params,
            endTime: getEndTimeStamp(params.endTime)
        }, meta: {  }
    })
}

/** 赠送套餐（套餐开通） */
export function giftPackage(data) {
    return request.Post("/package/open", data, { meta: {  } })
}

/** 获取赠送套餐开通详情明细列表（分页） */
export function getGiftDetailList(params) {
    return request.Get("/package/open/record/list", { params, meta: {  } })
}

/** 获取赠送记录详情 */
export function getGiftDetail(id) {
    return request.Get(`/package/open/${id}`, { meta: {  } })
}

/** 查询可选工单列表（赠送套餐用） */
export function getProduceOrdersForGift(params) {
    return request.Get("/package/open/produceOrders", { params, meta: {  } })
}

/** 查询工单下 License 列表（分页） */
export function getProduceOrderLicenses(params) {
    return request.Get("/package/open/produceOrder/licenses", { params, meta: {  } })
}

/** 套餐开通前校验 */
export function validatePackageOpen(data) {
    return request.Post("/package/open/validate", data, { meta: {  } })
}

/** 取消开通（撤回待开通明细），ids 为空表示批次级撤回 */
export function cancelPackageOpen(data) {
    return request.Post("/package/open/cancel", data, { meta: {  } })
}
