import { getEndTimeStamp } from '@/utils/index.js'
import { request } from '@/utils/request.js'

/** 获取分润出账列表 */
export function getShareExpendList(params) {
  return request.Get('/profitShare/bill/list', {
    params: {
      ...params,
      type: 1 // 1支出 2收入
    },
  })
}

/** 确认出账 */
export function confirmShareExpend(data) {
  return request.Put('/finance/profitBill/confirm', data)
}

/** 获取账单订单明细列表 */
export function getShareExpendOrderList(params) {
  return request.Get('/profitShare/bill/order/list', {
    params:{
      ...params,
      paymentEndTime:getEndTimeStamp(params.paymentEndTime)
    },
  })
}

/** 导出账单订单明细 */
export function exportShareExpendOrders(billIds, params = {}) {
  return request.Get('/profitShare/bill/order/export', {
    params: {
      billIds,
      ...params,
      paymentEndTime: params.paymentEndTime ? getEndTimeStamp(params.paymentEndTime) : undefined,
    },
    meta: { requestType: 'blob' },
  })
}

/** 人工冲账 */
export function createManualAdjustment(data) {
  return request.Post('/profitShare/bill/manual', data)
}

/** 获取月度账单预览统计 */
export function getMonthlyBillPreview(params) {
  return request.Get('/profitShare/bill/monthly/preview', {
    params: {
      ...params,
      type: 1, // 1=分润支出
    },
  })
}

/** 导出月度账单 */
export function exportMonthlyBill(params) {
  return request.Get('/profitShare/bill/monthly/export', {
    params: {
      ...params,
      type: 1, // 1=分润支出
    },
    meta: { requestType: 'blob' },
  })
}

/** 结算单条分润账单（冻结，不再允许修正） */
export function settleShareExpendBill(data) {
  return request.Post('/profitShare/bill/settle', data)
}

/** 批量结算月度分润账单（冻结，不再允许修正） */
export function settleMonthlyBill(data) {
  return request.Post('/profitShare/bill/monthly/settle', data)
}
