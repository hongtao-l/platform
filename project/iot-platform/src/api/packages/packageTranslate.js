import { request } from "@/utils/request.js"

/** 获取套餐翻译设置（各场景译文长度上限 + 新增标签默认自动翻译） */
export function getPackageTranslateSetting() {
    return request.Get("/promo/package/translateSetting")
}

/** 保存套餐翻译设置（保存后立即生效） */
export function savePackageTranslateSetting(data) {
    return request.Put("/promo/package/translateSetting", data)
}
