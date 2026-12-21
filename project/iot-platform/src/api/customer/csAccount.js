import { request } from '@/utils/request.js'

export function getCsAccountList(data) {
    return request.Post('/csAccount/list', data, { meta: {} })
}

export function addCsAccount(data) {
    return request.Post('/csAccount/add', data, { meta: {} })
}

export function removeCsAccount(data) {
    return request.Post('/csAccount/remove', data, { meta: {} })
}

export function getInternalAccountOptions() {
    return request.Get('/csAccount/internalAccountOptions', { meta: {} })
}

export function getCsSelectOptions() {
    return request.Get('/csAccount/selectOptions', { meta: {} })
}
