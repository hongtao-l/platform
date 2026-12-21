import { getEndTimeStamp } from "@/utils/index.js";
import { request } from "@/utils/request.js";

/** 获取生产授权记录列表（统一：企业采购 + 平台直充/退款） */
export function getProduceAuthList(params) {
  return request.Get("/order/produceAuth/list", {
    params: {
      ...params,
      endTime: getEndTimeStamp(params.endTime),
    },
    meta: { server: "lanYongQiang" },
  })
}
