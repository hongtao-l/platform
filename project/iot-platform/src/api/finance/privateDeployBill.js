import { request } from '@/utils/request.js'

/** 私有部署账单列表（平台账务） */
export function listPrivateDeployBills(data) {
    return request.Post('/finance/private-deploy-bills', data, {
        meta: {},
    })
}
