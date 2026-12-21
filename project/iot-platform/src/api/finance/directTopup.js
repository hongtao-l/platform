import { getEndTimeStamp } from "@/utils/index.js";
import { request } from "@/utils/request.js";

/** 发起直充/退款 */
export function createDirectTopup(data) {
  return request.Post("/finance/directTopup/create", data, {
    meta: { server: "lanYongQiang" },
  })
}

/** 获取直充/退款记录列表（平台侧） */
export function getDirectTopupList(params) {
  return request.Get("/finance/directTopup/list", {
    params: {
      ...params,
      endTime: getEndTimeStamp(params.endTime),
    },
    meta: { server: "lanYongQiang" },
  })
}

/** 获取直充/退款记录详情 */
export function getDirectTopupDetail(params) {
  return request.Get("/finance/directTopup/detail", {
    params,
    meta: { server: "lanYongQiang" },
  })
}
