import { getEndTimeStamp } from '@/utils/index.js'
import { request } from '@/utils/request.js'

/** 获取分润收益列表 */
export function getShareIncomeList(params) {
  return request.Get('/profitShare/bill/list', {
    params: {
      ...params,
      type: 2, // 2收入
    },
  })
}

/** 获取分润出账日配置（与出账共用同一接口） */
export function getShareBillDay() {
  return request.Get('/finance/account/profitBillCycle/default')
}

/** 获取收益账单订单明细列表 */
export function getShareIncomeOrderList(params) {
  return request.Get('/profitShare/bill/order/list', {
    params: {
      ...params,
      paymentEndTime: getEndTimeStamp(params.paymentEndTime)
    },
  })
}

/** 导出收益账单订单明细 */
export function exportShareIncomeOrders(billIds, params = {}) {
  return request.Get('/profitShare/bill/order/export', {
    params: {
      billIds,
      ...params,
      paymentEndTime: params.paymentEndTime ? getEndTimeStamp(params.paymentEndTime) : undefined,
    },
    meta: { requestType: 'blob' },
  })
}

/** 获取分润账单搜索条件（分润上级/下级列表） */
export function getShareBillSearchCondition(params) {
  return request.Get('/profitShare/bill/searchCondition', { params })
}

/** 获取月度账单预览统计 */
export function getMonthlyBillPreview(params) {
  return request.Get('/profitShare/bill/monthly/preview', {
    params: {
      ...params,
      type: 2, // 2=分润收益
    },
  })
}

/** 导出月度账单 */
export function exportMonthlyBill(params) {
  return request.Get('/profitShare/bill/monthly/export', {
    params: {
      ...params,
      type: 2, // 2=分润收益
    },
    meta: { requestType: 'blob' },
  })
}
