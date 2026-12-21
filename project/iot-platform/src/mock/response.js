// Mock 响应封装：模拟 fetch Response + 统一业务 envelope
// 线上后端统一返回 { code: 0, msg, data }（request.js successCode = [200, 0]）

export class MockResponse {
    constructor(data, { status = 200, contentType = 'application/json;charset=utf-8' } = {}) {
        this._data = data
        this.status = status
        this.ok = status >= 200 && status < 300
        this.statusText = this.ok ? 'OK' : 'Error'
        this.headers = new Headers({ 'content-type': contentType })
    }
    clone() {
        return new MockResponse(this._data, {
            status: this.status,
            contentType: this.headers.get('content-type'),
        })
    }
    async json() {
        return this._data
    }
    async text() {
        return typeof this._data === 'string' ? this._data : JSON.stringify(this._data)
    }
    async blob() {
        return new Blob([await this.text()], { type: this.headers.get('content-type') })
    }
    async arrayBuffer() {
        return new TextEncoder().encode(await this.text()).buffer
    }
}

export const ok = (data = null, msg = 'ok') => ({ code: 0, msg, data })
export const fail = (msg = '操作失败', code = 500) => ({ code, msg, data: null })

export const nowSec = () => Math.floor(Date.now() / 1000)

export const toPage = (list, params = {}, extra = {}) => ({
    list,
    page: {
        totalCount: list.length,
        page: Number(params.page) || 1,
        pageSize: Number(params.pageSize) || 10,
    },
    ...extra,
})

/**
 * 通用兜底数据：普通对象，同时带分页字段与数组方法
 * - res.data.list / records / rows / page.totalCount 均可读
 * - res.data.map(...) / filter / forEach / length / includes 等数组用法也可用
 * 注意：alova 会对返回数据做 deepClone，数组的自定义属性会被丢弃，
 * 所以这里必须是普通对象（对象上的函数属性会被深拷贝原样保留）
 */
export function flexibleData(arr = []) {
    const list = Array.isArray(arr) ? arr : []
    const proxy = (fn) => (...args) => list[fn](...args)
    return {
        list,
        records: list,
        rows: list,
        items: list,
        tree: list,
        data: list,
        children: list,
        total: list.length,
        totalCount: list.length,
        count: list.length,
        page: { totalCount: list.length, page: 1, pageSize: 10, list },
        pageNum: 1,
        pageSize: 10,
        current: 1,
        size: 10,
        length: list.length,
        map: proxy('map'),
        filter: proxy('filter'),
        forEach: proxy('forEach'),
        slice: proxy('slice'),
        find: proxy('find'),
        some: proxy('some'),
        every: proxy('every'),
        reduce: proxy('reduce'),
        concat: proxy('concat'),
        join: proxy('join'),
        includes: proxy('includes'),
        indexOf: proxy('indexOf'),
        at: proxy('at'),
        flatMap: proxy('flatMap'),
    }
}
