import { getEndTimeStamp } from "@/utils/index.js";
import { request } from "@/utils/request.js";

/** 交易类型列表 */
export function tradeTypeList(data) {
  return request.Get("/finance/trade/type/list", data, {
    meta: {  },
  });
}

/** 交易记录列表 */
export function tradeRecordList(params) {
  return request.Get("/finance/trade/record/list", {
    params: {
      ...params,
      createdEndTime: getEndTimeStamp(params.createdEndTime),
    },
    meta: {  },
  });
}

/** 导出交易记录 */
export function exportTradeRecord(data) {
  return request.Get("/finance/trade/record/export", {
    params: {
      ...data,
      createdEndTime: getEndTimeStamp(data.createdEndTime),
    },
    meta: {  requestType: "blob" },
  });
}
