import { request } from "@/utils/request.js";

/** 赠送套餐聚合列表 */
export function getGiftList(data) {
    return request.Post("/flowPool/gift/list", data, {
        meta: {},
    });
}

/** 按 ICCID 赠送套餐 */
export function createGift(data) {
    return request.Post("/flowPool/gift/create", data, {
        meta: {},
    });
}

/** 4G卡企业下拉（拥有 4G 卡的平台/企业） */
export function getGiftCompanies() {
    return request.Get("/flowPool/gift/companies", {
        meta: {},
    });
}

/** 指定企业 + 卡商下的套餐（含下架） */
export function getGiftPackageOptions(params) {
    return request.Get("/flowPool/gift/packageOptions", {
        params,
        meta: {},
    });
}
