import { describe, it, expect, beforeEach, vi } from 'vitest'

// core.js 会间接引入整个路由/store 链（依赖浏览器环境），单测里 mock 掉身份读取
vi.mock('../handlers/core.js', () => ({
    getMockIdentity: () => 'platform',
}))

const { productManageHandlers } = await import('../handlers/productManage.js')

// 调用指定 mock handler，未找到直接抛错，便于定位
async function call(method, path, { query = {}, body = {} } = {}) {
    const handler = productManageHandlers.find(h => h.path === path && h.method === method)
    if (!handler) throw new Error(`未注册 mock 接口：${method} ${path}`)
    return handler.handler({ apiPath: path, method, query, body })
}

beforeEach(() => {
    try {
        localStorage.setItem('mock-identity', 'platform')
    } catch { /* node 环境无 localStorage，忽略 */ }
})

describe('整机开发 / 产品列表', () => {
    it('列表支持分页、筛选与 modelVersion 过滤', async () => {
        const res = await call('POST', '/product/list', { body: { page: 1, pageSize: 10, modelVersion: 1, productKind: 2, companyId: '0' } })
        expect(res.code).toBe(0)
        expect(res.data.list.length).toBeGreaterThan(0)
        expect(res.data.page.totalCount).toBeGreaterThan(10)
        expect(res.data.list.every(p => p.modelVersion === 1 && p.productKind === 2)).toBe(true)
        expect(res.data.list[0].companyName).toBeTruthy()
    })

    it('创建 → 编辑 → 发布 → 审核通过 → 删除 全流程', async () => {
        const searchRes = await call('POST', '/product/list', { body: { page: 1, pageSize: 10, modelVersion: 1, productKind: 2, companyId: '0' } })
        const first = searchRes.data.list[0]

        // 复制一份，得到新产品（不污染种子数据供后续断言）
        const copied = await call('POST', '/product/copy', { body: { productId: first.productId, productName: '待发布产品' } })
        expect(copied.code).toBe(0)
        const productId = copied.data.productId
        expect(productId).toBeTruthy()

        // 编辑
        const updated = await call('POST', '/product/update', { body: { productId, productName: '已改名产品', productModel: 'M-1' } })
        expect(updated.code).toBe(0)
        const detail = await call('GET', '/product/get', { query: { productId } })
        expect(detail.data.productName).toBe('已改名产品')
        expect(detail.data.productStatus).toBe(1)

        // 发布 → 待审核
        expect((await call('POST', '/product/release', { body: { productId } })).code).toBe(0)
        expect((await call('GET', '/product/get', { query: { productId } })).data.productStatus).toBe(3)

        // 审核通过并定价
        expect((await call('POST', '/product/audit', { body: { productId, auditStatus: 2, licensePrice: 1999 } })).code).toBe(0)
        const afterAudit = await call('GET', '/product/get', { query: { productId } })
        expect(afterAudit.data.productStatus).toBe(4)
        expect(afterAudit.data.licensePrice).toBe(1999)

        // 购买授权
        expect((await call('POST', '/product/purchaseLicense', { body: { productId, availableLicenseCount: 5 } })).data.code).toBe(0)
        expect((await call('GET', '/product/get', { query: { productId } })).data.availableLicenseCount).toBe(5)

        // 删除
        expect((await call('DELETE', '/product/delete', { query: { productId } })).code).toBe(0)
        expect((await call('GET', '/product/get', { query: { productId } })).code).not.toBe(0)
    })

    it('创建产品需要企业 ID 与合法叶子类目', async () => {
        const res = await call('POST', '/product/add', { body: { modelVersion: 1, categoryId: 4, productName: '新枪机', productKind: 2 } })
        expect(res.code).not.toBe(0)

        const okRes = await call('POST', '/product/add', { body: { companyId: '1001', modelVersion: 1, categoryId: 4, productName: '新枪机', productKind: 2 } })
        expect(okRes.code).toBe(0)
        const detail = await call('GET', '/product/get', { query: { productId: okRes.data.productId } })
        expect(detail.data.categoryName).toBe('枪机')
        expect(detail.data.companyName).toBe('示例智能科技有限公司')
    })
})

describe('产品审核 / 授权', () => {
    it('审核列表按 modelVersion 过滤，审核驳回后状态为 5', async () => {
        const listRes = await call('POST', '/product/listProductAudits', { body: { page: 1, pageSize: 20, modelVersion: 1 } })
        expect(listRes.code).toBe(0)
        const pending = listRes.data.list.find(p => p.productStatus === 3)
        expect(pending).toBeTruthy()

        const rejected = await call('POST', '/product/audit', { body: { productId: pending.productId, auditStatus: 3, auditRemark: '资料不全' } })
        expect(rejected.code).toBe(0)
        const detail = await call('GET', '/product/get', { query: { productId: pending.productId } })
        expect(detail.data.productStatus).toBe(5)
        expect(detail.data.auditRemark).toBe('资料不全')
    })

    it('赠送授权列表与手动赠送', async () => {
        const before = await call('POST', '/product/listLicenseGrants', { body: { productId: '100101', page: 1, pageSize: 10 } })
        expect(before.data.list.length).toBeGreaterThan(0)
        const count = before.data.page.totalCount
        const gift = await call('POST', '/product/grantLicense', { body: { productId: '100101', quantity: 3, grantReason: '测试赠送', grantLicenseType: 1 } })
        expect(gift.code).toBe(0)
        const after = await call('POST', '/product/listLicenseGrants', { body: { productId: '100101', page: 1, pageSize: 10 } })
        expect(after.data.page.totalCount).toBe(count + 1)
        expect(after.data.list[0].grantReason).toBe('测试赠送')
    })

    it('自动赠送配置可保存', async () => {
        const saved = await call('POST', '/product/updateGrantLicenseConfig', { body: { isPresent: 1, testCount: 20, produceCount: 2 } })
        expect(saved.code).toBe(0)
        const cfg = await call('GET', '/product/getGrantLicenseConfig')
        expect(cfg.data.testCount).toBe(20)
        expect(cfg.data.produceCount).toBe(2)
    })
})

describe('产品开发配置', () => {
    it('默认配置含类目可选能力，保存后可回读', async () => {
        const res = await call('GET', '/product/capabilities', { query: { productId: '100101', configType: 1 } })
        expect(res.code).toBe(0)
        expect(res.data.capabilityConfigs[0].standard.optional.length).toBeGreaterThan(0)
        expect(JSON.parse(res.data.configJson).DeviceInfo).toBeTruthy()

        const selected = [res.data.capabilityConfigs[0].standard.optional[0]]
        const save = await call('POST', '/product/dev', { body: { productId: '100101', configType: 1, configJson: '{"DeviceInfo":{"VoicePlayAbility":2}}', capabilitySelectedList: selected } })
        expect(save.code).toBe(0)
        const reload = await call('GET', '/product/capabilities', { query: { productId: '100101', configType: 1 } })
        expect(JSON.parse(reload.data.configJson).DeviceInfo.VoicePlayAbility).toBe(2)
        expect(reload.data.capabilityConfigs[0].standard.selected.length).toBe(1)
    })

    it('算法列表区分端侧/平台算法，支持事件与自定义事件', async () => {
        const res = await call('GET', '/iot/algorithm/getAlgorithmList')
        expect(res.data.some(a => a.algorithmType === 1 && a.id === 1000)).toBe(true)
        expect(res.data.some(a => a.algorithmType === 2)).toBe(true)

        const events = await call('GET', '/iot/algorithm/getAlgorithmEventList', { query: { AIIoTType: 1000 } })
        expect(events.data[0].eventId).toBeTruthy()

        const caps = await call('GET', '/product/algorithm/capabilities', { query: { AIIoTType: 1000, productId: '100101' } })
        expect(Array.isArray(caps.data.standard.optional)).toBe(true)

        const add = await call('POST', '/iot/algorithm/addCustomEvent', { body: { companyId: '1001', eventId: 3001, name: '自定义事件', id: 1000, description: 'desc' } })
        expect(add.code).toBe(0)
        const customs = await call('GET', '/iot/algorithm/getCustomEventList', { query: { companyId: '1001' } })
        expect(customs.data.some(e => e.eventId === 3001)).toBe(true)
    })
})

describe('V4 产品', () => {
    it('详情返回类目 ID 与能力统计，支持配置保存', async () => {
        const detail = await call('GET', '/thingModelV4/product/detail', { query: { productId: '300101' } })
        expect(detail.code).toBe(0)
        expect(detail.data.categoryId).toBe(202)
        expect(detail.data.standardCount).toBeGreaterThan(0)

        const capRes = await call('GET', '/thingModelV4/product/capability-config', { query: { productId: '300101' } })
        expect(capRes.data.list.length).toBeGreaterThan(0)

        const saved = await call('POST', '/thingModelV4/product/capability-config/save', { body: { productId: '300101', capabilities: capRes.data.list.slice(0, 2) } })
        expect(saved.code).toBe(0)
        const detail2 = await call('GET', '/thingModelV4/product/detail', { query: { productId: '300101' } })
        expect(detail2.data.standardCount + detail2.data.customCount).toBe(2)

        const appCfg = await call('GET', '/thingModelV4/product/app-config', { query: { productId: '300101' } })
        expect(appCfg.data.inheritedFromCategoryName).toBe('枪机摄像机')
        expect(JSON.parse(appCfg.data.config).resolutionMode).toBeTruthy()

        expect((await call('POST', '/thingModelV4/product/app-config/save', { body: { productId: '300101', config: '{"resolutionMode":{"mode":"pixel"}}' } })).code).toBe(0)
        const appCfg2 = await call('GET', '/thingModelV4/product/app-config', { query: { productId: '300101' } })
        expect(appCfg2.data.ownConfig).toBe(true)
        expect(JSON.parse(appCfg2.data.config).resolutionMode.mode).toBe('pixel')

        const services = await call('GET', '/thingModelV4/product/services', { query: { productId: '300101' } })
        expect(services.data.list.length).toBeGreaterThan(0)
        expect((await call('POST', '/thingModelV4/product/services/save', { body: { productId: '300101', list: services.data.list } })).code).toBe(0)
    })

    it('V4 类目详情返回链路标识符', async () => {
        const res = await call('GET', '/thingModelV4/category/detail', { query: { categoryId: 202 } })
        expect(res.code).toBe(0)
        expect(res.data.chain.map(c => c.identifier)).toEqual(['IpcCamera', 'BulletCamera'])
    })

    it('V4 复制与删除', async () => {
        const copied = await call('POST', '/thingModelV4/product/copy', { body: { productId: '300101', productName: 'V4 副本', descr: '副本描述' } })
        expect(copied.code).toBe(0)
        expect((await call('GET', '/product/get', { query: { productId: copied.data.productId } })).data.productDescr).toBe('副本描述')
        expect((await call('DELETE', '/thingModelV4/product/delete', { query: { productId: copied.data.productId } })).code).toBe(0)
    })
})

describe('生态方案库', () => {
    it('方案列表按版本过滤，详情包含能力配置', async () => {
        const list = await call('POST', '/ecosystem/solution/list', { body: { page: 1, pageSize: 10, modelVersion: 2 } })
        expect(list.code).toBe(0)
        expect(list.data.list.length).toBeGreaterThan(0)
        expect(list.data.list.every(s => s.modelVersion === 2)).toBe(true)
        expect(typeof list.data.adoptedCount).toBe('number')

        const detail = await call('GET', '/ecosystem/solution/detail', { query: { solutionId: list.data.list[0].solutionId } })
        expect(detail.code).toBe(0)
        expect(detail.data.capabilityConfigs[0].standard.selected[0].capabilityJson).toBeTruthy()
        expect(JSON.parse(detail.data.capabilityConfigs[0].standard.selected[0].capabilityJson).DataType).toBeTruthy()
    })

    it('提交上架 → 审核通过 → 上架可见；我的方案支持编辑/下架/重新提交', async () => {
        const submit = await call('POST', '/ecosystem/solution/submit', { body: { productId: '300203', description: '新方案描述', techParams: '参数', hardwarePrice: 88.5, openScope: 1, targetMode: 1, images: [], documents: [] } })
        expect(submit.code).toBe(0)
        const solutionId = submit.data.solutionId

        const audits = await call('POST', '/ecosystem/solution/audit/list', { body: { page: 1, pageSize: 20, auditStatus: 1 } })
        const auditRow = audits.data.list.find(a => a.solutionId === solutionId)
        expect(auditRow).toBeTruthy()

        expect((await call('POST', '/product/audit', { body: { auditId: auditRow.auditId, auditStatus: 2, auditType: 2 } })).code).toBe(0)

        const publicList = await call('POST', '/ecosystem/solution/list', { body: { page: 1, pageSize: 20, modelVersion: 2 } })
        expect(publicList.data.list.some(s => s.solutionId === solutionId)).toBe(true)

        expect((await call('POST', '/ecosystem/solution/update', { body: { solutionId, description: '修改后的描述', hardwarePrice: 99 } })).code).toBe(0)
        expect((await call('POST', '/ecosystem/solution/remove', { body: { solutionId } })).code).toBe(0)
        const myList = await call('POST', '/ecosystem/solution/myList', { body: { page: 1, pageSize: 100 } })
        const row = myList.data.list.find(s => s.solutionId === solutionId)
        expect(row.status).toBe(2)
        expect(row.description).toBe('修改后的描述')

        expect((await call('POST', '/ecosystem/solution/resubmit', { body: { solutionId } })).code).toBe(0)
        const myList2 = await call('POST', '/ecosystem/solution/myList', { body: { page: 1, pageSize: 100 } })
        expect(myList2.data.list.find(s => s.solutionId === solutionId).status).toBe(0)
    })

    it('选用方案生成派生整机产品，并记录使用统计', async () => {
        const before = await call('POST', '/product/list', { body: { page: 1, pageSize: 10, modelVersion: 2, productKind: 2, companyId: '0' } })
        const adopt = await call('POST', '/ecosystem/solution/adopt', { body: { solutionId: 9001, derivedProductName: '我的派生枪机' } })
        expect(adopt.code).toBe(0)
        const detail = await call('GET', '/product/get', { query: { productId: adopt.data.productId } })
        expect(detail.data.productName).toBe('我的派生枪机')
        expect(detail.data.productSourceType).toBe(2)
        expect(detail.data.sourceCompanyId).toBe('1001')

        const stats = await call('GET', '/ecosystem/solution/usageStats', { query: { solutionId: 9001 } })
        expect(stats.data.enterpriseList.some(e => e.derivedProductName === '我的派生枪机')).toBe(true)
        expect(stats.data.totalEnterprises).toBe(stats.data.enterpriseList.length)

        const after = await call('POST', '/product/list', { body: { page: 1, pageSize: 10, modelVersion: 2, productKind: 2, companyId: '0' } })
        expect(after.data.page.totalCount).toBe(before.data.page.totalCount + 1)
    })
})

describe('配网单元', () => {
    it('列表 / 详情 / 新增 / 编辑 / 步骤 / 关联产品 / 删除', async () => {
        const list = await call('POST', '/product/networkunit/list', { body: { page: 1, pageSize: 10 } })
        expect(list.code).toBe(0)
        expect(list.data.list.length).toBeGreaterThan(0)
        expect(list.data.list[0].productCount).toBeGreaterThan(0)

        const added = await call('POST', '/product/networkunit/add', { body: { title: '新配网单元', language: 1, setModes: [2], priorMode: 2, remark: '', icon: '', guideIcon: '', guideInstallUrl: '', stepList: JSON.stringify([{ Step: 1, Title: '步骤一' }]) } })
        expect(added.code).toBe(0)
        const list2 = await call('POST', '/product/networkunit/list', { body: { page: 1, pageSize: 20, title: '新配网单元' } })
        const unit = list2.data.list[0]
        expect(unit.stepCount).toBe(1)

        const get = await call('GET', '/product/networkunit/get', { query: { id: unit.id } })
        expect(get.data.title).toBe('新配网单元')

        expect((await call('POST', '/product/networkunit/update', { body: { id: unit.id, title: '改名配网单元' } })).code).toBe(0)
        expect((await call('POST', '/product/networkunit/step/update', { body: { configId: unit.id, stepList: JSON.stringify([{ Step: 1, Title: 'a' }, { Step: 2, Title: 'b' }]) } })).code).toBe(0)
        expect((await call('GET', '/product/networkunit/get', { query: { id: unit.id } })).data.stepCount).toBe(2)

        const options = await call('POST', '/product/networkunit/product/options', { body: { configId: unit.id } })
        expect(options.data.list.length).toBeGreaterThan(0)
        expect((await call('POST', '/product/networkunit/product/add', { body: { configId: unit.id, productIds: [options.data.list[0].productId] } })).code).toBe(0)

        const products = await call('POST', '/product/networkunit/product/list', { body: { configId: unit.id, page: 1, pageSize: 10 } })
        expect(products.data.page.totalCount).toBe(1)
        expect((await call('POST', '/product/networkunit/product/delete', { body: { id: products.data.list[0].id } })).code).toBe(0)
        expect((await call('POST', '/product/networkunit/product/list', { body: { configId: unit.id, page: 1, pageSize: 10 } })).data.page.totalCount).toBe(0)

        expect((await call('DELETE', '/product/networkunit/delete', { query: { id: unit.id } })).code).toBe(0)
    })
})

describe('V4 物模型管理', () => {
    it('能力模块与能力项支持增删改查', async () => {
        const modules = await call('GET', '/thingModelV4/module/list', { query: { companyId: '0', sourceType: 1 } })
        expect(modules.data.list.length).toBeGreaterThan(0)
        expect(modules.data.list[0].capabilityCount).toBeGreaterThan(0)

        const addedModule = await call('POST', '/thingModelV4/module/add', { body: { companyId: '0', sourceType: 1, name: '测试模块', identifier: 'TestModule', descr: '' } })
        expect(addedModule.code).toBe(0)

        const addedCap = await call('POST', '/thingModelV4/capability/add', {
            body: {
                companyId: '0', sourceType: 1, moduleId: addedModule.data.id,
                capabilityName: '测试能力', identifier: 'test_capability', capabilityType: 1,
                params: JSON.stringify({ params: [{ key: 'test_capability', name: '测试能力', dataType: 'int' }] }), descr: '',
            },
        })
        expect(addedCap.code).toBe(0)

        const list = await call('POST', '/thingModelV4/capability/list', { body: { companyId: '0', sourceType: 1, moduleId: addedModule.data.id, page: 1, pageSize: 20 } })
        expect(list.data.list.some(c => c.identifier === 'test_capability')).toBe(true)
        expect(list.data.list[0].paramCount).toBe(1)

        expect((await call('POST', '/thingModelV4/capability/update', { body: { id: addedCap.data.id, capabilityName: '改名能力', capabilityType: 1, moduleId: addedModule.data.id } })).code).toBe(0)
        expect((await call('DELETE', '/thingModelV4/capability/delete', { query: { id: addedCap.data.id } })).code).toBe(0)
        expect((await call('DELETE', '/thingModelV4/module/delete', { query: { id: addedModule.data.id } })).code).toBe(0)
    })

    it('类目树/详情带动态统计，类目支持新增/编辑/删除', async () => {
        const tree = await call('GET', '/thingModelV4/category/tree')
        expect(tree.data.list.length).toBeGreaterThan(0)
        const camera = tree.data.list.find(n => n.identifier === 'IpcCamera')
        expect(camera.capabilityCount).toBeGreaterThan(0)
        expect(camera.children.length).toBeGreaterThan(0)

        const added = await call('POST', '/thingModelV4/category/add', { body: { parentId: camera.id, name: '测试子类目', identifier: 'TestSubCategory', descr: '' } })
        expect(added.code).toBe(0)
        const tree2 = await call('GET', '/thingModelV4/category/tree')
        const parentNode = tree2.data.list.find(n => n.id === camera.id)
        expect(parentNode.children.some(n => n.id === added.data.id)).toBe(true)

        expect((await call('POST', '/thingModelV4/category/update', { body: { id: added.data.id, name: '改名子类目', identifier: 'TestSubCategory', descr: 'desc', parentId: camera.id } })).code).toBe(0)
        const detail = await call('GET', '/thingModelV4/category/detail', { query: { categoryId: added.data.id } })
        expect(detail.data.name).toBe('改名子类目')
        expect(detail.data.chain.map(c => c.identifier)).toEqual(['IpcCamera', 'TestSubCategory'])

        expect((await call('DELETE', '/thingModelV4/category/delete', { query: { id: added.data.id } })).code).toBe(0)
    })

    it('类目能力关联 / 参数 / 配置 / 服务可操作', async () => {
        const caps = await call('GET', '/thingModelV4/category/capabilities', { query: { categoryId: 202 } })
        expect(caps.data.totalCount).toBeGreaterThan(0)
        const available = await call('GET', '/thingModelV4/category/available-capabilities', { query: { categoryId: 202 } })
        const candidate = available.data.modules.flatMap(m => m.capabilities)[0]
        expect(candidate).toBeTruthy()

        const imported = await call('POST', '/thingModelV4/category/capabilities/import', { body: { categoryId: 202, capabilityIds: [candidate.id] } })
        expect(imported.data.importedCount).toBe(1)
        const caps2 = await call('GET', '/thingModelV4/category/capabilities', { query: { categoryId: 202 } })
        expect(caps2.data.totalCount).toBe(caps.data.totalCount + 1)

        const targetCap = caps2.data.modules.flatMap(m => m.capabilities).find(c => c.id === candidate.id)
        expect((await call('POST', '/thingModelV4/category/capabilities/param', { body: { categoryId: 202, capabilityId: targetCap.id, params: JSON.stringify({ params: [{ key: 'a', name: '参数A', dataType: 'int' }] }) } })).code).toBe(0)
        expect((await call('DELETE', '/thingModelV4/category/capabilities/param', { query: { categoryId: 202, capabilityId: targetCap.id, paramIdentifier: 'a' } })).code).toBe(0)
        expect((await call('DELETE', '/thingModelV4/category/capabilities', { query: { categoryId: 202, capabilityId: targetCap.id } })).code).toBe(0)

        const appCfg = await call('GET', '/thingModelV4/category/app-config', { query: { categoryId: 202 } })
        expect(appCfg.code).toBe(0)
        expect(JSON.parse(appCfg.data.config).resolutionMode).toBeTruthy()
        expect((await call('POST', '/thingModelV4/category/app-config/save', { body: { categoryId: 202, config: '{"resolutionMode":{"mode":"pixel"}}' } })).code).toBe(0)
        const appCfg2 = await call('GET', '/thingModelV4/category/app-config', { query: { categoryId: 202 } })
        expect(appCfg2.data.ownConfig).toBe(true)

        const prodCfg = await call('GET', '/thingModelV4/category/product-config', { query: { categoryId: 202 } })
        expect(prodCfg.code).toBe(0)
        expect((await call('POST', '/thingModelV4/category/product-config/save', { body: { categoryId: 202, config: JSON.stringify({ commModes: [2] }) } })).code).toBe(0)

        const services = await call('GET', '/thingModelV4/category/services', { query: { categoryId: 202 } })
        expect(services.data.list.length).toBeGreaterThan(0)
        const availableServices = await call('GET', '/thingModelV4/category/services/available', { query: { categoryId: 202 } })
        expect(availableServices.data.list.length).toBeGreaterThan(0)
        const svc = availableServices.data.list[0]
        const impSvc = await call('POST', '/thingModelV4/category/services/import', { body: { categoryId: 202, serviceIds: [svc.serviceId] } })
        expect(impSvc.data.importedCount).toBe(1)
        expect((await call('POST', '/thingModelV4/category/services/toggle', { body: { categoryId: 202, serviceId: svc.serviceId, enabled: false } })).code).toBe(0)
        expect((await call('DELETE', '/thingModelV4/category/services', { query: { categoryId: 202, serviceId: svc.serviceId } })).code).toBe(0)
    })
})

describe('旧版物模型管理', () => {
    it('类目树 / 增删改 / 能力导入', async () => {
        const tree = await call('GET', '/iot/category/tree')
        expect(tree.code).toBe(0)
        expect(tree.data.length).toBeGreaterThan(0)
        const camera = tree.data.find(n => n.identifier === 'Camera')
        expect(camera.children.length).toBeGreaterThan(0)
        expect(camera.children[0].children[0].standardCapCount).toBeGreaterThan(0)

        const added = await call('POST', '/iot/category/add', { body: { parentId: camera.id, name: '测试旧类目', identifier: 'OldTestCategory', descr: '' } })
        expect(added.code).toBe(0)
        expect((await call('POST', '/iot/category/update', { body: { id: added.data.id, name: '改名旧类目', identifier: 'OldTestCategory', descr: 'd', parentId: camera.id } })).code).toBe(0)
        const detailCaps = await call('GET', '/iot/category/capabilities', { query: { id: added.data.id, sourceType: 1 } })
        expect(detailCaps.data.totalCount).toBeGreaterThan(0)

        const available = await call('GET', '/iot/category/available-capabilities', { query: { id: added.data.id, sourceType: 1 } })
        const firstAvailable = available.data.modules[0]?.capabilities?.[0]
        if (firstAvailable) {
            const imp = await call('POST', '/iot/category/capabilities/import', { body: { id: added.data.id, capabilityIds: [firstAvailable.id] } })
            expect(imp.code).toBe(0)
        }
        expect((await call('DELETE', '/iot/category/delete', { query: { id: added.data.id } })).code).toBe(0)
    })

    it('模块与能力项 CRUD', async () => {
        const modules = await call('GET', '/iot/module/all', { query: { companyId: '0', sourceType: 1 } })
        expect(modules.data.length).toBeGreaterThan(0)

        const addedModule = await call('POST', '/iot/module/add', { body: { companyId: '0', sourceType: 1, name: '旧测试模块', identifier: 'OldTestModule' } })
        expect(addedModule.code).toBe(0)

        const addedCap = await call('POST', '/iot/capability/add', {
            body: {
                companyId: '0', sourceType: 1, capabilityScheme: 1, moduleId: addedModule.data.id, capabilityType: 1,
                capabilityJson: JSON.stringify({ DataType: 'int', Name: '旧测试能力', Identifier: 'old_test_cap', Min: 0, Max: 10 }),
                descr: '',
            },
        })
        expect(addedCap.code).toBe(0)
        expect(addedCap.data.capabilityName).toBe('旧测试能力')

        const list = await call('POST', '/iot/capability/list', { body: { companyId: '0', sourceType: 1, capabilityScheme: 1, moduleId: addedModule.data.id, page: 1, pageSize: 10 } })
        expect(list.data.list.some(c => c.id === addedCap.data.id)).toBe(true)

        expect((await call('POST', '/iot/capability/update', { body: { id: addedCap.data.id, capabilityName: '旧能力改名', capabilityType: 1, moduleId: addedModule.data.id } })).code).toBe(0)
        expect((await call('DELETE', '/iot/capability/delete', { query: { id: addedCap.data.id } })).code).toBe(0)
        expect((await call('DELETE', '/iot/module/delete', { query: { id: addedModule.data.id } })).code).toBe(0)
    })
})

describe('旧版 App 配置与依赖', () => {
    it('默认配置可读写', async () => {
        const res = await call('GET', '/product/getAppConfig', { query: { productId: '100101' } })
        expect(res.code).toBe(0)
        expect(Array.isArray(res.data.installationSteps)).toBe(true)
        expect(res.data.defaultConfig.PriorStreamID).toBe(0)

        expect((await call('POST', '/product/saveAppConfig', { body: { productId: '100101', defaultConfig: { ...res.data.defaultConfig, PlayRestrictionFlag: 1, PlayLenth: 30 } } })).code).toBe(0)
        const res2 = await call('GET', '/product/getAppConfig', { query: { productId: '100101' } })
        expect(res2.data.defaultConfig.PlayRestrictionFlag).toBe(1)
        expect(res2.data.installationSteps.length).toBe(res.data.installationSteps.length)
    })

    it('企业与类目下拉可用', async () => {
        const companies = await call('GET', '/company/getRelatedCompanies', { query: { companyId: '0' } })
        expect(companies.data.subCompanies.length).toBeGreaterThan(0)
        expect(companies.data.subCompanies[0].companyName).toBeTruthy()

        const categoryTree = await call('GET', '/iot/category/tree')
        expect(Array.isArray(categoryTree.data)).toBe(true)
        expect(categoryTree.data[0].children.length).toBeGreaterThan(0)

        const v4Tree = await call('GET', '/thingModelV4/category/tree')
        expect(v4Tree.data.list.length).toBeGreaterThan(0)

        const options = await call('GET', '/product/getProductList', { query: { companyId: '1001', productKind: 1 } })
        expect(Array.isArray(options.data)).toBe(true)
        expect(options.data.every(p => p.productKind === 1)).toBe(true)
    })
})
