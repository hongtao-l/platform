import { request } from '@/utils/request'

export const listProductNetworkConfigs = (data) =>
    request.Post('/product/networkunit/list', data, { meta: {} })

export const getProductNetworkConfig = (id) =>
    request.Get('/product/networkunit/get', {
        meta: {},
        params: { id }
    })

export const addProductNetworkConfig = (data) =>
    request.Post('/product/networkunit/add', data, { meta: {} })

export const updateProductNetworkConfig = (data) =>
    request.Post('/product/networkunit/update', data, { meta: {} })

export const deleteProductNetworkConfig = (id) =>
    request.Delete('/product/networkunit/delete', {}, {
        meta: {},
        params: { id }
    })

export const addNetworkConfigStep = (data) =>
    request.Post('/product/networkunit/step/add', data, { meta: {} })

export const updateNetworkConfigStep = (data) =>
    request.Post('/product/networkunit/step/update', data, { meta: {} })

export const listNetworkConfigProducts = (data) =>
    request.Post('/product/networkunit/product/list', data, { meta: {} })

export const listNetworkConfigProductsToAdd = (data) =>
    request.Post('/product/networkunit/product/listToAdd', data, { meta: {} })

export const listNetworkConfigProductOptions = (data) =>
    request.Post('/product/networkunit/product/options', data, { meta: {} })

export const addNetworkConfigProduct = (data) =>
    request.Post('/product/networkunit/product/add', data, { meta: {} })

export const deleteNetworkConfigProduct = (id) =>
    request.Post('/product/networkunit/product/delete', { id }, { meta: {} })

export const syncNetworkConfigUnit = (data = {}) =>
    request.Post('/product/networkunit/product/sync', data, { meta: {} })

export const listProductSelect = () =>
    request.Post('/product/networkunit/listProductSelect', {}, { meta: {} })
