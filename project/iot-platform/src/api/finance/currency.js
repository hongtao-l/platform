import { request } from "@/utils/request.js";

/** 获取币种列表 */
export function getCurrencyList() {
  return request.Get("/finance/wallet/currency/list", {
    meta: {  },
  });
}

/** 添加币种 */
export function currencyAdd(data) {
  return request.Post("/finance/wallet/currency", data, {
    meta: {  },
  });
}

/** 修改币种 */
export function currencyUpdate(data) {
  return request.Put("/finance/wallet/currency", data, {
    meta: {  },
  });
}

/** 设置默认币种 */
export function currencyDefault(data) {
  return request.Put("/finance/wallet/currency/default", data, {
    meta: {  },
  });
}
