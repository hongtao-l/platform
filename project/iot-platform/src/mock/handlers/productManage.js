// 产品管理模块 mock：整机开发 / 方案开发 / 产品审核 / 产品开发配置 / App 配置 / 授权 / 生态方案 / 配网单元
// 数据保存在内存中，增删改在当前会话内生效（刷新页面后重置）
import { ok, fail, nowSec } from '../response.js'
import { getMockIdentity } from './core.js'

// ======================= 通用工具 =======================

const DAY = 86400
const daysAgo = (n) => nowSec() - Math.round(n * DAY)

function paginate(list, params = {}) {
    const page = Number(params.page) || 1
    const pageSize = Number(params.pageSize) || 10
    const start = (page - 1) * pageSize
    return {
        list: list.slice(start, start + pageSize),
        page: { totalCount: list.length, page, pageSize },
    }
}

const isPlatformUser = () => getMockIdentity() !== 'enterprise'
const currentCompanyId = () => (isPlatformUser() ? '0' : '1001')
const currentUserName = () => (isPlatformUser() ? '平台管理员' : '企业管理员')

function includesText(value, keyword) {
    if (keyword === undefined || keyword === null || keyword === '') return true
    return String(value ?? '').toLowerCase().includes(String(keyword).toLowerCase())
}

function inTimeRange(ts, startTime, endTime) {
    if (startTime && Number(ts) < Number(startTime)) return false
    if (endTime && Number(ts) > Number(endTime)) return false
    return true
}

// ======================= 企业 =======================

const COMPANIES = [
    { companyId: '0', companyName: '鹤梦云生态平台', name: '鹤梦云生态平台' },
    { companyId: '1001', companyName: '示例智能科技有限公司', name: '示例智能科技有限公司' },
    { companyId: '1002', companyName: '星河智能硬件有限公司', name: '星河智能硬件有限公司' },
    { companyId: '1003', companyName: '云帆物联科技有限公司', name: '云帆物联科技有限公司' },
]

const findCompany = (id) => COMPANIES.find(c => String(c.companyId) === String(id)) || { companyId: String(id || ''), companyName: '', name: '' }
const companyNameOf = (id) => findCompany(id).companyName

// ======================= 类目（V1：/iot/category） =======================

const v1CategoryRaw = [
    {
        id: 1, parentId: null, name: '摄像机', identifier: 'Camera', descr: '视频监控类设备', children: [
            {
                id: 2, parentId: 1, name: 'IPC摄像机', identifier: 'IpcCamera', descr: '网络摄像机', children: [
                    { id: 3, parentId: 2, name: '球机', identifier: 'PtzCamera', descr: '云台球机' },
                    { id: 4, parentId: 2, name: '枪机', identifier: 'BulletCamera', descr: '固定枪机' },
                    { id: 5, parentId: 2, name: '半球', identifier: 'DomeCamera', descr: '半球摄像机' },
                ]
            },
            { id: 6, parentId: 1, name: '低功耗摄像机', identifier: 'LowPowerCamera', descr: '电池供电低功耗摄像机' },
        ]
    },
    {
        id: 7, parentId: null, name: '智能门锁', identifier: 'SmartLock', descr: '智能门锁类设备', children: [
            { id: 8, parentId: 7, name: '执手锁', identifier: 'HandleLock', descr: '执手智能锁' },
            { id: 9, parentId: 7, name: '推拉锁', identifier: 'SlideLock', descr: '推拉智能锁' },
        ]
    },
    { id: 10, parentId: null, name: '香薰机', identifier: 'AromaDiffuser', descr: '香薰机设备' },
    {
        id: 11, parentId: null, name: '传感器', identifier: 'Sensor', descr: '传感探测类设备', children: [
            { id: 12, parentId: 11, name: '门磁传感器', identifier: 'DoorSensor', descr: '门窗开合检测' },
            { id: 13, parentId: 11, name: '红外探测器', identifier: 'PirSensor', descr: '人体红外检测' },
            { id: 14, parentId: 11, name: '烟感探测器', identifier: 'SmokeDetector', descr: '烟雾报警检测' },
        ]
    },
]

function normalizeV1Tree(nodes) {
    return (nodes || []).map(node => {
        const children = normalizeV1Tree(node.children)
        return {
            id: node.id,
            parentId: node.parentId ?? null,
            name: node.name,
            identifier: node.identifier || '',
            descr: node.descr || '',
            isLeaf: children.length === 0,
            children,
        }
    })
}

const v1CategoryTree = normalizeV1Tree(v1CategoryRaw)

function flattenTree(nodes, acc = []) {
    for (const node of nodes || []) {
        acc.push(node)
        flattenTree(node.children, acc)
    }
    return acc
}

const v1CategoryFlat = flattenTree(v1CategoryTree).map(({ children, ...rest }) => rest)

function findV1Category(id) {
    let hit = null
    const walk = (nodes) => {
        for (const node of nodes || []) {
            if (Number(node.id) === Number(id)) { hit = node; return }
            walk(node.children)
            if (hit) return
        }
    }
    walk(v1CategoryTree)
    return hit
}

// ======================= 类目（V4：/thingModelV4/category） =======================

function mkV4Category(input) {
    return {
        parentId: null,
        identifier: '',
        descr: '',
        capabilityCount: 0,
        appConfigCount: 0,
        productConfigCount: 0,
        serviceCount: 0,
        sort: 0,
        ...input,
    }
}

const v4CategorySeed = [
    mkV4Category({
        id: 201, name: '摄像机', identifier: 'IpcCamera', descr: '视频监控类设备', capabilityCount: 12, appConfigCount: 2, productConfigCount: 2, serviceCount: 3,
        children: [
            mkV4Category({ id: 202, parentId: 201, name: '枪机摄像机', identifier: 'BulletCamera', descr: '固定枪机摄像机', capabilityCount: 8, appConfigCount: 1, productConfigCount: 1, serviceCount: 2 }),
            mkV4Category({ id: 203, parentId: 201, name: '球形摄像机', identifier: 'PtzCamera', descr: '云台球机摄像机', capabilityCount: 10, appConfigCount: 1, productConfigCount: 1, serviceCount: 2 }),
            mkV4Category({ id: 204, parentId: 201, name: '低功耗摄像机', identifier: 'LowPowerCamera', descr: '电池供电低功耗摄像机', capabilityCount: 9, appConfigCount: 1, productConfigCount: 1, serviceCount: 2 }),
        ]
    }),
    mkV4Category({
        id: 205, name: '智能门锁', identifier: 'SmartLock', descr: '智能门锁类设备', capabilityCount: 6, appConfigCount: 1, productConfigCount: 1, serviceCount: 2,
        children: [
            mkV4Category({ id: 206, parentId: 205, name: '执手智能锁', identifier: 'SmartLockHandle', descr: '执手款智能门锁', capabilityCount: 6, appConfigCount: 1, productConfigCount: 1, serviceCount: 2 }),
        ]
    }),
    mkV4Category({ id: 207, name: '香薰机', identifier: 'AromaDiffuser', descr: '香薰机设备', capabilityCount: 5, appConfigCount: 0, productConfigCount: 1, serviceCount: 1 }),
    mkV4Category({
        id: 208, name: '传感器', identifier: 'Sensor', descr: '传感探测类设备', capabilityCount: 4, appConfigCount: 0, productConfigCount: 1, serviceCount: 1,
        children: [
            mkV4Category({ id: 209, parentId: 208, name: '门磁传感器', identifier: 'DoorSensor', descr: '门窗开合检测传感器', capabilityCount: 4, appConfigCount: 0, productConfigCount: 1, serviceCount: 1 }),
            mkV4Category({ id: 210, parentId: 208, name: '烟感探测器', identifier: 'SmokeDetector', descr: '烟雾报警探测器', capabilityCount: 4, appConfigCount: 0, productConfigCount: 1, serviceCount: 1 }),
        ]
    }),
    mkV4Category({ id: 211, name: '测试摄像机', identifier: 'TestCameraCategory', descr: '用于联调测试的摄像机类目', capabilityCount: 3, appConfigCount: 1, productConfigCount: 1, serviceCount: 1 }),
]

const v4CategoryTree = v4CategorySeed
const v4CategoryFlat = flattenTree(v4CategoryTree)
function findV4Category(id) {
    let hit = null
    const walk = (nodes) => {
        for (const node of nodes || []) {
            if (Number(node.id) === Number(id)) { hit = node; return }
            walk(node.children)
            if (hit) return
        }
    }
    walk(v4CategoryTree)
    return hit
}

function v4CategoryPath(categoryId) {
    const chain = []
    let current = findV4Category(categoryId)
    while (current) {
        chain.unshift(current)
        current = current.parentId ? findV4Category(current.parentId) : null
    }
    return chain
}

function stripV4Children(node) {
    return { ...node, children: undefined }
}

// ======================= 产品数据 =======================

let productIdSeed = 400000

function seedProduct(p) {
    const isV4 = Number(p.modelVersion) === 2
    const category = isV4 ? findV4Category(p.modelCategoryId) : findV1Category(p.categoryId)
    const company = findCompany(p.companyId)
    const base = {
        productModel: '',
        productDescr: '',
        picture: '',
        defaultProductId: '',
        channelCount: 0,
        productType: 3,
        countryAuthType: 0,
        countryNameList: [],
        modelVersion: 1,
        modelCategoryId: 0,
        categoryName: category?.name || '',
        productSourceType: 1,
        productKind: 2,
        productStatus: 1,
        licensePrice: 0,
        testLicenseCount: 10,
        freeLicenseCount: 0,
        availableLicenseCount: 0,
        adminRemark: '',
        auditRemark: '',
        parentsPcbaId: '',
        parentsPcbaName: '',
        parentsPcbaCompanyId: '',
        parentsPcbaCompanyName: '',
        sourceProductId: '',
        sourceProductName: '',
        sourceCompanyId: '',
        sourceCompanyName: '',
        machineCount: 0,
        isAdopted: false,
        createdBy: currentUserName(),
        updatedBy: '平台管理员',
        createdAt: daysAgo(20),
        updatedAt: daysAgo(2),
    }
    return {
        ...base,
        ...p,
        companyId: String(p.companyId),
        companyName: company.companyName,
        enterpriseName: company.companyName,
    }
}

const products = [
    // ---------- V1 整机产品 ----------
    seedProduct({
        productId: '100101', productName: '枪机 IPC 标准版', productModel: 'IPC-G100',
        productDescr: '室外固定枪机，支持 4MP 高清、红外夜视与移动侦测',
        categoryId: 4, productSourceType: 1, productKind: 2, productStatus: 4,
        licensePrice: 1500, testLicenseCount: 10, freeLicenseCount: 5, availableLicenseCount: 120,
        companyId: '1001', updatedBy: '张明', createdAt: daysAgo(45), updatedAt: daysAgo(3),
    }),
    seedProduct({
        productId: '100102', productName: '云台 IPC Pro', productModel: 'IPC-P200',
        productDescr: '室内云台摄像机，支持 360° 旋转与双向语音',
        categoryId: 3, productSourceType: 2, productKind: 2, productStatus: 1,
        sourceProductId: '200101', sourceProductName: '公版云台方案', sourceCompanyId: '1001', sourceCompanyName: '示例智能科技有限公司',
        parentsPcbaId: '200101', parentsPcbaName: '公版云台方案', parentsPcbaCompanyId: '1001', parentsPcbaCompanyName: '示例智能科技有限公司',
        testLicenseCount: 10, companyId: '1001', updatedBy: '张明', createdAt: daysAgo(30), updatedAt: daysAgo(1),
    }),
    seedProduct({
        productId: '100103', productName: '智能门锁 S1', productModel: 'LOCK-S1',
        productDescr: '执手式智能门锁，支持指纹、密码、IC 卡开锁',
        categoryId: 8, productSourceType: 1, productKind: 2, productStatus: 3,
        testLicenseCount: 10, companyId: '1001', updatedBy: '李静', createdAt: daysAgo(18), updatedAt: daysAgo(1),
    }),
    seedProduct({
        productId: '100104', productName: '门磁传感器 T1', productModel: 'SENSOR-T1',
        productDescr: '低功耗门窗开合传感器',
        categoryId: 12, productSourceType: 1, productKind: 2, productStatus: 5,
        auditRemark: '产品资料不完整，请补充产品描述与产品图',
        companyId: '1001', updatedBy: '李静', createdAt: daysAgo(14), updatedAt: daysAgo(1),
    }),
    seedProduct({
        productId: '100105', productName: '香薰机 A1', productModel: 'AROMA-A1',
        productDescr: '桌面香薰机，支持雾化档位与定时',
        categoryId: 10, productSourceType: 2, productKind: 2, productStatus: 4,
        sourceProductId: '200102', sourceProductName: '香薰机方案 V2', sourceCompanyId: '1002', sourceCompanyName: '星河智能硬件有限公司',
        parentsPcbaId: '200102', parentsPcbaName: '香薰机方案 V2', parentsPcbaCompanyId: '1002', parentsPcbaCompanyName: '星河智能硬件有限公司',
        licensePrice: 800, testLicenseCount: 10, freeLicenseCount: 3, availableLicenseCount: 50,
        companyId: '1001', updatedBy: '张明', createdAt: daysAgo(40), updatedAt: daysAgo(5),
    }),
    seedProduct({
        productId: '100106', productName: '引用款枪机', productModel: 'IPC-G100-REF',
        productDescr: '来自设备调拨的引用产品（只读）',
        categoryId: 4, productSourceType: 3, productKind: 2, productStatus: 4,
        sourceProductId: '200101', sourceProductName: '公版云台方案', sourceCompanyId: '1002', sourceCompanyName: '星河智能硬件有限公司',
        licensePrice: 1200, availableLicenseCount: 30,
        companyId: '1001', updatedBy: '平台管理员', createdAt: daysAgo(28), updatedAt: daysAgo(8),
    }),
    seedProduct({
        productId: '100107', productName: '红外探测器 P2', productModel: 'SENSOR-P2',
        productDescr: '人体红外移动侦测探测器',
        categoryId: 13, productSourceType: 1, productKind: 2, productStatus: 1,
        companyId: '1002', updatedBy: '王磊', createdAt: daysAgo(12), updatedAt: daysAgo(2),
    }),
    seedProduct({
        productId: '100108', productName: '低功耗摄像机 L1', productModel: 'CAM-L1',
        productDescr: '电池供电低功耗摄像机，支持 PIR 唤醒',
        categoryId: 6, productSourceType: 1, productKind: 2, productStatus: 4,
        licensePrice: 1800, availableLicenseCount: 80,
        companyId: '1002', updatedBy: '王磊', createdAt: daysAgo(50), updatedAt: daysAgo(6),
    }),
    seedProduct({
        productId: '100109', productName: '推拉智能锁 S2', productModel: 'LOCK-S2',
        productDescr: '推拉式智能门锁',
        categoryId: 9, productSourceType: 1, productKind: 2, productStatus: 3,
        companyId: '1003', updatedBy: '陈晨', createdAt: daysAgo(9), updatedAt: daysAgo(1),
    }),
    seedProduct({
        productId: '100110', productName: '烟感探测器 Y1', productModel: 'SENSOR-Y1',
        productDescr: '独立式烟感报警探测器',
        categoryId: 14, productSourceType: 1, productKind: 2, productStatus: 1,
        companyId: '1003', updatedBy: '陈晨', createdAt: daysAgo(6), updatedAt: daysAgo(1),
    }),
    seedProduct({
        productId: '100111', productName: '半球摄像机 H1', productModel: 'IPC-H1',
        productDescr: '室内半球摄像机，支持 2K 高清与红外夜视',
        categoryId: 5, productSourceType: 1, productKind: 2, productStatus: 4,
        licensePrice: 1300, availableLicenseCount: 45,
        companyId: '1001', updatedBy: '张明', createdAt: daysAgo(4), updatedAt: daysAgo(1),
    }),

    // ---------- V1 方案产品（productKind=1） ----------
    seedProduct({
        productId: '200101', productName: '公版云台方案', productModel: 'PCBA-PTZ-01',
        productDescr: '平台公版云台摄像机 PCBA 方案',
        categoryId: 3, productSourceType: 1, productKind: 1, productStatus: 4,
        licensePrice: 2000, machineCount: 2, availableLicenseCount: 60,
        companyId: '1001', updatedBy: '平台管理员', createdAt: daysAgo(60), updatedAt: daysAgo(4),
    }),
    seedProduct({
        productId: '200102', productName: '香薰机方案 V2', productModel: 'PCBA-AROMA-02',
        productDescr: '香薰机通用 PCBA 方案',
        categoryId: 10, productSourceType: 1, productKind: 1, productStatus: 4,
        licensePrice: 1000, machineCount: 1, availableLicenseCount: 40,
        companyId: '1002', updatedBy: '王磊', createdAt: daysAgo(55), updatedAt: daysAgo(7),
    }),
    seedProduct({
        productId: '200103', productName: '低功耗摄像机公版方案', productModel: 'PCBA-LOWCAM-01',
        productDescr: '低功耗摄像机公版方案',
        categoryId: 6, productSourceType: 1, productKind: 1, productStatus: 1,
        companyId: '1001', updatedBy: '平台管理员', createdAt: daysAgo(35), updatedAt: daysAgo(3),
    }),
    seedProduct({
        productId: '200104', productName: '门锁基础方案', productModel: 'PCBA-LOCK-01',
        productDescr: '智能门锁公版方案',
        categoryId: 8, productSourceType: 1, productKind: 1, productStatus: 4,
        licensePrice: 1800, machineCount: 1, availableLicenseCount: 25,
        companyId: '1001', updatedBy: '张明', createdAt: daysAgo(70), updatedAt: daysAgo(10),
    }),
    seedProduct({
        productId: '200105', productName: '传感器公版方案', productModel: 'PCBA-SENSOR-01',
        productDescr: '传感器通用方案',
        categoryId: 12, productSourceType: 1, productKind: 1, productStatus: 5,
        auditRemark: '方案硬件资料缺失，请补充后重新发布',
        companyId: '1002', updatedBy: '王磊', createdAt: daysAgo(22), updatedAt: daysAgo(2),
    }),

    // ---------- V4 整机产品（modelVersion=2） ----------
    seedProduct({
        productId: '300101', productName: 'V4 智能枪机', productModel: 'V4-BULLET-01',
        productDescr: 'V4 物模型整机产品：智能枪机',
        modelVersion: 2, modelCategoryId: 202, productSourceType: 1, productKind: 2, productStatus: 1,
        companyId: '1001', updatedBy: '张明', createdAt: daysAgo(15), updatedAt: daysAgo(1),
    }),
    seedProduct({
        productId: '300102', productName: 'V4 低功耗摄像机', productModel: 'V4-LOWCAM-01',
        productDescr: 'V4 物模型整机产品：低功耗摄像机',
        modelVersion: 2, modelCategoryId: 204, productSourceType: 1, productKind: 2, productStatus: 4,
        licensePrice: 1600, availableLicenseCount: 66,
        companyId: '1001', updatedBy: '张明', createdAt: daysAgo(26), updatedAt: daysAgo(4),
    }),
    seedProduct({
        productId: '300103', productName: 'V4 智能门锁', productModel: 'V4-LOCK-01',
        productDescr: 'V4 物模型整机产品：执手智能锁',
        modelVersion: 2, modelCategoryId: 206, productSourceType: 1, productKind: 2, productStatus: 3,
        companyId: '1001', updatedBy: '李静', createdAt: daysAgo(12), updatedAt: daysAgo(1),
    }),
    seedProduct({
        productId: '300104', productName: 'V4 香薰机', productModel: 'V4-AROMA-01',
        productDescr: 'V4 物模型整机产品：香薰机',
        modelVersion: 2, modelCategoryId: 207, productSourceType: 1, productKind: 2, productStatus: 5,
        auditRemark: '固件未定版，暂不能发布',
        companyId: '1001', updatedBy: '李静', createdAt: daysAgo(10), updatedAt: daysAgo(1),
    }),
    seedProduct({
        productId: '300105', productName: 'V4 烟感探测器', productModel: 'V4-SMOKE-01',
        productDescr: 'V4 物模型整机产品：烟感探测器',
        modelVersion: 2, modelCategoryId: 210, productSourceType: 1, productKind: 2, productStatus: 4,
        licensePrice: 900, availableLicenseCount: 20,
        companyId: '1002', updatedBy: '王磊', createdAt: daysAgo(20), updatedAt: daysAgo(3),
    }),
    seedProduct({
        productId: '300106', productName: 'V4 引用门磁', productModel: 'V4-DOOR-REF',
        productDescr: 'V4 引用产品（只读）',
        modelVersion: 2, modelCategoryId: 209, productSourceType: 3, productKind: 2, productStatus: 4,
        licensePrice: 700, availableLicenseCount: 12,
        sourceProductId: '300105', sourceProductName: 'V4 烟感探测器', sourceCompanyId: '1002', sourceCompanyName: '星河智能硬件有限公司',
        companyId: '1002', updatedBy: '平台管理员', createdAt: daysAgo(8), updatedAt: daysAgo(2),
    }),

    // ---------- V4 方案产品（生态方案库） ----------
    seedProduct({
        productId: '300201', productName: 'V4 枪机公版方案', productModel: 'V4-PCBA-BULLET',
        productDescr: '面向枪机摄像机的公版 PCBA 方案',
        modelVersion: 2, modelCategoryId: 202, productSourceType: 1, productKind: 1, productStatus: 4,
        licensePrice: 2200, machineCount: 2, availableLicenseCount: 35,
        companyId: '1001', updatedBy: '张明', createdAt: daysAgo(38), updatedAt: daysAgo(5),
    }),
    seedProduct({
        productId: '300202', productName: 'V4 低功耗摄像机方案', productModel: 'V4-PCBA-LOWCAM',
        productDescr: '低功耗电池摄像机公版方案',
        modelVersion: 2, modelCategoryId: 204, productSourceType: 1, productKind: 1, productStatus: 4,
        licensePrice: 2600, machineCount: 1, availableLicenseCount: 18,
        companyId: '1002', updatedBy: '王磊', createdAt: daysAgo(33), updatedAt: daysAgo(6),
    }),
    seedProduct({
        productId: '300203', productName: 'V4 门锁方案', productModel: 'V4-PCBA-LOCK',
        productDescr: '执手智能门锁公版方案',
        modelVersion: 2, modelCategoryId: 206, productSourceType: 1, productKind: 1, productStatus: 1,
        companyId: '1001', updatedBy: '李静', createdAt: daysAgo(16), updatedAt: daysAgo(2),
    }),
]

const findProduct = (productId) => products.find(p => String(p.productId) === String(productId))

function refreshCategoryName(product) {
    if (!product) return
    const isV4 = Number(product.modelVersion) === 2
    const category = isV4 ? findV4Category(product.modelCategoryId) : findV1Category(product.categoryId)
    product.categoryName = category?.name || product.categoryName || ''
}

function copyProductFields(source, overrides) {
    return {
        ...source,
        ...overrides,
        productSourceType: overrides?.productSourceType ?? 1,
        parentsPcbaId: '',
        parentsPcbaName: '',
        parentsPcbaCompanyId: '',
        parentsPcbaCompanyName: '',
        sourceProductId: '',
        sourceProductName: '',
        sourceCompanyId: '',
        sourceCompanyName: '',
    }
}

// ======================= 赠送授权 / 自动赠送 =======================

const autoGrantConfig = { isPresent: 1, testCount: 10, produceCount: 0 }
let grantSeed = 1
const licenseGrants = [
    { id: grantSeed++, productId: '100101', grantTime: daysAgo(30), grantLicenseType: 1, grantType: 1, grantQuantity: 10, grantAccount: '系统', grantReason: '产品创建自动赠送测试授权' },
    { id: grantSeed++, productId: '100101', grantTime: daysAgo(20), grantLicenseType: 2, grantType: 2, grantQuantity: 5, grantAccount: '平台管理员', grantReason: '新品推广支持' },
    { id: grantSeed++, productId: '100103', grantTime: daysAgo(12), grantLicenseType: 1, grantType: 1, grantQuantity: 10, grantAccount: '系统', grantReason: '产品创建自动赠送测试授权' },
    { id: grantSeed++, productId: '300102', grantTime: daysAgo(10), grantLicenseType: 1, grantType: 1, grantQuantity: 10, grantAccount: '系统', grantReason: '产品创建自动赠送测试授权' },
]

// ======================= 产品开发配置（/product/capabilities & /product/dev） =======================

// key: productId → { [configType]: { configJson, capabilitySelectedList } }
const developConfigStore = new Map()

// key: productId → { productId, config }
const appConfigStore = new Map()

// key: productId → region config
const deviceUseRegionStore = new Map()

// ======================= V4 产品配置存储 =======================

const v4Store = new Map() // productId → { capabilityList, appConfig, productConfig, services, appConfigOwn, productConfigOwn }

function getV4Store(productId) {
    if (!v4Store.has(productId)) {
        v4Store.set(productId, {
            capabilityList: [],
            capabilityInitialized: false,
            appConfig: {},
            appConfigOwn: false,
            productConfig: {},
            productConfigOwn: false,
            services: null,
        })
    }
    return v4Store.get(productId)
}

const v4ServiceCatalog = [
    { serviceId: '1001', serviceName: '云存储', description: '支持录像云端存储回放' },
    { serviceId: '1002', serviceName: 'AI 事件识别', description: '人形/车形/宠物等智能识别' },
    { serviceId: '1003', serviceName: '消息推送', description: '告警消息推送到 APP' },
    { serviceId: '1004', serviceName: 'OTA 升级', description: '支持远程固件升级' },
]

function defaultV4Services() {
    return v4ServiceCatalog.map(item => ({ ...item, enabled: true }))
}

// ======================= 算法 / 能力基础数据 =======================

// 算法列表（algorithmType：1=设备端算法，2=平台算法）
const algorithmList = [
    {
        id: 1000, AIIoTType: 1000, AIIoTName: '人形侦测', algorithmType: 1, descr: '端侧人形侦测算法',
        serviceList: [{ serviceId: 10001, serviceName: '人形侦测', descr: '检测画面中的人形目标' }],
    },
    {
        id: 1063, AIIoTType: 1063, AIIoTName: '语音控制', algorithmType: 1, descr: '端侧语音识别与控制',
        serviceList: [{ serviceId: 10631, serviceName: '语音识别', descr: '识别语音指令并执行对应控制' }],
    },
    {
        id: 1010, AIIoTType: 1010, AIIoTName: '越界侦测', algorithmType: 2, descr: '平台越界侦测算力服务',
        serviceList: [{ serviceId: 10101, serviceName: '越界侦测', descr: '检测目标越过警戒线' }],
    },
    {
        id: 1013, AIIoTType: 1013, AIIoTName: '区域入侵', algorithmType: 2, descr: '平台区域入侵检测服务',
        serviceList: [{ serviceId: 10131, serviceName: '区域入侵', descr: '检测目标进入警戒区域' }],
    },
    {
        id: 1090, AIIoTType: 1090, AIIoTName: '宠物识别', algorithmType: 2, descr: '平台宠物识别服务',
        serviceList: [{ serviceId: 10901, serviceName: '宠物识别', descr: '识别画面中的宠物目标' }],
    },
]

const algorithmEventsMap = {
    1000: [
        { eventId: 10001, eventName: '人形出现', descr: '检测到人形目标' },
        { eventId: 10002, eventName: '人形离开', descr: '人形目标离开画面' },
    ],
    1063: [
        { eventId: 10631, eventName: '语音唤醒', descr: '识别到唤醒词' },
    ],
    1010: [
        { eventId: 10101, eventName: '越界告警', descr: '目标越过警戒线' },
    ],
    1013: [
        { eventId: 10131, eventName: '区域入侵告警', descr: '目标进入警戒区域' },
    ],
    1090: [
        { eventId: 10901, eventName: '宠物出现', descr: '检测到宠物目标' },
    ],
}

let customEventSeed = 200
const customEvents = [
    { eventId: 200, companyId: '1001', algorithmId: 1000, name: '自定义人形告警', description: '自定义事件示例' },
]

// ---------- 旧版能力项（PCBA / 产品开发配置） ----------

const mkOldCapability = (capabilityId, capabilityName, identifier, capabilityType, capabilityJson, descr = '', moduleId = 1) => ({
    capabilityId,
    capabilityName,
    identifier,
    capabilityType,
    capabilityJson: JSON.stringify(capabilityJson),
    descr,
    moduleId,
})

function standardCapabilityOptions() {
    return [
        mkOldCapability(11, '报警开关', 'alarm_switch', 1, { DataType: 'boolean', Name: '报警开关', Identifier: 'alarm_switch', Enum: [{ Name: '关闭', Value: 0 }, { Name: '开启', Value: 1 }] }, '报警功能总开关'),
        mkOldCapability(12, '移动侦测灵敏度', 'motion_sensitivity', 1, { DataType: 'int', Name: '移动侦测灵敏度', Identifier: 'motion_sensitivity', Min: 1, Max: 100 }, '移动侦测灵敏度'),
        mkOldCapability(13, '设备名称', 'device_name', 1, { DataType: 'string', Name: '设备名称', Identifier: 'device_name', Limit: 64 }, '设备显示名称'),
        mkOldCapability(14, '手动抓图', 'manual_snapshot', 2, { DataType: 'int', Name: '手动抓图', Identifier: 'manual_snapshot', Min: 0, Max: 1 }, '触发设备抓图'),
    ]
}

function customCapabilityOptions() {
    return [
        mkOldCapability(21, '自定义音量', 'custom_volume', 1, { DataType: 'int', Name: '自定义音量', Identifier: 'custom_volume', Min: 0, Max: 100 }, '自定义音量'),
    ]
}

function defaultCameraUnit() {
    return {
        CamID: 0,
        Lens: [{ LenID: 0, LensType: 0, MaxFocalLenth: 0, MinFocalLenth: 0 }],
        SnapPicAbility: 1,
        HumanRgnAbility: 0,
        CombineFlag: 1,
        RectifyAbility: 0,
        PTZAbility: 0,
        SupportPTZMode: [],
        PositionAbility: 0,
        SetPresetAbility: 0,
        CruiseAbility: 0,
        PTZSpeedAbility: 0,
        MirrorAbility: 0,
        MaxZoomValue: 1,
        MinZoomValue: 1,
        ZoomValue: 1,
        InversionAbility: 0,
        InversionType: 1,
        MirrorType: 4,
        NightVisionAbility: 1,
        NightVisionSupportMode: [0, 1, 2],
        NightVisionMode: 0,
        WDRAbility: 0,
        WDRMode: 0,
        HDRAbility: 0,
        HDRMode: 0,
        AntiFlickerAbility: 1,
        ScanFrequery: 50,
        PrivacyMaskAbility: 0,
        ShowOSDAbility: 1,
        CustomOSDAbility: 0,
        CustomOSDName: '',
        CustomOSDPosition: 0,
        CustomOSDSwitch: 0,
        OSDLogoSwitchAbility: 0,
        Circle: { Radius: 0, Angle: 0, C1X: 0, C1Y: 0, C2X: 0, C2Y: 0 },
        WatchPoint: { PresetID: 0, WatchTime: 0 },
        Cruises: [],
        Presets: [],
        RecordStreamID: 0,
        StreamList: [{
            StreamID: 0,
            SupportResolutionType: [
                { ResolutionType: 6, ResolutionName: '1920*1080' },
                { ResolutionType: 4, ResolutionName: '1280*720' },
            ],
            CurrentResolutionType: 6,
            SupportEncType: [2, 4],
            EncType: 4,
            SmartEncFlag: 0,
            FrameRate: 25,
            KeyFrameInterval: 50,
            RateType: 0,
            BiteRate: 2048,
        }],
    }
}

function defaultMicUnit() {
    return {
        MicID: 0,
        SetVolumeAbility: 1,
        MicStatus: 1,
        Volume: 80,
        SampleRate: 8000,
        Channel: 1,
        Depth: 16,
        StreamList: [{ StreamID: 0, SupportEncType: [1, 2, 4, 8], EncType: 8 }],
    }
}

function defaultConfigJsonFor(configType) {
    switch (Number(configType)) {
        case 1:
            return JSON.stringify({
                DeviceInfo: {
                    SupportNetAccessMode: [2],
                    SupportConfigNetMode: [1, 2, 4, 32],
                    PriorConfigNetMode: 4,
                    DualFrequencyAbility: 0,
                    VoicePlayAbility: 1,
                    StreamID: 0,
                    RecordFullAbility: 1,
                    RecordFull: 1,
                    TimerRecordSchedule: [{ Enable: 1, StartTime: 1, EndTime: 86400, Week: 127 }],
                    BatteryAbility: 0,
                    SwitchWorkModeAbility: 0,
                    SupportWorkMode: [],
                    WorkMode: 1,
                    WorkModeSwitchType: 1,
                    AwakeAbility: 0,
                    OtaAbility: 1,
                    IndicatorLightAbility: 1,
                    IndicatorLightSwitch: 1,
                    AlarmRecordSwitch: 0,
                    AlarmRecordDuration: 10,
                    IrcutOpenFlag: 0,
                    IrcutType: 1,
                    DeviceSwitch: 1,
                },
            })
        case 2:
            return JSON.stringify({ CameraInfo: { CamWorkType: 0, CamList: [defaultCameraUnit()] } })
        case 3:
            return JSON.stringify({
                MicphoneInfo: { MicList: [defaultMicUnit()] },
                standardAbilities: [],
                customAbilities: [],
            })
        case 6:
            return JSON.stringify({ AlgorithmInfo: { AlgorithmList: [] } })
        case 7:
            return JSON.stringify({
                SnapshotInfo: {
                    GifFlag: '1', PicType: '2', Interval: '30', LoopDays: '1', OpenFlag: '1',
                    RecordType: '1', SnapJpgCnt: '1', GifOpenFlag: '0', StorageType: '0',
                },
            })
        default:
            return ''
    }
}

// 演示用多目产品：默认返回多镜头配置，便于验证镜头配置与画面名称配置
const MULTI_LENS_PRODUCT_MAP = { '100102': 4 }

function buildMultiLensConfigJson(count) {
    const camList = Array.from({ length: count }, (_, i) => {
        const cam = defaultCameraUnit()
        cam.CamID = i
        // 0/2 号支持云台，1/3 号为固定镜头，便于演示「追踪球机/枪机/固定球机/长焦」等名称
        cam.PTZAbility = i % 2 === 0 ? 1 : 0
        return cam
    })
    return JSON.stringify({ CameraInfo: { CamWorkType: 0, CamList: camList } })
}

function defaultDevelopConfig(configType) {
    return {
        configJson: defaultConfigJsonFor(configType),
        capabilitySelectedList: [],
        capabilityConfigs: [
            {
                subId: 0,
                standard: { optional: standardCapabilityOptions(), selected: [] },
                custom: { optional: customCapabilityOptions(), selected: [] },
            }
        ],
    }
}

function buildCapabilityConfigsFromSelected(selected = []) {
    const groups = new Map()
    for (const item of selected) {
        if (!item || typeof item !== 'object') continue
        const subId = item.subId ?? 0
        if (!groups.has(subId)) {
            groups.set(subId, {
                subId,
                standard: { optional: standardCapabilityOptions(), selected: [] },
                custom: { optional: customCapabilityOptions(), selected: [] },
            })
        }
        groups.get(subId).standard.selected.push({ ...item })
    }
    return [...groups.values()].sort((a, b) => Number(a.subId) - Number(b.subId))
}

// ======================= 过滤器 =======================

function filterProducts(params = {}, { auditMode = false } = {}) {
    const platform = isPlatformUser()
    const scopedCompany = params.companyId !== undefined && params.companyId !== '' && params.companyId !== null
        ? String(params.companyId)
        : (platform ? '0' : currentCompanyId())

    return products
        .filter(p => {
            if (params.modelVersion !== undefined && params.modelVersion !== '' && params.modelVersion !== null) {
                if (Number(p.modelVersion) !== Number(params.modelVersion)) return false
            }
            if (params.productKind !== undefined && params.productKind !== '' && params.productKind !== null) {
                if (Number(p.productKind) !== Number(params.productKind)) return false
            }
            // 平台账号 companyId=0 视为全部企业；企业账号只能看自己企业
            if (scopedCompany && scopedCompany !== '0' && String(p.companyId) !== scopedCompany) return false
            if (params.productName && !includesText(p.productName, params.productName)) return false
            if (params.productId && !includesText(p.productId, params.productId)) return false
            if (params.productStatus !== undefined && params.productStatus !== '' && params.productStatus !== null) {
                if (Number(p.productStatus) !== Number(params.productStatus)) return false
            }
            if (params.categoryId !== undefined && params.categoryId !== '' && params.categoryId !== null) {
                if (Number(p.categoryId) !== Number(params.categoryId) && Number(p.modelCategoryId) !== Number(params.categoryId)) return false
            }
            if (Array.isArray(params.productSourceType) && params.productSourceType.length) {
                const sourceType = Number(params.productSourceType[0])
                if (Number(p.productSourceType) !== sourceType) return false
                if (sourceType === 3 && params.refCompanyId && String(p.sourceCompanyId) !== String(params.refCompanyId)) return false
            }
            if (params.refCompanyId && !(Array.isArray(params.productSourceType) && Number(params.productSourceType[0]) === 3)) {
                if (String(p.sourceCompanyId || p.companyId) !== String(params.refCompanyId)) return false
            }
            if (!inTimeRange(p.createdAt, params.startTime, params.endTime)) return false
            return true
        })
        .sort((a, b) => Number(b.createdAt) - Number(a.createdAt))
}

// ======================= 生态方案（生态方案库 / 我的方案 / 生态方案审核） =======================

const fmtDateTime = (ts) => {
    if (!ts) return ''
    const d = new Date(ts * 1000)
    const pad = (n) => String(n).padStart(2, '0')
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`
}

let solutionSeed = 9000
let auditSeed = 5000

function mkV4CapabilityItem(id, name, identifier, capabilityType, capabilityJson) {
    return {
        capabilityId: id,
        capabilityName: name,
        identifier,
        capabilityType,
        capabilityJson: JSON.stringify(capabilityJson),
        descr: '',
    }
}

const V4_DETAIL_CAPABILITIES = [
    mkV4CapabilityItem(11, '设备名称', 'device_name', 1, { DataType: 'string', Name: '设备名称', Identifier: 'device_name', Limit: 64 }),
    mkV4CapabilityItem(12, '移动侦测', 'motion_switch', 1, { DataType: 'boolean', Name: '移动侦测', Identifier: 'motion_switch', Enum: [{ Name: '关闭', Value: 0 }, { Name: '开启', Value: 1 }] }),
    mkV4CapabilityItem(13, '录像回放', 'record_playback', 2, { DataType: 'int', Name: '录像回放', Identifier: 'record_playback', Min: 0, Max: 1 }),
]

const solutionFirmware = [
    { firmwareId: 301, firmwareName: '主控固件', firmwareVersion: 'V1.0.0', firmwareType: 1, sdkVersion: 'SDK2.3.1' },
    { firmwareId: 302, firmwareName: '升级固件', firmwareVersion: 'V1.0.1', firmwareType: 2, sdkVersion: 'SDK2.3.1' },
]

function seedSolution(input) {
    const product = findProduct(input.productId)
    const company = findCompany(input.companyId || product?.companyId || '1001')
    return {
        solutionId: ++solutionSeed,
        auditId: ++auditSeed,
        productId: input.productId,
        productName: product?.productName || input.productName || '',
        productModel: product?.productModel || '',
        modelVersion: Number(product?.modelVersion || input.modelVersion || 1),
        categoryId: product?.modelVersion === 2 ? product.modelCategoryId : product?.categoryId || 0,
        categoryPath: input.categoryPath || (product?.modelVersion === 2
            ? v4CategoryPath(product.modelCategoryId).map(c => c.name).join(' / ')
            : input.categoryPath || product?.categoryName || ''),
        companyId: String(company.companyId),
        companyName: company.companyName,
        description: '',
        techParams: '',
        contactInfo: '',
        hardwarePrice: 0,
        openScope: 1,
        targetMode: 1,
        enterpriseIds: [],
        images: [],
        documents: [],
        firmwareCount: 2,
        firmwareList: solutionFirmware,
        status: 1, // 0待审核 1已上架 2已下架 3已驳回
        auditStatus: 2, // 1待审核 2已通过 3已驳回
        auditRemark: '',
        rejectReason: '',
        listedAt: fmtDateTime(daysAgo(10)),
        submittedAt: fmtDateTime(daysAgo(11)),
        auditedAt: fmtDateTime(daysAgo(10)),
        adoptCount: 0,
        totalAuthCount: 0,
        totalDeviceCount: 0,
        createdAt: daysAgo(12),
        updatedAt: daysAgo(2),
        ...input,
    }
}

const ecosystemSolutions = [
    seedSolution({
        productId: '300201', companyId: '1001',
        description: '面向园区与商铺场景的高清枪机方案，支持人形侦测与低照度全彩画面',
        techParams: '主控：双核 1.2GHz / 传感器：IMX335 / 分辨率：4MP',
        contactInfo: 'sales@shili-mock.com', hardwarePrice: 199.0,
        openScope: 1, targetMode: 1, adoptCount: 2, totalAuthCount: 12, totalDeviceCount: 8,
        listedAt: fmtDateTime(daysAgo(18)), submittedAt: fmtDateTime(daysAgo(20)), auditedAt: fmtDateTime(daysAgo(18)),
        createdAt: daysAgo(21),
    }),
    seedSolution({
        productId: '300202', companyId: '1002',
        description: '低功耗电池摄像机方案，支持 PIR 唤醒与超长续航',
        techParams: '主控：低功耗 SoC / 传感器：SC2336 / 分辨率：3MP / 电池：5200mAh',
        contactInfo: 'bd@xinghe-mock.com', hardwarePrice: 259.0,
        openScope: 2, targetMode: 2, enterpriseIds: ['1001', '1003'],
        adoptCount: 1, totalAuthCount: 6, totalDeviceCount: 4,
        listedAt: fmtDateTime(daysAgo(15)), submittedAt: fmtDateTime(daysAgo(17)), auditedAt: fmtDateTime(daysAgo(15)),
        createdAt: daysAgo(18),
    }),
    seedSolution({
        productId: '200101', companyId: '1001',
        description: '平台公版云台摄像机方案，支持 360° 旋转与双向语音',
        techParams: '主控：GK7205 / 传感器：GC2053 / 分辨率：2MP',
        contactInfo: 'sales@shili-mock.com', hardwarePrice: 159.0,
        openScope: 1, targetMode: 1,
        adoptCount: 3, totalAuthCount: 20, totalDeviceCount: 14,
        listedAt: fmtDateTime(daysAgo(40)), submittedAt: fmtDateTime(daysAgo(42)), auditedAt: fmtDateTime(daysAgo(40)),
        createdAt: daysAgo(45),
    }),
    seedSolution({
        productId: '200102', companyId: '1002',
        description: '香薰机通用 PCBA 方案，支持雾化档位与定时功能',
        techParams: '主控：BK7252 / 雾化片：108kHz',
        contactInfo: 'bd@xinghe-mock.com', hardwarePrice: 99.0,
        openScope: 1, targetMode: 1,
        status: 0, auditStatus: 1, listedAt: '', auditedAt: '',
        submittedAt: fmtDateTime(daysAgo(2)), createdAt: daysAgo(3),
    }),
    seedSolution({
        productId: '200104', companyId: '1001',
        description: '智能门锁公版方案，支持指纹、密码与 IC 卡开锁',
        techParams: '主控：ESP32-S3 / 指纹模块：FPC1020',
        contactInfo: 'sales@shili-mock.com', hardwarePrice: 188.0,
        openScope: 1, targetMode: 1,
        status: 2, auditStatus: 2,
        adoptCount: 1, totalAuthCount: 5, totalDeviceCount: 3,
        listedAt: fmtDateTime(daysAgo(55)), submittedAt: fmtDateTime(daysAgo(58)), auditedAt: fmtDateTime(daysAgo(55)),
        createdAt: daysAgo(60),
    }),
    seedSolution({
        productId: '300203', companyId: '1001',
        description: 'V4 执手智能门锁公版方案，支持多种开锁方式',
        techParams: '主控：ESP32-S3 / 指纹模块：FPC1020',
        contactInfo: 'sales@shili-mock.com', hardwarePrice: 209.0,
        openScope: 1, targetMode: 1,
        status: 0, auditStatus: 1, listedAt: '', auditedAt: '',
        submittedAt: fmtDateTime(daysAgo(1)), createdAt: daysAgo(2),
    }),
    seedSolution({
        productId: '200105', companyId: '1002',
        description: '传感器通用方案，支持门磁与烟感报警',
        techParams: '主控：PHY6222 / 协议：BLE',
        contactInfo: 'bd@xinghe-mock.com', hardwarePrice: 39.0,
        openScope: 1, targetMode: 1,
        status: 0, auditStatus: 3, rejectReason: '方案资料不完整，请补充技术参数与产品文档',
        auditRemark: '方案资料不完整，请补充技术参数与产品文档',
        listedAt: '', auditedAt: fmtDateTime(daysAgo(4)), submittedAt: fmtDateTime(daysAgo(6)),
        createdAt: daysAgo(7),
    }),
]

// 方案选用统计（我的方案 → 统计抽屉）
const solutionUsageMap = new Map()
function seedUsage(solutionId, list) {
    solutionUsageMap.set(Number(solutionId), list)
}
seedUsage(9001, [
    { companyName: '云帆物联科技有限公司', companyId: '1003', derivedProductName: '云帆枪机 T2', derivedProductId: '400901', adoptedAt: daysAgo(8), authCount: 5, deviceCount: 3 },
    { companyName: '星河智能硬件有限公司', companyId: '1002', derivedProductName: '星河枪机 S3', derivedProductId: '400902', adoptedAt: daysAgo(5), authCount: 7, deviceCount: 5 },
])
seedUsage(9003, [
    { companyName: '示例智能科技有限公司', companyId: '1001', derivedProductName: '示例云台方案机', derivedProductId: '400903', adoptedAt: daysAgo(12), authCount: 12, deviceCount: 8 },
])
seedUsage(9002, [
    { companyName: '示例智能科技有限公司', companyId: '1001', derivedProductName: '低功耗摄像机 A2', derivedProductId: '400904', adoptedAt: daysAgo(6), authCount: 6, deviceCount: 4 },
])
seedUsage(9005, [
    { companyName: '云帆物联科技有限公司', companyId: '1003', derivedProductName: '云帆门锁 L3', derivedProductId: '400905', adoptedAt: daysAgo(3), authCount: 5, deviceCount: 3 },
])

const findSolution = (solutionId) => ecosystemSolutions.find(s => Number(s.solutionId) === Number(solutionId))

function solutionCanAdopt(solution) {
    const current = currentCompanyId()
    if (current === '0') return { canAdopt: true, adoptDisabledReason: '' }
    if (String(solution.companyId) === current) {
        return { canAdopt: false, adoptDisabledReason: '不能选用本企业发布的方案' }
    }
    if (Number(solution.openScope) === 2 && Number(solution.targetMode) === 2) {
        const allowed = Array.isArray(solution.enterpriseIds) ? solution.enterpriseIds.map(String) : []
        if (!allowed.includes(current)) return { canAdopt: false, adoptDisabledReason: '该方案仅对指定合作企业开放' }
    }
    return { canAdopt: true, adoptDisabledReason: '' }
}

function solutionListItem(solution) {
    const { canAdopt, adoptDisabledReason } = solutionCanAdopt(solution)
    return {
        solutionId: solution.solutionId,
        productId: solution.productId,
        productName: solution.productName,
        modelVersion: solution.modelVersion,
        categoryPath: solution.categoryPath,
        companyName: solution.companyName,
        description: solution.description,
        firmwareCount: solution.firmwareCount,
        hardwarePrice: Number(solution.hardwarePrice) || 0,
        openScope: solution.openScope,
        targetMode: solution.targetMode,
        listedAt: solution.listedAt,
        canAdopt,
        adoptDisabledReason,
    }
}

// ======================= 配网单元数据 =======================

let networkUnitSeed = 100
let networkAssocSeed = 1
const networkUnits = []
const networkUnitProducts = new Map()

function mkNetworkStep(step, title, desc = '', mediaUrl = '', help = false) {
    return {
        ConfirmButtonSwitch: 0,
        HelpSwitch: help ? 1 : 0,
        Media: { Type: '1', Url: mediaUrl },
        Step: step,
        Title: title,
        ...(desc ? { desc } : {}),
        ...(help ? {
            Help: {
                Type: '1',
                Url: '',
                title: `${title}帮助`,
                StepList: [{ Media: { Type: '1', Url: '' }, Step: 1, desc: '演示帮助步骤' }],
            }
        } : {}),
    }
}

function seedNetworkUnit(input) {
    const record = {
        id: ++networkUnitSeed,
        title: input.title,
        remark: input.remark || '',
        icon: input.icon || '',
        language: Number(input.language) || 1,
        setModes: input.setModes || [1, 2, 4],
        priorMode: input.priorMode ?? 1,
        guideIcon: '',
        guideInstallUrl: '',
        stepList: JSON.stringify(input.steps || []),
        updatedAt: daysAgo(input.daysAgo || 3),
    }
    networkUnits.push(record)
    networkUnitProducts.set(Number(record.id), (input.productIds || []).map(pid => {
        const p = findProduct(pid)
        return {
            id: ++networkAssocSeed,
            productId: String(pid),
            productName: p?.productName || String(pid),
            createdAt: daysAgo(input.daysAgo || 3),
        }
    }))
    return record
}

seedNetworkUnit({
    title: 'IPC 摄像机 Wi-Fi 配网', remark: '适用于枪机 / 球机标准配网流程', language: 1,
    setModes: [1, 2, 4, 32], priorMode: 4, productIds: ['100101', '100102', '300101'], daysAgo: 2,
    steps: [
        mkNetworkStep(1, '设备通电', '长按设备电源键开机，等待设备启动完成'),
        mkNetworkStep(2, '进入配网模式', '指示灯快闪表示设备已进入配网模式', '', true),
        mkNetworkStep(3, '连接设备热点', '在手机 Wi-Fi 列表中连接设备热点'),
    ],
})
seedNetworkUnit({
    title: '智能门锁蓝牙配网', remark: '蓝牙 + Wi-Fi 辅助配网', language: 1,
    setModes: [256, 32], priorMode: 256, productIds: ['100103', '300103'], daysAgo: 5,
    steps: [
        mkNetworkStep(1, '打开门锁电池盖', '取下电池盖后，长按设置键 3 秒'),
        mkNetworkStep(2, 'APP 靠近设备自动发现', '打开 APP 蓝牙权限，靠近门锁自动发现设备'),
    ],
})
seedNetworkUnit({
    title: 'Low-power Camera QR Pairing', remark: 'QR code pairing flow', language: 2,
    setModes: [8, 32], priorMode: 8, productIds: ['100108', '300102'], daysAgo: 8,
    steps: [
        mkNetworkStep(1, 'Scan the QR code on the device', 'Open the app and scan the device QR code'),
        mkNetworkStep(2, 'Confirm the device hotspot', 'Connect to the device hotspot to finish pairing'),
    ],
})
seedNetworkUnit({
    title: '香薰机 AP 配网', remark: '', language: 1,
    setModes: [1], priorMode: 1, productIds: [], daysAgo: 12,
    steps: [
        mkNetworkStep(1, '长按配网键 5 秒进入 AP 模式', '指示灯慢闪表示已进入 AP 配网模式'),
    ],
})

function parseStepCount(stepList) {
    try {
        const arr = typeof stepList === 'string' ? JSON.parse(stepList) : stepList
        return Array.isArray(arr) ? arr.length : 0
    } catch { return 0 }
}

function networkUnitView(unit) {
    const assoc = networkUnitProducts.get(Number(unit.id)) || []
    return {
        ...unit,
        stepCount: parseStepCount(unit.stepList),
        productCount: assoc.length,
    }
}

function updateNetworkUnitSteps(configId, stepList) {
    const unit = networkUnits.find(u => String(u.id) === String(configId))
    if (!unit) return fail('配网单元不存在')
    unit.stepList = typeof stepList === 'string' ? stepList : JSON.stringify(stepList || [])
    unit.updatedAt = nowSec()
    return ok(null)
}

// ======================= V4 能力库（产品能力配置） =======================

const mkParamUnit = (key, name, dataType, extra = {}) => ({
    key,
    name,
    dataType,
    accessMode: dataType === 'string' || dataType === 'boolean' || dataType === 'int' || dataType === 'enum' ? 'rw' : 'r',
    unit: '',
    defaultValue: '',
    min: null,
    max: null,
    step: null,
    limit: null,
    enum: [],
    elementType: '',
    elementCount: null,
    fields: [],
    description: '',
    ...extra,
})

function mkCapabilityUnit(id, moduleIdentifier, moduleName, capabilityType, capabilityName, identifier, params, descr = '') {
    const capabilityId = Number(id)
    return {
        id: capabilityId,
        capabilitySource: 1,
        capabilityId,
        capabilityName,
        identifier,
        moduleId: 1,
        moduleIdentifier,
        moduleName,
        capabilityType,
        params: JSON.stringify({ params }),
        descr,
        sort: capabilityId,
        updatedAt: daysAgo(8),
    }
}

const v4CapabilityCatalog = [
    mkCapabilityUnit(101, 'DeviceModule', '设备模块', 1, '设备名称', 'device_name', [
        mkParamUnit('device_name', '设备名称', 'string', { limit: 64, description: '设备显示名称' }),
    ], '设备名称'),
    mkCapabilityUnit(102, 'DeviceModule', '设备模块', 1, '设备指示灯', 'indicator_light', [
        mkParamUnit('indicator_light', '指示灯开关', 'boolean', { enum: [{ name: '关闭', value: 0 }, { name: '开启', value: 1 }] }),
    ], '设备指示灯开关'),
    mkCapabilityUnit(103, 'DeviceModule', '设备模块', 1, '移动侦测开关', 'motion_detect', [
        mkParamUnit('motion_detect', '移动侦测开关', 'boolean', { enum: [{ name: '关闭', value: 0 }, { name: '开启', value: 1 }] }),
    ], '移动侦测开关'),
    mkCapabilityUnit(104, 'ImageModule', '图像模块', 1, '视频编码模式', 'video_encode_mode', [
        mkParamUnit('video_encode_mode', '视频编码模式', 'enum', {
            enum: [{ name: 'CBR', value: 0 }, { name: 'VBR', value: 1 }, { name: 'AVBR', value: 2 }],
        }),
    ], '视频编码模式'),
    mkCapabilityUnit(105, 'ImageModule', '图像模块', 1, '镜头数量', 'lens_count', [
        mkParamUnit('lens_count', '镜头数量', 'int', { accessMode: 'r', min: 1, max: 8, step: 1 }),
    ], '设备镜头数量'),
    mkCapabilityUnit(106, 'AudioModule', '声音模块', 1, '对讲方式', 'voice_play_ability', [
        mkParamUnit('voice_play_ability', '对讲方式', 'enum', {
            enum: [{ name: '不支持', value: 0 }, { name: '半双工', value: 1 }, { name: '全双工', value: 2 }],
        }),
    ], '设备对讲方式'),
    mkCapabilityUnit(107, 'RecordModule', '录像模块', 2, '开始录像', 'start_record', [
        mkParamUnit('duration', '录像时长（秒）', 'int', { min: 1, max: 3600, step: 1 }),
    ], '开始录像服务'),
    mkCapabilityUnit(108, 'AlarmModule', '告警模块', 3, '移动侦测事件', 'motion_detect_event', [
        mkParamUnit('motion_detect_event', '移动侦测事件', 'boolean', { enum: [{ name: '触发', value: 1 }, { name: '未触发', value: 0 }] }),
    ], '移动侦测告警事件'),
]

function countCapabilityParams(cap) {
    try {
        const parsed = JSON.parse(cap?.params || '{}')
        const list = Array.isArray(parsed) ? parsed : (parsed.params || [])
        return Array.isArray(list) ? list.length : 0
    } catch {
        return 0
    }
}

function v4CapabilityStats(list = []) {
    return {
        standardCount: list.filter(c => Number(c.capabilitySource) === 1).length,
        customCount: list.filter(c => Number(c.capabilitySource) === 2).length,
        paramCount: list.reduce((sum, c) => sum + countCapabilityParams(c), 0),
    }
}

function defaultV4CapabilitiesFor() {
    return [
        { ...JSON.parse(JSON.stringify(v4CapabilityCatalog[0])), id: 1, sort: 1, updatedAt: daysAgo(6) },
        { ...JSON.parse(JSON.stringify(v4CapabilityCatalog[1])), id: 2, sort: 2, updatedAt: daysAgo(6) },
        { ...JSON.parse(JSON.stringify(v4CapabilityCatalog[2])), id: 3, sort: 3, updatedAt: daysAgo(6) },
        {
            id: 4,
            capabilitySource: 2,
            capabilityId: 0,
            capabilityName: '自定义指示灯',
            identifier: 'custom_indicator_light',
            moduleId: 0,
            moduleIdentifier: '',
            moduleName: '',
            capabilityType: 1,
            params: JSON.stringify({
                params: [mkParamUnit('custom_indicator_light', '自定义指示灯开关', 'boolean', {
                    enum: [{ name: '关闭', value: 0 }, { name: '开启', value: 1 }],
                })],
            }),
            descr: '自定义能力项',
            sort: 4,
            updatedAt: daysAgo(4),
        },
    ]
}

function getV4CapabilityList(product) {
    const store = getV4Store(String(product.productId))
    if (!store.capabilityInitialized) {
        store.capabilityList = defaultV4CapabilitiesFor()
        store.capabilityInitialized = true
    }
    return store.capabilityList
}

function defaultV4ProductConfig() {
    return {
        commModes: [2],
        pairing: {
            2: { configModes: [1, 2, 4, 8, 16, 32, 256], priorMode: 1, dualBand: 1 },
        },
        networkSteps: [
            {
                title: '设备通电', mediaType: 'image', mediaUrl: '',
                textZh: '请长按设备电源键 3 秒开机，等待指示灯闪烁',
                textEn: 'Press and hold the power button for 3 seconds to turn on the device',
                textI18n: {},
            },
            {
                title: '进入配网模式', mediaType: 'image', mediaUrl: '',
                textZh: '指示灯快闪后，打开 App 扫描附近设备并连接',
                textEn: 'When the indicator flashes quickly, open the App to scan and connect the device',
                textI18n: {},
            },
        ],
        installGuideSteps: [
            {
                title: '安装设备', mediaType: 'image', mediaUrl: '',
                textZh: '请将设备固定在平整墙面上，确保电源与网络通畅',
                textEn: 'Mount the device on a flat wall and make sure power and network are available',
                textI18n: {},
            },
        ],
    }
}

function defaultV4AppConfig() {
    return {
        resolutionMode: { mode: 'label' },
        interpolation: { imageInterpolation: false, imageWidth: 1080, imageHeight: 1920, videoInterpolation: false },
        securityPolicy: { videoLimitEnabled: true, videoLimitSeconds: 0, prewarningEnabled: true, prewarningSeconds: 1 },
        fakeTri: { fakeTriEnabled: true, streamId: 3, cropPercent: 100 },
        lightControl: { lightVisible: true, lightDurationSeconds: 43200 },
        lowBattery: { lowBatteryEnabled: false, lowBatteryThreshold: 22, lowBatteryDisabled: ['ptz', 'talk', 'call'] },
    }
}

// ---------- V4 物模型管理（能力库 / 物模型类目配置） ----------

let v4ModuleSeed = 200
let v4CapabilitySeed = 2000
let v4CategoryIdSeed = 300

const v4ModuleIdByIdentifier = {
    DeviceModule: 1,
    ImageModule: 2,
    AudioModule: 3,
    RecordModule: 4,
    AlarmModule: 5,
}

const v4Modules = [
    { id: 1, companyId: '0', sourceType: 1, name: '设备模块', identifier: 'DeviceModule', descr: '设备基础信息与通用属性' },
    { id: 2, companyId: '0', sourceType: 1, name: '图像模块', identifier: 'ImageModule', descr: '视频编码与镜头相关能力' },
    { id: 3, companyId: '0', sourceType: 1, name: '声音模块', identifier: 'AudioModule', descr: '对讲与音频相关能力' },
    { id: 4, companyId: '0', sourceType: 1, name: '录像模块', identifier: 'RecordModule', descr: '录像与回放相关服务' },
    { id: 5, companyId: '0', sourceType: 1, name: '告警模块', identifier: 'AlarmModule', descr: '告警事件相关能力' },
]

// 标准能力库（沿用 v4CapabilityCatalog，补充模块/来源/参数数量等字段）
v4CapabilityCatalog.forEach(cap => {
    cap.moduleId = v4ModuleIdByIdentifier[cap.moduleIdentifier] || 1
    cap.companyId = '0'
    cap.sourceType = 1
    cap.paramCount = countCapabilityParams(cap)
})

// 自定义能力（企业 1001 预置 1 个）
const v4CustomCapabilities = [
    {
        id: 2001,
        companyId: '1001',
        sourceType: 2,
        moduleId: 1,
        moduleName: '设备模块',
        moduleIdentifier: 'DeviceModule',
        capabilitySource: 2,
        capabilityId: 0,
        capabilityName: '自定义抓图间隔',
        identifier: 'custom_snap_interval',
        capabilityType: 1,
        params: JSON.stringify({
            params: [mkParamUnit('custom_snap_interval', '抓图间隔（秒）', 'int', { min: 5, max: 3600, step: 5 })],
        }),
        descr: '自定义抓图间隔',
        sort: 1,
        updatedAt: daysAgo(3),
    },
]

const v4AllCapabilities = () => [...v4CapabilityCatalog, ...v4CustomCapabilities]

// 类目 ↔ 能力关联（categoryId → capabilityId[]）
const v4CategoryCapabilityMap = new Map([
    [201, [101, 102, 103, 104, 105, 106, 107, 108]],
    [202, [101, 102, 104, 107, 108]],
    [203, [101, 103, 104, 107, 108]],
    [204, [101, 102, 103, 104]],
    [205, [101, 102, 103]],
    [206, [101, 102, 103]],
    [207, [101, 102]],
    [208, [101, 102, 103, 108]],
    [209, [101, 102, 103, 108]],
    [210, [101, 102, 103, 108]],
    [211, [101, 102]],
])

const v4CategoryAppConfigStore = new Map()
const v4CategoryProductConfigStore = new Map()

const v4CategoryServicePool = [
    { serviceId: 3001, serviceName: '人形侦测服务', algorithmCount: 1, eventCount: 2 },
    { serviceId: 3002, serviceName: '区域入侵服务', algorithmCount: 1, eventCount: 1 },
    { serviceId: 3003, serviceName: '云存储服务', algorithmCount: 0, eventCount: 0 },
    { serviceId: 3004, serviceName: '消息推送服务', algorithmCount: 0, eventCount: 0 },
]

const v4CategoryServiceMap = new Map([
    [201, [
        { ...v4CategoryServicePool[0], enabled: true },
        { ...v4CategoryServicePool[1], enabled: true },
        { ...v4CategoryServicePool[2], enabled: false },
    ]],
    [202, [
        { ...v4CategoryServicePool[0], enabled: true },
        { ...v4CategoryServicePool[1], enabled: true },
    ]],
    [204, [
        { ...v4CategoryServicePool[0], enabled: true },
        { ...v4CategoryServicePool[3], enabled: false },
    ]],
])

function getV4CategoryCapabilities(categoryId) {
    const ids = v4CategoryCapabilityMap.get(Number(categoryId)) || []
    return ids
        .map(id => v4AllCapabilities().find(c => Number(c.id) === Number(id)))
        .filter(Boolean)
        .map(c => ({ ...c, paramCount: countCapabilityParams(c), inherited: false }))
}

function getV4CategoryServices(categoryId) {
    return (v4CategoryServiceMap.get(Number(categoryId)) || []).map(s => ({ ...s }))
}

function v4CategoryNodeView(node) {
    const capabilities = getV4CategoryCapabilities(node.id)
    const services = getV4CategoryServices(node.id)
    const appOwn = v4CategoryAppConfigStore.get(Number(node.id))
    const productOwn = v4CategoryProductConfigStore.get(Number(node.id))
    return {
        ...stripV4Children(node),
        children: undefined,
        capabilityCount: capabilities.length,
        appConfigCount: appOwn?.ownConfig ? 1 : 0,
        productConfigCount: productOwn?.ownConfig ? 1 : 0,
        serviceCount: services.length,
    }
}

function buildV4CategoryTreeView(nodes, keyword = '') {
    return (nodes || [])
        .map(node => {
            const children = buildV4CategoryTreeView(node.children, keyword)
            const matched = !keyword
                || includesText(node.name, keyword)
                || includesText(node.identifier, keyword)
                || children.length > 0
            if (!matched) return null
            const view = v4CategoryNodeView(node)
            return { ...view, children }
        })
        .filter(Boolean)
}

function countTreeNodes(nodes = []) {
    return nodes.reduce((sum, node) => sum + 1 + countTreeNodes(node.children || []), 0)
}

function getV4ModuleName(moduleId) {
    return v4Modules.find(m => Number(m.id) === Number(moduleId))?.name || ''
}

function getV4ModuleIdentifier(moduleId) {
    return v4Modules.find(m => Number(m.id) === Number(moduleId))?.identifier || ''
}

function normalizeV4CapabilityItem(cap) {
    const module = v4Modules.find(m => Number(m.id) === Number(cap.moduleId))
    return {
        ...cap,
        moduleName: cap.moduleName || module?.name || '',
        moduleIdentifier: cap.moduleIdentifier || module?.identifier || '',
        paramCount: countCapabilityParams(cap),
    }
}

function groupCapabilitiesByModule(list) {
    const map = new Map()
    for (const cap of list) {
        const moduleId = Number(cap.moduleId) || 0
        if (!map.has(moduleId)) {
            const module = v4Modules.find(m => Number(m.id) === moduleId)
            map.set(moduleId, {
                moduleId,
                moduleName: module?.name || '未分组',
                moduleIdentifier: module?.identifier || '',
                capabilities: [],
            })
        }
        map.get(moduleId).capabilities.push(cap)
    }
    return [...map.values()]
}

function findV4CategoryParent(parentId) {
    if (!parentId) return null
    return findV4Category(parentId)
}

function removeV4CategoryNode(id) {
    const removeFrom = (nodes) => {
        const index = (nodes || []).findIndex(n => Number(n.id) === Number(id))
        if (index >= 0) {
            nodes.splice(index, 1)
            return true
        }
        for (const node of nodes || []) {
            if (removeFrom(node.children)) return true
        }
        return false
    }
    return removeFrom(v4CategoryTree)
}

// ======================= 旧版物模型（/iot 类目 / 模块 / 能力） =======================

let v1ModuleSeed = 300
let oldCapabilitySeed = 1600
let v1CategoryIdSeed = 100

const oldModules = [
    { id: 11, companyId: '0', sourceType: 1, name: '基础模块', identifier: 'BaseModule', descr: '设备基础能力模块' },
    { id: 12, companyId: '0', sourceType: 1, name: '告警模块', identifier: 'AlarmModule', descr: '告警事件相关能力' },
    { id: 21, companyId: '1001', sourceType: 2, name: '自定义模块', identifier: 'CustomModule', descr: '企业自定义能力模块' },
]

const oldStandardCapabilities = [
    {
        id: 1001, companyId: '0', sourceType: 1, capabilityScheme: 1, moduleId: 11, capabilityType: 1,
        capabilityName: '设备名称', identifier: 'device_name',
        capabilityJson: JSON.stringify({ DataType: 'string', Name: '设备名称', Identifier: 'device_name', Limit: 64, Description: '设备名称' }),
        descr: '设备名称',
    },
    {
        id: 1002, companyId: '0', sourceType: 1, capabilityScheme: 1, moduleId: 12, capabilityType: 1,
        capabilityName: '报警开关', identifier: 'alarm_switch',
        capabilityJson: JSON.stringify({ DataType: 'boolean', Name: '报警开关', Identifier: 'alarm_switch', Enum: [{ Name: '关闭', Value: 0 }, { Name: '开启', Value: 1 }], Description: '报警功能总开关' }),
        descr: '报警功能总开关',
    },
    {
        id: 1003, companyId: '0', sourceType: 1, capabilityScheme: 1, moduleId: 11, capabilityType: 1,
        capabilityName: '移动侦测灵敏度', identifier: 'motion_sensitivity',
        capabilityJson: JSON.stringify({ DataType: 'int', Name: '移动侦测灵敏度', Identifier: 'motion_sensitivity', Min: 1, Max: 100, Description: '移动侦测灵敏度' }),
        descr: '移动侦测灵敏度',
    },
    {
        id: 1004, companyId: '0', sourceType: 1, capabilityScheme: 1, moduleId: 11, capabilityType: 2,
        capabilityName: '手动抓图', identifier: 'manual_snapshot',
        capabilityJson: JSON.stringify({ DataType: 'object', Name: '手动抓图', Identifier: 'manual_snapshot', InputParam: {}, OutputParam: {}, Description: '触发设备抓图' }),
        descr: '触发设备抓图',
    },
    {
        id: 1005, companyId: '0', sourceType: 1, capabilityScheme: 1, moduleId: 12, capabilityType: 3,
        capabilityName: '移动侦测事件', identifier: 'motion_event',
        capabilityJson: JSON.stringify({ DataType: 'object', Name: '移动侦测事件', Identifier: 'motion_event', EventType: 1, OutputParam: {}, Description: '检测到移动目标' }),
        descr: '检测到移动目标',
    },
]

const oldCustomCapabilities = [
    {
        id: 1101, companyId: '1001', sourceType: 2, capabilityScheme: 1, moduleId: 21, capabilityType: 1,
        capabilityName: '自定义音量', identifier: 'custom_volume',
        capabilityJson: JSON.stringify({ DataType: 'int', Name: '自定义音量', Identifier: 'custom_volume', Min: 0, Max: 100, Description: '自定义音量' }),
        descr: '自定义音量',
    },
]

const oldCategoryCapabilityMap = new Map()

const oldAllCapabilities = () => [...oldStandardCapabilities, ...oldCustomCapabilities]
const oldCapabilityById = (id) => oldAllCapabilities().find(c => Number(c.id) === Number(id))

function getOldCategoryCapIds(categoryId) {
    const id = Number(categoryId)
    if (!oldCategoryCapabilityMap.has(id)) {
        const node = findV1Category(id)
        const isLeaf = node && !(node.children && node.children.length)
        oldCategoryCapabilityMap.set(id, isLeaf ? [1001, 1002, 1003, 1004] : [])
    }
    return oldCategoryCapabilityMap.get(id)
}

function groupOldCapabilitiesByModule(list) {
    const map = new Map()
    for (const cap of list) {
        const moduleId = Number(cap.moduleId) || 0
        if (!map.has(moduleId)) {
            const module = oldModules.find(m => Number(m.id) === moduleId)
            map.set(moduleId, {
                moduleId,
                moduleName: module?.name || '未分组',
                capabilities: [],
            })
        }
        map.get(moduleId).capabilities.push(cap)
    }
    return [...map.values()]
}

function v1CategoryTreeView(nodes) {
    return (nodes || []).map(node => {
        const children = v1CategoryTreeView(node.children)
        const ownCaps = getOldCategoryCapIds(node.id).map(id => oldCapabilityById(id)).filter(Boolean)
        const standardOwn = ownCaps.filter(c => Number(c.sourceType) === 1).length
        const customOwn = ownCaps.filter(c => Number(c.sourceType) === 2).length
        const standardChildren = children.reduce((sum, child) => sum + (child.standardCapCount || 0), 0)
        const customChildren = children.reduce((sum, child) => sum + (child.customCapCount || 0), 0)
        return {
            ...node,
            standardCapCount: standardOwn + standardChildren,
            customCapCount: customOwn + customChildren,
            children,
        }
    })
}

function findOldModule(moduleId) {
    return oldModules.find(m => Number(m.id) === Number(moduleId))
}

function removeV1CategoryNode(id) {
    const removeFrom = (nodes) => {
        const index = (nodes || []).findIndex(n => Number(n.id) === Number(id))
        if (index >= 0) {
            nodes.splice(index, 1)
            return true
        }
        for (const node of nodes || []) {
            if (removeFrom(node.children)) return true
        }
        return false
    }
    return removeFrom(v1CategoryTree)
}

// ======================= 固件历史 / 套餐（只读依赖） =======================

const firmwareByProduct = {
    default: [
        { id: 9001, firmwareName: '主控固件', firmwareVersion: 'V1.0.0', descr: '首个正式版本', createdAt: daysAgo(25) },
        { id: 9002, firmwareName: '主控固件', firmwareVersion: 'V1.0.1', descr: '修复录像偶发卡顿问题', createdAt: daysAgo(10) },
    ],
}

const mockPackages = [
    { packageId: 801, name: '基础云存储套餐', descr: '7 天事件云存储', companyId: '1001' },
    { packageId: 802, name: 'AI 识别增值包', descr: '人形 / 车形识别', companyId: '1001' },
    { packageId: 803, name: '企业流量套餐', descr: '4G 流量包', companyId: '1002' },
]

// ======================= 旧版 App 配置（安装指引 / 使用范围 / 默认配置） =======================

const appConfigV1Store = new Map()

function defaultV1AppDefaultConfig() {
    return {
        PriorStreamID: 0,
        JpgResample: 1,
        VideoResample: 1,
        ResampleWidth: '',
        ResampleHight: '',
        FullColorMode: 1,
        PlayRestrictionFlag: 0,
        PlayLenth: '',
        PlayAlertFlag: 0,
        PlayAlertDuration: 0,
        ClickAlarm: 0,
        ScreenSplit: { OpenFlag: 0, ShownPrecent: '', SplitCamID: '' },
        LampFlag: 0,
        LightLevelMode: 1,
        LightMaxTime: 43200,
        LowBatteryPolicy: { Enabled: 0, Threshold: 0, DisabledFeatures: [] },
        ScreenLayout: { Enabled: 0, Mode: 2, SplitList: [], SpliceConfig: { CameraIDs: [] } },
        ScreenLabel: { Enabled: 0, Count: 0, Labels: [] },
        DevicePreWake: 0,
    }
}

function defaultV1AppConfig() {
    return {
        installationSteps: [
            {
                title: '步骤1',
                step: 1,
                Desc: { 1: '请长按设备电源键 3 秒开机，等待指示灯点亮', 2: 'Press and hold the power button for 3 seconds to power on the device' },
                Media: { type: 1, url: { 1: '' } },
            },
            {
                title: '步骤2',
                step: 2,
                Desc: { 1: '指示灯快闪后，打开 App 扫描附近设备并完成连接', 2: 'When the indicator flashes, open the App to scan and connect the device' },
                Media: { type: 1, url: { 1: '' } },
            },
        ],
        isLimitApp: 0,
        limitAppList: [],
        defaultConfig: defaultV1AppDefaultConfig(),
    }
}

function getV1AppConfig(productId) {
    const key = String(productId)
    if (!appConfigV1Store.has(key)) {
        appConfigV1Store.set(key, defaultV1AppConfig())
    }
    return appConfigV1Store.get(key)
}

// ======================= Handlers =======================

export const productManageHandlers = [
    // ---------- 企业（下拉/合作筛选） ----------
    {
        method: 'GET',
        path: '/company/getRelatedCompanies',
        handler({ query }) {
            const all = isPlatformUser() || String(query.all) === 'true'
            const list = COMPANIES.filter(c => c.companyId !== (all ? '__none__' : (currentCompanyId() === '0' ? '__none__' : currentCompanyId())))
            if (isPlatformUser()) {
                return ok({
                    subCompanies: list.filter(c => c.companyId !== '0').map(c => ({ ...c })),
                    partnerCompanies: [],
                })
            }
            const self = COMPANIES.find(c => c.companyId === currentCompanyId())
            return ok({
                subCompanies: self ? [{ ...self }] : [],
                partnerCompanies: list.filter(c => c.companyId !== currentCompanyId() && c.companyId !== '0').slice(0, 2).map(c => ({ ...c })),
            })
        },
    },
    {
        method: 'POST',
        path: '/company/listPartners',
        handler() {
            const list = COMPANIES
                .filter(c => c.companyId !== '0' && c.companyId !== currentCompanyId())
                .map(c => ({
                    companyId: c.companyId,
                    companyName: c.companyName,
                    name: c.name,
                    partnerCompanyId: c.companyId,
                    partnerCompanyName: c.companyName,
                }))
            return ok({ list, total: list.length })
        },
    },
    // ---------- 通用上传 ----------
    {
        method: 'POST',
        path: '/common/uploadCos',
        handler() {
            return ok({ fileUrl: 'https://mock.local/mock-upload.png' })
        },
    },
    {
        method: 'POST',
        path: '/common/upload',
        handler() {
            return ok({ fileUrl: 'https://mock.local/mock-upload.png', url: 'https://mock.local/mock-upload.png' })
        },
    },
    // ---------- 消费账户余额（购买授权抽屉） ----------
    {
        method: 'GET',
        path: '/finance/account/balance/detail',
        handler() {
            return ok({ balance: 1000000, creditLimit: 500000 })
        },
    },

    // ---------- 类目（V1） ----------
    {
        method: 'GET',
        path: '/iot/category/getList',
        handler() {
            const flat = flattenTree(v1CategoryTreeView(v1CategoryTree)).map(({ children, ...rest }) => rest)
            return ok(flat)
        },
    },
    {
        method: 'GET',
        path: '/iot/category/tree',
        handler() {
            return ok(JSON.parse(JSON.stringify(v1CategoryTreeView(v1CategoryTree))))
        },
    },
    {
        method: 'POST',
        path: '/iot/category/list',
        handler({ body }) {
            const flat = flattenTree(v1CategoryTreeView(v1CategoryTree)).map(({ children, ...rest }) => rest)
            const list = flat.filter(c => includesText(c.name, body?.name))
            return ok(paginate(list, body))
        },
    },
    {
        method: 'POST',
        path: '/iot/category/add',
        handler({ body }) {
            const parent = body?.parentId ? findV1Category(body.parentId) : null
            if (body?.parentId && !parent) return fail('父级类目不存在')
            const node = {
                id: ++v1CategoryIdSeed,
                parentId: parent ? parent.id : null,
                name: body?.name || '未命名类目',
                identifier: body?.identifier || `Category${v1CategoryIdSeed}`,
                descr: body?.descr || '',
                isLeaf: true,
                children: [],
            }
            if (parent) {
                if (!parent.children) parent.children = []
                parent.children.push(node)
                parent.isLeaf = false
            } else {
                v1CategoryTree.push(node)
            }
            return ok(node)
        },
    },
    {
        method: 'POST',
        path: '/iot/category/update',
        handler({ body }) {
            const node = findV1Category(body?.id)
            if (!node) return fail('类目不存在')
            if (body?.parentId !== undefined && Number(body.parentId || 0) !== Number(node.parentId || 0)) {
                removeV1CategoryNode(node.id)
                const parent = body.parentId ? findV1Category(body.parentId) : null
                node.parentId = parent ? parent.id : null
                if (parent) {
                    if (!parent.children) parent.children = []
                    parent.children.push(node)
                } else {
                    v1CategoryTree.push(node)
                }
            }
            node.name = body?.name ?? node.name
            node.identifier = body?.identifier ?? node.identifier
            node.descr = body?.descr ?? node.descr
            return ok(null)
        },
    },
    {
        method: 'DELETE',
        path: '/iot/category/delete',
        handler({ query }) {
            const node = findV1Category(query.id)
            if (!node) return fail('类目不存在')
            if (node.children?.length) return fail('该类目下存在子类目，请先删除子类目')
            removeV1CategoryNode(node.id)
            oldCategoryCapabilityMap.delete(Number(query.id))
            return ok(null)
        },
    },

    // ---------- 类目（V4） ----------
    {
        method: 'GET',
        path: '/thingModelV4/category/tree',
        handler({ query }) {
            const keyword = query.keyword ? String(query.keyword) : ''
            return ok({ list: buildV4CategoryTreeView(v4CategoryTree, keyword), total: countTreeNodes(v4CategoryTree) })
        },
    },
    {
        method: 'GET',
        path: '/thingModelV4/category/detail',
        handler({ query }) {
            const node = findV4Category(query.categoryId)
            if (!node) return fail('类目不存在')
            const chain = v4CategoryPath(node.id).map(item => ({ id: item.id, name: item.name, identifier: item.identifier }))
            return ok({
                ...v4CategoryNodeView(node),
                categoryId: node.id,
                categoryName: node.name,
                chain,
            })
        },
    },

    // ---------- 产品列表 ----------
    {
        method: 'POST',
        path: '/product/list',
        handler({ body }) {
            const list = filterProducts(body)
            return ok(paginate(list.map(p => ({ ...p })), body))
        },
    },
    {
        method: 'POST',
        path: '/product/listProductAudits',
        handler({ body }) {
            const list = filterProducts(body, { auditMode: true })
            return ok(paginate(list.map(p => ({ ...p })), body))
        },
    },
    {
        method: 'POST',
        path: '/product/listTransferProducts',
        handler({ body }) {
            const list = filterProducts(body).filter(p => Number(p.productSourceType) === 3)
            return ok(paginate(list.map(p => ({ ...p })), body))
        },
    },
    {
        method: 'GET',
        path: '/product/getTransferProductsList',
        handler({ query }) {
            const list = filterProducts(query).filter(p => Number(p.productSourceType) === 3)
            return ok(list.map(p => ({ ...p })))
        },
    },
    {
        method: 'GET',
        path: '/product/getProductList',
        handler({ query }) {
            const list = filterProducts(query)
            return ok(list.map(p => ({ ...p })))
        },
    },
    {
        method: 'GET',
        path: '/product/inheritableProductList',
        handler({ query }) {
            const list = filterProducts({ companyId: query.companyId, productKind: 1, categoryId: query.categoryId })
            return ok(list.map(p => ({ ...p })))
        },
    },
    {
        method: 'GET',
        path: '/product/refProductCompanies',
        handler() {
            const list = COMPANIES.filter(c => c.companyId !== '0').map(c => ({ companyId: c.companyId, companyName: c.companyName, name: c.name }))
            return ok({ list })
        },
    },
    {
        method: 'GET',
        path: '/product/get',
        handler({ query }) {
            const product = findProduct(query.productId)
            if (!product) return fail('产品不存在')
            return ok({ ...product, capabilitySelectedList: product.capabilitySelectedList || [] })
        },
    },
    {
        method: 'GET',
        path: '/product/getProductCapabilityStatistics',
        handler({ query }) {
            const product = findProduct(query.productId)
            if (!product) return fail('产品不存在')
            return ok({
                deviceGroupCount: 2,
                standardCount: product.standardCount ?? 6,
                customCount: product.customCount ?? 2,
            })
        },
    },

    // ---------- 产品 CRUD ----------
    {
        method: 'POST',
        path: '/product/add',
        handler({ body }) {
            const isV4 = Number(body.modelVersion) === 2
            const companyId = String(body.companyId || (isPlatformUser() ? '1001' : currentCompanyId()))
            if (isPlatformUser() && (!body.companyId || body.companyId === '0')) {
                return fail('产品归属企业不能为空')
            }
            const categoryId = isV4 ? Number(body.modelCategoryId || body.categoryId || 0) : Number(body.categoryId || 0)
            if (!categoryId) return fail('产品类目必须选择子节点（最末级类目）')
            const category = isV4 ? findV4Category(categoryId) : findV1Category(categoryId)
            if (!category) return fail('产品类目不存在')
            const now = nowSec()
            const productId = String(++productIdSeed)
            const parentsPcbaId = body.parentsPcbaId ? String(body.parentsPcbaId) : ''
            const parentProduct = parentsPcbaId ? findProduct(parentsPcbaId) : null
            const record = seedProduct({
                productId,
                productName: body.productName || '未命名产品',
                productModel: body.productModel || '',
                productDescr: body.productDescr || '',
                picture: body.picture || '',
                defaultProductId: body.defaultProductId || '',
                channelCount: Number(body.channelCount) || 0,
                modelVersion: isV4 ? 2 : 1,
                categoryId: isV4 ? 0 : category.id,
                modelCategoryId: isV4 ? category.id : 0,
                productKind: Number(body.productKind) || 2,
                productSourceType: parentProduct ? 2 : 1,
                productStatus: 1,
                licensePrice: 0,
                testLicenseCount: autoGrantConfig.isPresent === 1 ? autoGrantConfig.testCount : 0,
                freeLicenseCount: autoGrantConfig.isPresent === 1 ? autoGrantConfig.produceCount : 0,
                availableLicenseCount: 0,
                parentsPcbaId: parentProduct ? parentProduct.productId : '',
                parentsPcbaName: parentProduct ? parentProduct.productName : '',
                parentsPcbaCompanyId: parentProduct ? parentProduct.companyId : '',
                parentsPcbaCompanyName: parentProduct ? parentProduct.companyName : '',
                sourceProductId: parentProduct ? parentProduct.productId : '',
                sourceProductName: parentProduct ? parentProduct.productName : '',
                sourceCompanyId: parentProduct ? parentProduct.companyId : '',
                sourceCompanyName: parentProduct ? parentProduct.companyName : '',
                companyId,
                createdBy: currentUserName(),
                updatedBy: currentUserName(),
                createdAt: now,
                updatedAt: now,
            })
            products.unshift(record)
            if (autoGrantConfig.isPresent === 1) {
                licenseGrants.push({
                    id: grantSeed++,
                    productId,
                    grantTime: now,
                    grantLicenseType: 1,
                    grantType: 1,
                    grantQuantity: autoGrantConfig.testCount,
                    grantAccount: '系统',
                    grantReason: '产品创建自动赠送测试授权',
                })
                if (autoGrantConfig.produceCount > 0) {
                    licenseGrants.push({
                        id: grantSeed++,
                        productId,
                        grantTime: now,
                        grantLicenseType: 2,
                        grantType: 1,
                        grantQuantity: autoGrantConfig.produceCount,
                        grantAccount: '系统',
                        grantReason: '产品创建自动赠送生产授权',
                    })
                }
            }
            return ok({ productId })
        },
    },
    {
        method: 'POST',
        path: '/product/update',
        handler({ body }) {
            const product = findProduct(body.productId)
            if (!product) return fail('产品不存在')
            const patch = { ...body }
            delete patch.productId
            delete patch.createdAt
            Object.assign(product, patch)
            refreshCategoryName(product)
            product.updatedAt = nowSec()
            product.updatedBy = currentUserName()
            return ok(null)
        },
    },
    {
        method: 'POST',
        path: '/product/updateLicensePrice',
        handler({ body }) {
            const product = findProduct(body.productId)
            if (!product) return fail('产品不存在')
            product.licensePrice = Number(body.licensePrice) || 0
            product.updatedAt = nowSec()
            product.updatedBy = currentUserName()
            return ok(null)
        },
    },
    {
        method: 'DELETE',
        path: '/product/delete',
        handler({ query }) {
            const index = products.findIndex(p => String(p.productId) === String(query.productId))
            if (index < 0) return fail('产品不存在')
            if (products[index].isAdopted) return fail('该产品已被其他企业选用为方案产品，不可删除')
            products.splice(index, 1)
            return ok(null)
        },
    },
    {
        method: 'POST',
        path: '/product/copy',
        handler({ body }) {
            const source = findProduct(body.productId)
            if (!source) return fail('产品不存在')
            const now = nowSec()
            const productId = String(++productIdSeed)
            const record = copyProductFields(source, {
                productId,
                productName: body.productName || `${source.productName} 副本`,
                productModel: body.productModel || source.productModel,
                picture: body.picture ?? source.picture,
                productDescr: body.productDescr ?? source.productDescr,
                productStatus: 1,
                licensePrice: 0,
                testLicenseCount: autoGrantConfig.isPresent === 1 ? autoGrantConfig.testCount : 0,
                freeLicenseCount: autoGrantConfig.isPresent === 1 ? autoGrantConfig.produceCount : 0,
                availableLicenseCount: 0,
                auditRemark: '',
                adminRemark: '',
                isAdopted: false,
                createdBy: currentUserName(),
                updatedBy: currentUserName(),
                createdAt: now,
                updatedAt: now,
            })
            products.unshift(record)
            return ok({ productId })
        },
    },
    {
        method: 'POST',
        path: '/product/release',
        handler({ body }) {
            const product = findProduct(body.productId)
            if (!product) return fail('产品不存在')
            if (product.productSourceType === 3) return fail('引用产品不可发布')
            product.productStatus = 3
            product.auditRemark = ''
            product.updatedAt = nowSec()
            product.updatedBy = currentUserName()
            return ok(null)
        },
    },
    {
        method: 'POST',
        path: '/product/backToDevelopment',
        handler({ body }) {
            const product = findProduct(body.productId)
            if (!product) return fail('产品不存在')
            product.productStatus = 1
            product.updatedAt = nowSec()
            product.updatedBy = currentUserName()
            return ok(null)
        },
    },
    {
        method: 'POST',
        path: '/product/devComplete',
        handler({ body }) {
            const product = findProduct(body.productId)
            if (!product) return fail('产品不存在')
            product.updatedAt = nowSec()
            return ok(null)
        },
    },

    // ---------- 产品审核 ----------
    {
        method: 'POST',
        path: '/product/audit',
        handler({ body }) {
            // 生态方案审核（auditType=2、auditId 存在）交由 ecosystem 处理
            if (body?.auditId && Number(body.auditType) === 2) {
                const solution = ecosystemSolutions.find(s => Number(s.auditId) === Number(body.auditId))
                if (!solution) return fail('审核记录不存在')
                if (Number(body.auditStatus) === 2) {
                    solution.auditStatus = 2
                    solution.status = 1
                    solution.auditRemark = ''
                    solution.rejectReason = ''
                    solution.listedAt = fmtDateTime(nowSec())
                } else {
                    solution.auditStatus = 3
                    solution.status = 0
                    solution.auditRemark = body.auditRemark || ''
                    solution.rejectReason = body.auditRemark || '审核驳回'
                }
                solution.auditedAt = fmtDateTime(nowSec())
                solution.updatedAt = nowSec()
                return ok(null)
            }
            const product = findProduct(body.productId)
            if (!product) return fail('产品不存在')
            const status = Number(body.auditStatus)
            if (status === 2) {
                product.productStatus = 4
                if (body.licensePrice !== undefined && body.licensePrice !== null) {
                    product.licensePrice = Number(body.licensePrice) || 0
                }
                product.auditRemark = ''
            } else if (status === 3) {
                product.productStatus = 5
                product.auditRemark = body.auditRemark || '审核不通过'
            }
            product.updatedAt = nowSec()
            product.updatedBy = currentUserName()
            return ok(null)
        },
    },

    // ---------- 购买授权 ----------
    {
        method: 'POST',
        path: '/product/purchaseLicense',
        handler({ body }) {
            const product = findProduct(body.productId)
            if (!product) return fail('产品不存在')
            const count = Number(body.availableLicenseCount ?? body.count ?? 0)
            product.availableLicenseCount = Number(product.availableLicenseCount || 0) + Number(count || 0)
            product.updatedAt = nowSec()
            // 前端购买授权抽屉按 res.data.code 判断成功
            return ok({ code: 0 })
        },
    },

    // ---------- 赠送授权 ----------
    {
        method: 'POST',
        path: '/product/listLicenseGrants',
        handler({ body }) {
            const list = licenseGrants
                .filter(g => String(g.productId) === String(body.productId))
                .sort((a, b) => Number(b.grantTime) - Number(a.grantTime))
            return ok(paginate(list.map(g => ({ ...g })), body))
        },
    },
    {
        method: 'POST',
        path: '/product/grantLicense',
        handler({ body }) {
            const product = findProduct(body.productId)
            if (!product) return fail('产品不存在')
            const quantity = Number(body.quantity) || 0
            const grantLicenseType = Number(body.grantLicenseType) || 2
            const now = nowSec()
            licenseGrants.push({
                id: grantSeed++,
                productId: product.productId,
                grantTime: now,
                grantLicenseType,
                grantType: 2,
                grantQuantity: quantity,
                grantAccount: currentUserName(),
                grantReason: body.grantReason || '',
            })
            if (grantLicenseType === 1) {
                product.testLicenseCount = Number(product.testLicenseCount || 0) + quantity
            } else {
                product.freeLicenseCount = Number(product.freeLicenseCount || 0) + quantity
            }
            product.updatedAt = now
            return ok(null)
        },
    },
    {
        method: 'GET',
        path: '/product/getGrantLicenseConfig',
        handler() {
            return ok({ ...autoGrantConfig })
        },
    },
    {
        method: 'POST',
        path: '/product/updateGrantLicenseConfig',
        handler({ body }) {
            autoGrantConfig.isPresent = Number(body.isPresent) || 0
            autoGrantConfig.testCount = Number(body.testCount ?? 10)
            autoGrantConfig.produceCount = Number(body.produceCount ?? 0)
            return ok(null)
        },
    },

    // ---------- 产品开发配置（通用数据接口 + 兼容占位） ----------
    {
        method: 'GET',
        path: '/product/capabilities',
        handler({ query }) {
            const product = findProduct(query.productId)
            if (!product) return fail('产品不存在')
            const configType = Number(query.configType) || 1
            const productStore = developConfigStore.get(String(query.productId)) || {}
            const saved = productStore[configType]
            if (saved) {
                const selected = saved.capabilitySelectedList || []
                return ok({
                    configJson: saved.configJson || '',
                    capabilitySelectedList: selected,
                    capabilityConfigs: buildCapabilityConfigsFromSelected(selected),
                })
            }
            const fallback = defaultDevelopConfig(configType)
            const multiLensCount = MULTI_LENS_PRODUCT_MAP[String(query.productId)]
            if (configType === 2 && multiLensCount) {
                fallback.configJson = buildMultiLensConfigJson(multiLensCount)
            }
            return ok(fallback)
        },
    },
    {
        method: 'POST',
        path: '/product/dev',
        handler({ body }) {
            const product = findProduct(body.productId)
            if (!product) return fail('产品不存在')
            const configType = Number(body.configType) || 1
            const productStore = developConfigStore.get(String(body.productId)) || {}
            productStore[configType] = {
                configJson: typeof body.configJson === 'string' ? body.configJson : JSON.stringify(body.configJson || {}),
                capabilitySelectedList: Array.isArray(body.capabilitySelectedList) ? body.capabilitySelectedList : [],
            }
            developConfigStore.set(String(body.productId), productStore)
            product.updatedAt = nowSec()
            product.updatedBy = currentUserName()
            return ok(null)
        },
    },
    {
        method: 'GET',
        path: '/product/algorithm/capabilities',
        handler({ query }) {
            const algo = algorithmList.find(a => Number(a.AIIoTType) === Number(query.AIIoTType))
            const capabilityName = algo?.AIIoTName || '算法能力'
            const identifier = `algo_${query.AIIoTType || 0}`
            const optional = [
                mkOldCapability(
                    500 + Number(query.AIIoTType || 0),
                    capabilityName,
                    identifier,
                    1,
                    { DataType: 'boolean', Name: capabilityName, Identifier: identifier, Enum: [{ Name: '关闭', Value: 0 }, { Name: '开启', Value: 1 }] },
                    `${capabilityName}算法能力`,
                ),
            ]
            return ok({
                standard: { optional, selected: [] },
                custom: { optional: [], selected: [] },
            })
        },
    },
    {
        method: 'GET',
        path: '/iot/algorithm/getAlgorithmList',
        handler() {
            return ok(algorithmList.map(a => ({
                ...a,
                serviceList: (a.serviceList || []).map(s => ({ ...s })),
            })))
        },
    },
    {
        method: 'POST',
        path: '/iot/algorithm/listAlgorithm',
        handler({ body }) {
            const list = algorithmList.map(a => ({ ...a, serviceList: (a.serviceList || []).map(s => ({ ...s })) }))
            return ok(paginate(list, body))
        },
    },
    {
        method: 'GET',
        path: '/iot/algorithm/getAlgorithmEventList',
        handler({ query }) {
            return ok((algorithmEventsMap[Number(query.AIIoTType)] || []).map(e => ({ ...e })))
        },
    },
    {
        method: 'GET',
        path: '/iot/algorithm/getCustomEventList',
        handler({ query }) {
            const companyId = String(query.companyId || currentCompanyId())
            const list = customEvents.filter(e => companyId === '0' || String(e.companyId) === companyId)
            return ok(list.map(e => ({ eventId: e.eventId, name: e.name, description: e.description })))
        },
    },
    {
        method: 'POST',
        path: '/iot/algorithm/addCustomEvent',
        handler({ body }) {
            const record = {
                eventId: body.eventId ?? ++customEventSeed,
                companyId: String(body.companyId || currentCompanyId()),
                algorithmId: body.id ?? body.algorithmId,
                name: body.name || '自定义事件',
                description: body.description || '',
            }
            customEvents.push(record)
            return ok(null)
        },
    },

    // ---------- 产品能力列表 ----------
    {
        method: 'GET',
        path: '/product/listStandardCapability',
        handler() {
            return ok(standardCapabilityOptions())
        },
    },
    {
        method: 'GET',
        path: '/product/listCustomCapability',
        handler() {
            return ok(customCapabilityOptions())
        },
    },
    {
        method: 'GET',
        path: '/product/listAdvancedCapability',
        handler() {
            return ok([])
        },
    },
    {
        method: 'GET',
        path: '/product/listAllProductCapabilities',
        handler({ query }) {
            return ok([])
        },
    },
    {
        method: 'POST',
        path: '/product/listAllProductCapabilities',
        handler() {
            return ok([])
        },
    },
    {
        method: 'POST',
        path: '/product/saveProductAppSettingPath',
        handler() {
            return ok(null)
        },
    },
    {
        method: 'GET',
        path: '/product/getAppPushConfig',
        handler({ query }) {
            return ok({ productId: query.productId, pushConfig: appConfigStore.get(String(query.productId)) || {} })
        },
    },
    {
        method: 'POST',
        path: '/product/saveAppPushConfig',
        handler({ body }) {
            if (body?.productId) {
                appConfigStore.set(String(body.productId), body.pushConfig || body.config || {})
            }
            return ok(null)
        },
    },
    {
        method: 'GET',
        path: '/iot/combination/list',
        handler() {
            return ok([])
        },
    },

    // ---------- 设备使用区域 ----------
    {
        method: 'GET',
        path: '/product/deviceUseRegion',
        handler({ query }) {
            const saved = deviceUseRegionStore.get(String(query.productId)) || { regionList: ['CN'], allowAll: true }
            return ok({ productId: query.productId, ...saved })
        },
    },
    {
        method: 'POST',
        path: '/product/saveProductLimitArea',
        handler({ body }) {
            if (body?.productId) {
                deviceUseRegionStore.set(String(body.productId), {
                    regionList: body.regionList || [],
                    allowAll: body.allowAll ?? false,
                })
            }
            return ok(null)
        },
    },

    // ======================= 生态方案库 =======================
    {
        method: 'POST',
        path: '/ecosystem/solution/list',
        handler({ body }) {
            const platform = isPlatformUser()
            const list = ecosystemSolutions
                .filter(s => Number(s.status) === 1 && Number(s.auditStatus) === 2)
                .filter(s => {
                    if (body?.productName && !includesText(s.productName, body.productName)) return false
                    if (body?.productId && !includesText(s.productId, body.productId)) return false
                    if (body?.modelVersion && Number(s.modelVersion) !== Number(body.modelVersion)) return false
                    if (body?.categoryId && Number(s.categoryId) !== Number(body.categoryId)) return false
                    if (body?.companyId) {
                        const kw = String(body.companyId)
                        if (String(s.companyId) !== kw && !includesText(s.companyName, kw)) return false
                    }
                    // 企业端只能看到公开方案 / 指定合作企业包含自己的方案
                    if (!platform) {
                        const current = currentCompanyId()
                        const allowed = Number(s.openScope) === 1
                            || (Number(s.openScope) === 2 && Array.isArray(s.enterpriseIds) && s.enterpriseIds.map(String).includes(current))
                            || Number(s.targetMode) === 1
                        if (!allowed) return false
                    }
                    return true
                })
                .sort((a, b) => Number(b.createdAt) - Number(a.createdAt))
                .map(solutionListItem)
            const adoptedCount = ecosystemSolutions.reduce((sum, s) => sum + (Number(s.adoptCount) || 0), 0)
            return ok({ ...paginate(list, body), adoptedCount })
        },
    },
    {
        method: 'GET',
        path: '/ecosystem/solution/detail',
        handler({ query }) {
            const solution = findSolution(query.solutionId)
            if (!solution) return fail('方案不存在')
            const { canAdopt, adoptDisabledReason } = solutionCanAdopt(solution)
            const product = findProduct(solution.productId)
            return ok({
                ...solution,
                productModel: solution.productModel || product?.productModel || '',
                categoryId: solution.categoryId || (product?.modelVersion === 2 ? product.modelCategoryId : product?.categoryId) || 0,
                productType: 0,
                canAdopt,
                adoptDisabledReason,
                firmwareCount: solution.firmwareCount,
                firmwareList: (solution.firmwareList || []).map(f => ({ ...f })),
                capabilityConfigs: Number(solution.modelVersion) === 2
                    ? [{ standard: { selected: V4_DETAIL_CAPABILITIES.map(c => ({ ...c })) }, custom: { selected: [] } }]
                    : [],
            })
        },
    },
    {
        method: 'POST',
        path: '/ecosystem/solution/submit',
        handler({ body }) {
            const product = findProduct(body.productId)
            if (!product) return fail('产品不存在')
            const companyId = String(product.companyId || currentCompanyId())
            const isV4 = Number(product.modelVersion) === 2
            const categoryPath = isV4
                ? v4CategoryPath(product.modelCategoryId).map(c => c.name).join(' / ')
                : product.categoryName
            const now = nowSec()
            const solution = {
                solutionId: ++solutionSeed,
                auditId: ++auditSeed,
                productId: product.productId,
                productName: product.productName,
                productModel: product.productModel || '',
                modelVersion: Number(product.modelVersion) || 1,
                categoryId: isV4 ? product.modelCategoryId : product.categoryId,
                categoryPath,
                companyId,
                companyName: companyNameOf(companyId),
                description: body.description || '',
                techParams: body.techParams || '',
                contactInfo: body.contactInfo || '',
                hardwarePrice: Number(body.hardwarePrice) || 0,
                openScope: Number(body.openScope) || 1,
                targetMode: Number(body.targetMode) || 1,
                enterpriseIds: Array.isArray(body.enterpriseIds) ? body.enterpriseIds.map(String) : [],
                images: Array.isArray(body.images) ? body.images : [],
                documents: Array.isArray(body.documents) ? body.documents : [],
                firmwareCount: 2,
                firmwareList: solutionFirmware,
                status: 0,
                auditStatus: 1,
                auditRemark: '',
                rejectReason: '',
                listedAt: '',
                submittedAt: fmtDateTime(now),
                auditedAt: '',
                adoptCount: 0,
                totalAuthCount: 0,
                totalDeviceCount: 0,
                createdAt: now,
                updatedAt: now,
            }
            ecosystemSolutions.unshift(solution)
            return ok({ solutionId: solution.solutionId })
        },
    },
    {
        method: 'POST',
        path: '/ecosystem/solution/myList',
        handler({ body }) {
            const companyId = currentCompanyId()
            const list = ecosystemSolutions
                .filter(s => companyId === '0' || String(s.companyId) === companyId)
                .filter(s => {
                    if (body?.status !== undefined && body?.status !== '' && body?.status !== null) {
                        if (Number(s.status) !== Number(body.status)) return false
                    }
                    if (body?.productName && !includesText(s.productName, body.productName)) return false
                    if (body?.productId && !includesText(s.productId, body.productId)) return false
                    return true
                })
                .sort((a, b) => Number(b.createdAt) - Number(a.createdAt))
                .map(s => ({ ...s, firmwareList: (s.firmwareList || []).map(f => ({ ...f })) }))
            return ok(paginate(list, body))
        },
    },
    {
        method: 'POST',
        path: '/ecosystem/solution/update',
        handler({ body }) {
            const solution = findSolution(body.solutionId)
            if (!solution) return fail('方案不存在')
            const patch = { ...body }
            delete patch.solutionId
            delete patch.status
            delete patch.auditStatus
            Object.assign(solution, patch)
            solution.updatedAt = nowSec()
            return ok(null)
        },
    },
    {
        method: 'POST',
        path: '/ecosystem/solution/remove',
        handler({ body }) {
            const solution = findSolution(body.solutionId)
            if (!solution) return fail('方案不存在')
            solution.status = 2
            solution.updatedAt = nowSec()
            return ok(null)
        },
    },
    {
        method: 'POST',
        path: '/ecosystem/solution/resubmit',
        handler({ body }) {
            const solution = findSolution(body.solutionId)
            if (!solution) return fail('方案不存在')
            solution.status = 0
            solution.auditStatus = 1
            solution.rejectReason = ''
            solution.auditRemark = ''
            solution.auditedAt = ''
            solution.submittedAt = fmtDateTime(nowSec())
            solution.updatedAt = nowSec()
            return ok(null)
        },
    },
    {
        method: 'POST',
        path: '/ecosystem/solution/adopt',
        handler({ body }) {
            const solution = findSolution(body.solutionId)
            if (!solution) return fail('方案不存在')
            const source = findProduct(solution.productId)
            if (!source) return fail('方案产品不存在')
            const { canAdopt, adoptDisabledReason } = solutionCanAdopt(solution)
            if (!canAdopt) return fail(adoptDisabledReason || '当前企业不可选用该方案')
            const now = nowSec()
            const companyId = currentCompanyId() !== '0' ? currentCompanyId() : '1001'
            const productId = String(++productIdSeed)
            const record = seedProduct({
                productId,
                productName: body.derivedProductName || `${solution.productName} 派生`,
                productModel: source.productModel,
                productDescr: solution.description || '',
                picture: source.picture,
                modelVersion: source.modelVersion,
                categoryId: source.categoryId,
                modelCategoryId: source.modelCategoryId,
                productKind: 2,
                productSourceType: 2,
                productStatus: 1,
                licensePrice: source.licensePrice || 0,
                testLicenseCount: autoGrantConfig.isPresent === 1 ? autoGrantConfig.testCount : 0,
                freeLicenseCount: autoGrantConfig.isPresent === 1 ? autoGrantConfig.produceCount : 0,
                availableLicenseCount: 0,
                sourceProductId: source.productId,
                sourceProductName: source.productName,
                sourceCompanyId: solution.companyId,
                sourceCompanyName: solution.companyName,
                parentsPcbaId: source.productId,
                parentsPcbaName: source.productName,
                parentsPcbaCompanyId: solution.companyId,
                parentsPcbaCompanyName: solution.companyName,
                companyId,
                createdBy: currentUserName(),
                updatedBy: currentUserName(),
                createdAt: now,
                updatedAt: now,
            })
            products.unshift(record)
            solution.adoptCount = Number(solution.adoptCount || 0) + 1
            const usageList = solutionUsageMap.get(Number(solution.solutionId)) || []
            usageList.push({
                companyName: companyNameOf(companyId),
                companyId,
                derivedProductName: record.productName,
                derivedProductId: productId,
                adoptedAt: now,
                authCount: 1,
                deviceCount: 0,
            })
            solutionUsageMap.set(Number(solution.solutionId), usageList)
            return ok({ productId })
        },
    },
    {
        method: 'GET',
        path: '/ecosystem/solution/usageStats',
        handler({ query }) {
            const solution = findSolution(query.solutionId)
            if (!solution) return fail('方案不存在')
            const enterpriseList = (solutionUsageMap.get(Number(solution.solutionId)) || []).map(item => ({ ...item }))
            return ok({
                productName: solution.productName,
                totalEnterprises: enterpriseList.length,
                totalAuthCount: enterpriseList.reduce((sum, item) => sum + (Number(item.authCount) || 0), 0),
                totalDeviceCount: enterpriseList.reduce((sum, item) => sum + (Number(item.deviceCount) || 0), 0),
                enterpriseList,
            })
        },
    },
    {
        method: 'POST',
        path: '/ecosystem/solution/audit/list',
        handler({ body }) {
            const list = ecosystemSolutions
                .filter(s => [1, 2, 3].includes(Number(s.auditStatus)))
                .filter(s => {
                    if (body?.auditStatus !== undefined && body?.auditStatus !== '' && body?.auditStatus !== null) {
                        if (Number(s.auditStatus) !== Number(body.auditStatus)) return false
                    }
                    if (body?.productName && !includesText(s.productName, body.productName)) return false
                    if (body?.productId && !includesText(s.productId, body.productId)) return false
                    if (body?.companyName) {
                        const kw = String(body.companyName)
                        if (String(s.companyId) !== kw && !includesText(s.companyName, kw)) return false
                    }
                    if (body?.startTime && Number(s.createdAt) < Number(body.startTime)) return false
                    if (body?.endTime && Number(s.createdAt) > Number(body.endTime)) return false
                    return true
                })
                .sort((a, b) => Number(b.createdAt) - Number(a.createdAt))
                .map(s => ({
                    auditId: s.auditId,
                    solutionId: s.solutionId,
                    productId: s.productId,
                    productName: s.productName,
                    categoryPath: s.categoryPath,
                    companyName: s.companyName,
                    openScope: s.openScope,
                    targetMode: s.targetMode,
                    hardwarePrice: Number(s.hardwarePrice) || 0,
                    auditStatus: s.auditStatus,
                    submittedAt: s.submittedAt,
                    auditedAt: s.auditedAt,
                }))
            return ok(paginate(list, body))
        },
    },

    // ---------- 产品 App 配置（安装指引 / 使用范围 / 默认配置） ----------
    {
        method: 'GET',
        path: '/product/getAppConfig',
        handler({ query }) {
            return ok(getV1AppConfig(query.productId))
        },
    },
    {
        method: 'POST',
        path: '/product/saveAppConfig',
        handler({ body }) {
            const config = getV1AppConfig(body?.productId)
            for (const key of ['installationSteps', 'isLimitApp', 'limitAppList', 'defaultConfig']) {
                if (body[key] !== undefined) config[key] = body[key]
            }
            return ok(null)
        },
    },

    // ---------- 固件版本历史（只读） ----------
    {
        method: 'GET',
        path: '/firmware/getList',
        handler({ query }) {
            const list = firmwareByProduct[query.productId] || firmwareByProduct.default
            return ok(list.map(item => ({ ...item })))
        },
    },
    {
        method: 'POST',
        path: '/firmware/list',
        handler({ body }) {
            const list = firmwareByProduct[body?.productId] || firmwareByProduct.default
            return ok(paginate(list.map(item => ({ ...item })), body))
        },
    },

    // ---------- 套餐（绑定套餐 ID 依赖） ----------
    {
        method: 'GET',
        path: '/package/list',
        handler({ query }) {
            const list = mockPackages
                .filter(p => !query.companyId || String(query.companyId) === '0' || String(p.companyId) === String(query.companyId))
                .filter(p => {
                    if (query.name && !includesText(p.name, query.name)) return false
                    if (query.packageId && !includesText(p.packageId, query.packageId)) return false
                    return true
                })
                .map(p => ({ packageId: p.packageId, name: p.name, descr: p.descr }))
            const page = Number(query.page) || 1
            const pageSize = Number(query.pageSize) || 10
            const start = (page - 1) * pageSize
            return ok({
                list: list.slice(start, start + pageSize),
                page: { totalCount: list.length, page, pageSize },
            })
        },
    },
    {
        method: 'GET',
        path: '/package/listAll',
        handler({ query }) {
            const list = mockPackages
                .filter(p => !query.companyId || String(query.companyId) === '0' || String(p.companyId) === String(query.companyId))
                .map(p => ({ packageId: p.packageId, name: p.name, descr: p.descr }))
            return ok({ list })
        },
    },

    // ======================= 配网单元 =======================
    {
        method: 'POST',
        path: '/product/networkunit/list',
        handler({ body }) {
            const list = networkUnits
                .filter(u => {
                    if (body?.title && !includesText(u.title, body.title)) return false
                    if (body?.language !== undefined && body?.language !== '' && body?.language !== null) {
                        if (Number(u.language) !== Number(body.language)) return false
                    }
                    if (body?.productId) {
                        const assoc = networkUnitProducts.get(Number(u.id)) || []
                        if (!assoc.some(a => String(a.productId) === String(body.productId))) return false
                    }
                    return true
                })
                .sort((a, b) => Number(b.updatedAt) - Number(a.updatedAt))
                .map(u => networkUnitView(u, false))
            return ok(paginate(list, body))
        },
    },
    {
        method: 'GET',
        path: '/product/networkunit/get',
        handler({ query }) {
            const unit = networkUnits.find(u => String(u.id) === String(query.id))
            if (!unit) return fail('配网单元不存在')
            return ok(networkUnitView(unit, true))
        },
    },
    {
        method: 'POST',
        path: '/product/networkunit/add',
        handler({ body }) {
            const now = nowSec()
            const record = {
                id: ++networkUnitSeed,
                title: body.title || '未命名配网单元',
                remark: body.remark || '',
                icon: body.icon || '',
                language: Number(body.language) || 1,
                setModes: Array.isArray(body.setModes) ? body.setModes : [],
                priorMode: body.priorMode ?? null,
                guideIcon: body.guideIcon || '',
                guideInstallUrl: body.guideInstallUrl || '',
                stepList: typeof body.stepList === 'string' ? body.stepList : JSON.stringify(body.stepList || []),
                updatedAt: now,
            }
            networkUnits.unshift(record)
            networkUnitProducts.set(Number(record.id), [])
            return ok(null)
        },
    },
    {
        method: 'POST',
        path: '/product/networkunit/update',
        handler({ body }) {
            const unit = networkUnits.find(u => String(u.id) === String(body.id))
            if (!unit) return fail('配网单元不存在')
            const patch = { ...body }
            delete patch.id
            if (patch.stepList && typeof patch.stepList !== 'string') patch.stepList = JSON.stringify(patch.stepList)
            Object.assign(unit, patch)
            unit.updatedAt = nowSec()
            return ok(null)
        },
    },
    {
        method: 'DELETE',
        path: '/product/networkunit/delete',
        handler({ query }) {
            const index = networkUnits.findIndex(u => String(u.id) === String(query.id))
            if (index < 0) return fail('配网单元不存在')
            networkUnits.splice(index, 1)
            networkUnitProducts.delete(Number(query.id))
            return ok(null)
        },
    },
    {
        method: 'POST',
        path: '/product/networkunit/step/add',
        handler({ body }) {
            return updateNetworkUnitSteps(body?.configId, body?.stepList)
        },
    },
    {
        method: 'POST',
        path: '/product/networkunit/step/update',
        handler({ body }) {
            return updateNetworkUnitSteps(body?.configId, body?.stepList)
        },
    },
    {
        method: 'POST',
        path: '/product/networkunit/product/list',
        handler({ body }) {
            const assoc = networkUnitProducts.get(Number(body?.configId)) || []
            return ok(paginate(assoc.map(a => ({ ...a })), body))
        },
    },
    {
        method: 'POST',
        path: '/product/networkunit/product/options',
        handler({ body }) {
            const assoc = networkUnitProducts.get(Number(body?.configId)) || []
            const associatedIds = new Set(assoc.map(a => String(a.productId)))
            const list = products.map(p => ({
                productId: p.productId,
                productName: p.productName,
                isAssociated: associatedIds.has(String(p.productId)),
            }))
            return ok({ list })
        },
    },
    {
        method: 'POST',
        path: '/product/networkunit/product/add',
        handler({ body }) {
            const configId = Number(body?.configId)
            if (!networkUnitProducts.has(configId)) networkUnitProducts.set(configId, [])
            const assoc = networkUnitProducts.get(configId)
            const existing = new Set(assoc.map(a => String(a.productId)))
            const now = nowSec()
            for (const pid of body?.productIds || []) {
                if (existing.has(String(pid))) continue
                const product = findProduct(pid)
                assoc.push({
                    id: ++networkAssocSeed,
                    productId: String(pid),
                    productName: product?.productName || String(pid),
                    createdAt: now,
                })
                existing.add(String(pid))
            }
            return ok(null)
        },
    },
    {
        method: 'POST',
        path: '/product/networkunit/product/delete',
        handler({ body }) {
            for (const [configId, assoc] of networkUnitProducts.entries()) {
                const index = assoc.findIndex(a => String(a.id) === String(body?.id))
                if (index >= 0) {
                    assoc.splice(index, 1)
                    networkUnitProducts.set(configId, assoc)
                    return ok(null)
                }
            }
            return ok(null)
        },
    },
    {
        method: 'POST',
        path: '/product/networkunit/product/listToAdd',
        handler({ body }) {
            const assoc = networkUnitProducts.get(Number(body?.configId)) || []
            const associatedIds = new Set(assoc.map(a => String(a.productId)))
            return ok({
                list: products
                    .filter(p => !associatedIds.has(String(p.productId)))
                    .map(p => ({ productId: p.productId, productName: p.productName })),
            })
        },
    },
    {
        method: 'POST',
        path: '/product/networkunit/product/sync',
        handler() {
            return ok(null)
        },
    },
    {
        method: 'POST',
        path: '/product/networkunit/listProductSelect',
        handler() {
            return ok({ list: products.map(p => ({ productId: p.productId, productName: p.productName })) })
        },
    },

    // ======================= V4 产品（/thingModelV4/product） =======================
    {
        method: 'GET',
        path: '/thingModelV4/product/detail',
        handler({ query }) {
            const product = findProduct(query.productId)
            if (!product) return fail('产品不存在')
            const capabilities = getV4CapabilityList(product)
            const stats = v4CapabilityStats(capabilities)
            return ok({
                ...product,
                categoryId: Number(product.modelVersion) === 2 ? product.modelCategoryId : product.categoryId,
                standardCount: stats.standardCount,
                customCount: stats.customCount,
                paramCount: stats.paramCount,
            })
        },
    },
    {
        method: 'GET',
        path: '/thingModelV4/product/capability-config',
        handler({ query }) {
            const product = findProduct(query.productId)
            if (!product) return fail('产品不存在')
            return ok({ list: getV4CapabilityList(product).map(c => ({ ...c })) })
        },
    },
    {
        method: 'POST',
        path: '/thingModelV4/product/capability-config/save',
        handler({ body }) {
            const product = findProduct(body?.productId)
            if (!product) return fail('产品不存在')
            const store = getV4Store(String(body.productId))
            store.capabilityList = Array.isArray(body.capabilities)
                ? body.capabilities.map(c => ({ ...c }))
                : []
            const stats = v4CapabilityStats(store.capabilityList)
            product.standardCount = stats.standardCount
            product.customCount = stats.customCount
            product.paramCount = stats.paramCount
            product.updatedAt = nowSec()
            product.updatedBy = currentUserName()
            return ok(null)
        },
    },
    {
        method: 'GET',
        path: '/thingModelV4/product/available-capabilities',
        handler() {
            return ok({ list: v4CapabilityCatalog.map(c => ({ ...c })) })
        },
    },
    {
        method: 'GET',
        path: '/thingModelV4/product/product-config',
        handler({ query }) {
            const product = findProduct(query.productId)
            if (!product) return fail('产品不存在')
            const store = getV4Store(String(query.productId))
            if (store.productConfigOwn) {
                return ok({ ownConfig: true, inheritedFromCategoryName: '', config: store.productConfig })
            }
            const category = findV4Category(product.modelCategoryId)
            return ok({
                ownConfig: false,
                inheritedFromCategoryName: category?.name || '',
                config: category ? JSON.stringify(defaultV4ProductConfig()) : null,
            })
        },
    },
    {
        method: 'POST',
        path: '/thingModelV4/product/product-config/save',
        handler({ body }) {
            const product = findProduct(body?.productId)
            if (!product) return fail('产品不存在')
            const store = getV4Store(String(body.productId))
            store.productConfigOwn = true
            store.productConfig = typeof body.config === 'string' ? body.config : JSON.stringify(body.config || {})
            product.updatedAt = nowSec()
            return ok(null)
        },
    },
    {
        method: 'GET',
        path: '/thingModelV4/product/app-config',
        handler({ query }) {
            const product = findProduct(query.productId)
            if (!product) return fail('产品不存在')
            const store = getV4Store(String(query.productId))
            if (store.appConfigOwn) {
                return ok({ ownConfig: true, inheritedFromCategoryName: '', config: store.appConfig })
            }
            const category = findV4Category(product.modelCategoryId)
            return ok({
                ownConfig: false,
                inheritedFromCategoryName: category?.name || '',
                config: category ? JSON.stringify(defaultV4AppConfig()) : null,
            })
        },
    },
    {
        method: 'POST',
        path: '/thingModelV4/product/app-config/save',
        handler({ body }) {
            const product = findProduct(body?.productId)
            if (!product) return fail('产品不存在')
            const store = getV4Store(String(body.productId))
            store.appConfigOwn = true
            store.appConfig = typeof body.config === 'string' ? body.config : JSON.stringify(body.config || {})
            product.updatedAt = nowSec()
            return ok(null)
        },
    },
    {
        method: 'GET',
        path: '/thingModelV4/product/services',
        handler({ query }) {
            const product = findProduct(query.productId)
            if (!product) return fail('产品不存在')
            const store = getV4Store(String(query.productId))
            return ok({ list: (store.services || defaultV4Services()).map(s => ({ ...s })) })
        },
    },
    {
        method: 'POST',
        path: '/thingModelV4/product/services/save',
        handler({ body }) {
            const product = findProduct(body?.productId)
            if (!product) return fail('产品不存在')
            const store = getV4Store(String(body.productId))
            store.services = Array.isArray(body.list) ? body.list.map(s => ({ ...s })) : []
            product.updatedAt = nowSec()
            return ok(null)
        },
    },
    {
        method: 'POST',
        path: '/thingModelV4/product/copy',
        handler({ body }) {
            const source = findProduct(body?.productId)
            if (!source) return fail('产品不存在')
            const now = nowSec()
            const productId = String(++productIdSeed)
            const record = copyProductFields(source, {
                productId,
                productName: body.productName || `${source.productName} 副本`,
                productModel: body.productModel || source.productModel,
                picture: body.picture ?? source.picture,
                productDescr: body.descr ?? source.productDescr,
                productStatus: 1,
                licensePrice: 0,
                testLicenseCount: autoGrantConfig.isPresent === 1 ? autoGrantConfig.testCount : 0,
                freeLicenseCount: autoGrantConfig.isPresent === 1 ? autoGrantConfig.produceCount : 0,
                availableLicenseCount: 0,
                auditRemark: '',
                adminRemark: '',
                isAdopted: false,
                createdBy: currentUserName(),
                updatedBy: currentUserName(),
                createdAt: now,
                updatedAt: now,
            })
            products.unshift(record)
            const sourceStore = v4Store.get(String(source.productId))
            if (sourceStore) {
                v4Store.set(productId, JSON.parse(JSON.stringify({
                    capabilityList: sourceStore.capabilityList || [],
                    appConfig: sourceStore.appConfig || {},
                    appConfigOwn: sourceStore.appConfigOwn || false,
                    productConfig: sourceStore.productConfig || {},
                    productConfigOwn: sourceStore.productConfigOwn || false,
                    services: sourceStore.services || null,
                })))
            }
            return ok({ productId })
        },
    },
    {
        method: 'DELETE',
        path: '/thingModelV4/product/delete',
        handler({ query }) {
            const index = products.findIndex(p => String(p.productId) === String(query.productId))
            if (index < 0) return fail('产品不存在')
            if (products[index].isAdopted) return fail('该产品已被其他企业选用为方案产品，不可删除')
            products.splice(index, 1)
            v4Store.delete(String(query.productId))
            return ok(null)
        },
    },
    {
        method: 'POST',
        path: '/thingModelV4/product/developable-list',
        handler({ body }) {
            const list = filterProducts({ ...body, modelVersion: 2, productKind: 2 })
            return ok(paginate(list.map(p => ({ ...p })), body))
        },
    },
    {
        method: 'POST',
        path: '/thingModelV4/product/audit-list',
        handler({ body }) {
            const list = filterProducts({ ...body, modelVersion: 2 })
            return ok(paginate(list.map(p => ({ ...p })), body))
        },
    },
    {
        method: 'GET',
        path: '/thingModelV4/product/tsl',
        handler({ query }) {
            const product = findProduct(query.productId)
            if (!product) return fail('产品不存在')
            const capabilities = getV4CapabilityList(product)
            return ok({
                productId: product.productId,
                productName: product.productName,
                capabilities: capabilities.map(c => ({ ...c })),
            })
        },
    },

    // ======================= V4 物模型：能力模块 =======================
    {
        method: 'GET',
        path: '/thingModelV4/module/list',
        handler({ query }) {
            const list = v4Modules
                .filter(m => {
                    if (query.sourceType !== undefined && query.sourceType !== '' && Number(m.sourceType) !== Number(query.sourceType)) return false
                    if (query.companyId && String(query.companyId) !== '0' && String(m.companyId) !== String(query.companyId)) return false
                    return true
                })
                .map(m => ({
                    ...m,
                    capabilityCount: v4AllCapabilities().filter(c => Number(c.moduleId) === Number(m.id)).length,
                }))
            return ok({ list })
        },
    },
    {
        method: 'POST',
        path: '/thingModelV4/module/add',
        handler({ body }) {
            const record = {
                id: ++v4ModuleSeed,
                companyId: String(body?.companyId ?? '0'),
                sourceType: Number(body?.sourceType) || 1,
                name: body?.name || '未命名模块',
                identifier: body?.identifier || `Module${v4ModuleSeed}`,
                descr: body?.descr || '',
            }
            v4Modules.push(record)
            return ok(record)
        },
    },
    {
        method: 'POST',
        path: '/thingModelV4/module/update',
        handler({ body }) {
            const module = v4Modules.find(m => Number(m.id) === Number(body?.id))
            if (!module) return fail('模块不存在')
            Object.assign(module, {
                name: body?.name ?? module.name,
                identifier: body?.identifier ?? module.identifier,
                descr: body?.descr ?? module.descr,
            })
            return ok(null)
        },
    },
    {
        method: 'DELETE',
        path: '/thingModelV4/module/delete',
        handler({ query }) {
            const index = v4Modules.findIndex(m => Number(m.id) === Number(query.id))
            if (index < 0) return fail('模块不存在')
            v4Modules.splice(index, 1)
            return ok(null)
        },
    },

    // ======================= V4 物模型：能力项 =======================
    {
        method: 'POST',
        path: '/thingModelV4/capability/list',
        handler({ body }) {
            const keyword = String(body?.keyword || '')
            const moduleId = Number(body?.moduleId) || 0
            const capabilityType = Number(body?.capabilityType) || 0
            const list = v4AllCapabilities()
                .filter(c => {
                    if (body?.sourceType !== undefined && body?.sourceType !== '' && body?.sourceType !== null && Number(c.sourceType) !== Number(body.sourceType)) return false
                    if (body?.companyId && String(body.companyId) !== '0' && String(c.companyId) !== String(body.companyId)) return false
                    if (moduleId && Number(c.moduleId) !== moduleId) return false
                    if (capabilityType && Number(c.capabilityType) !== capabilityType) return false
                    if (keyword && !includesText(c.capabilityName, keyword) && !includesText(c.identifier, keyword)) return false
                    return true
                })
                .map(c => normalizeV4CapabilityItem({ ...c }))
            const page = Number(body?.page) || 1
            const pageSize = Number(body?.pageSize) || 20
            const start = (page - 1) * pageSize
            return ok({
                list: list.slice(start, start + pageSize),
                total: list.length,
                page: { totalCount: list.length, page, pageSize },
            })
        },
    },
    {
        method: 'POST',
        path: '/thingModelV4/capability/add',
        handler({ body }) {
            const record = {
                id: ++v4CapabilitySeed,
                companyId: String(body?.companyId ?? '0'),
                sourceType: Number(body?.sourceType) || 1,
                moduleId: Number(body?.moduleId) || 1,
                moduleName: getV4ModuleName(body?.moduleId),
                moduleIdentifier: getV4ModuleIdentifier(body?.moduleId),
                capabilitySource: Number(body?.sourceType) === 2 ? 2 : 1,
                capabilityId: 0,
                capabilityName: body?.capabilityName || '未命名能力项',
                identifier: body?.identifier || `capability_${v4CapabilitySeed}`,
                capabilityType: Number(body?.capabilityType) || 1,
                params: typeof body?.params === 'string' ? body.params : JSON.stringify(body?.params || { params: [] }),
                descr: body?.descr || '',
                sort: 0,
                updatedAt: nowSec(),
            }
            if (Number(record.sourceType) === 2) {
                v4CustomCapabilities.push(record)
            } else {
                v4CapabilityCatalog.push(record)
            }
            return ok(record)
        },
    },
    {
        method: 'POST',
        path: '/thingModelV4/capability/update',
        handler({ body }) {
            const target = v4AllCapabilities().find(c => Number(c.id) === Number(body?.id))
            if (!target) return fail('能力项不存在')
            Object.assign(target, {
                moduleId: body?.moduleId !== undefined ? Number(body.moduleId) : target.moduleId,
                capabilityName: body?.capabilityName ?? target.capabilityName,
                identifier: body?.identifier ?? target.identifier,
                capabilityType: body?.capabilityType !== undefined ? Number(body.capabilityType) : target.capabilityType,
                params: body?.params !== undefined ? (typeof body.params === 'string' ? body.params : JSON.stringify(body.params)) : target.params,
                descr: body?.descr ?? target.descr,
                updatedAt: nowSec(),
            })
            target.moduleName = getV4ModuleName(target.moduleId)
            target.moduleIdentifier = getV4ModuleIdentifier(target.moduleId)
            target.paramCount = countCapabilityParams(target)
            return ok(null)
        },
    },
    {
        method: 'DELETE',
        path: '/thingModelV4/capability/delete',
        handler({ query }) {
            for (const store of [v4CapabilityCatalog, v4CustomCapabilities]) {
                const index = store.findIndex(c => Number(c.id) === Number(query.id))
                if (index >= 0) {
                    store.splice(index, 1)
                    break
                }
            }
            for (const [categoryId, ids] of v4CategoryCapabilityMap.entries()) {
                v4CategoryCapabilityMap.set(categoryId, ids.filter(id => Number(id) !== Number(query.id)))
            }
            return ok(null)
        },
    },

    // ======================= V4 物模型：类目 CRUD =======================
    {
        method: 'POST',
        path: '/thingModelV4/category/add',
        handler({ body }) {
            const parent = findV4CategoryParent(body?.parentId)
            if (body?.parentId && !parent) return fail('父级类目不存在')
            const node = mkV4Category({
                id: ++v4CategoryIdSeed,
                parentId: parent ? parent.id : null,
                name: body?.name || '未命名类目',
                identifier: body?.identifier || `Category${v4CategoryIdSeed}`,
                descr: body?.descr || '',
                capabilityCount: 0,
                appConfigCount: 0,
                productConfigCount: 0,
                serviceCount: 0,
                sort: Number(body?.sort) || 0,
                children: [],
            })
            if (parent) {
                if (!parent.children) parent.children = []
                parent.children.push(node)
            } else {
                v4CategoryTree.push(node)
            }
            return ok(node)
        },
    },
    {
        method: 'POST',
        path: '/thingModelV4/category/update',
        handler({ body }) {
            const node = findV4Category(body?.id)
            if (!node) return fail('类目不存在')
            // 调整父级
            if (body?.parentId !== undefined && Number(body.parentId || 0) !== Number(node.parentId || 0)) {
                removeV4CategoryNode(node.id)
                const parent = findV4Category(body.parentId)
                node.parentId = parent ? parent.id : null
                if (parent) {
                    if (!parent.children) parent.children = []
                    parent.children.push(node)
                } else {
                    v4CategoryTree.push(node)
                }
            }
            node.name = body?.name ?? node.name
            node.identifier = body?.identifier ?? node.identifier
            node.descr = body?.descr ?? node.descr
            if (body?.sort !== undefined) node.sort = Number(body.sort) || 0
            return ok(null)
        },
    },
    {
        method: 'DELETE',
        path: '/thingModelV4/category/delete',
        handler({ query }) {
            const node = findV4Category(query.id)
            if (!node) return fail('类目不存在')
            if (node.children?.length) return fail('该类目下存在子类目，请先删除子类目')
            removeV4CategoryNode(node.id)
            v4CategoryCapabilityMap.delete(Number(query.id))
            v4CategoryServiceMap.delete(Number(query.id))
            return ok(null)
        },
    },

    // ======================= V4 物模型：类目能力 =======================
    {
        method: 'GET',
        path: '/thingModelV4/category/capabilities',
        handler({ query }) {
            const categoryId = Number(query.categoryId) || 0
            const moduleId = Number(query.moduleId) || 0
            const capabilityType = Number(query.capabilityType) || 0
            const keyword = String(query.keyword || '')
            const list = getV4CategoryCapabilities(categoryId).filter(c => {
                if (moduleId && Number(c.moduleId) !== moduleId) return false
                if (capabilityType && Number(c.capabilityType) !== capabilityType) return false
                if (keyword && !includesText(c.capabilityName, keyword) && !includesText(c.identifier, keyword)) return false
                return true
            })
            const modules = groupCapabilitiesByModule(list)
            return ok({
                modules,
                totalCount: list.length,
                paramCount: list.reduce((sum, c) => sum + countCapabilityParams(c), 0),
            })
        },
    },
    {
        method: 'GET',
        path: '/thingModelV4/category/available-capabilities',
        handler({ query }) {
            const categoryId = Number(query.categoryId) || 0
            const existing = new Set((v4CategoryCapabilityMap.get(categoryId) || []).map(Number))
            const list = v4CapabilityCatalog
                .filter(c => !existing.has(Number(c.id)))
                .map(c => normalizeV4CapabilityItem({ ...c }))
            return ok({ modules: groupCapabilitiesByModule(list) })
        },
    },
    {
        method: 'POST',
        path: '/thingModelV4/category/capabilities/import',
        handler({ body }) {
            const categoryId = Number(body?.categoryId) || 0
            const existing = v4CategoryCapabilityMap.get(categoryId) || []
            const ids = Array.isArray(body?.capabilityIds) ? body.capabilityIds.map(Number) : []
            const merged = [...existing]
            let importedCount = 0
            for (const id of ids) {
                if (!v4AllCapabilities().some(c => Number(c.id) === id)) continue
                if (merged.includes(id)) continue
                merged.push(id)
                importedCount++
            }
            v4CategoryCapabilityMap.set(categoryId, merged)
            return ok({ importedCount })
        },
    },
    {
        method: 'DELETE',
        path: '/thingModelV4/category/capabilities',
        handler({ query }) {
            const categoryId = Number(query.categoryId) || 0
            const existing = v4CategoryCapabilityMap.get(categoryId) || []
            v4CategoryCapabilityMap.set(categoryId, existing.filter(id => Number(id) !== Number(query.capabilityId)))
            return ok(null)
        },
    },
    {
        method: 'POST',
        path: '/thingModelV4/category/capabilities/param',
        handler({ body }) {
            const target = v4AllCapabilities().find(c => Number(c.id) === Number(body?.capabilityId))
            if (!target) return fail('能力项不存在')
            target.params = typeof body?.params === 'string' ? body.params : JSON.stringify(body?.params || { params: [] })
            target.paramCount = countCapabilityParams(target)
            return ok(null)
        },
    },
    {
        method: 'DELETE',
        path: '/thingModelV4/category/capabilities/param',
        handler({ query }) {
            const target = v4AllCapabilities().find(c => Number(c.id) === Number(query.capabilityId))
            if (!target) return fail('能力项不存在')
            try {
                const parsed = JSON.parse(target.params || '{}')
                const list = Array.isArray(parsed) ? parsed : (parsed.params || [])
                const next = list.filter(p => p?.key !== query.paramIdentifier)
                target.params = JSON.stringify({ params: next })
                target.paramCount = next.length
            } catch { /* ignore */ }
            return ok(null)
        },
    },

    // ======================= V4 物模型：类目配置 / 服务 =======================
    {
        method: 'GET',
        path: '/thingModelV4/category/app-config',
        handler({ query }) {
            const categoryId = Number(query.categoryId) || 0
            const node = findV4Category(categoryId)
            if (!node) return fail('类目不存在')
            const saved = v4CategoryAppConfigStore.get(categoryId)
            if (saved?.ownConfig) {
                return ok({ ownConfig: true, inheritedFromName: '', config: saved.config })
            }
            const parent = node.parentId ? findV4Category(node.parentId) : null
            return ok({
                ownConfig: false,
                inheritedFromName: parent?.name || '',
                config: JSON.stringify(defaultV4AppConfig()),
            })
        },
    },
    {
        method: 'POST',
        path: '/thingModelV4/category/app-config/save',
        handler({ body }) {
            const categoryId = Number(body?.categoryId) || 0
            v4CategoryAppConfigStore.set(categoryId, {
                ownConfig: true,
                config: typeof body?.config === 'string' ? body.config : JSON.stringify(body?.config || {}),
            })
            return ok(null)
        },
    },
    {
        method: 'GET',
        path: '/thingModelV4/category/product-config',
        handler({ query }) {
            const categoryId = Number(query.categoryId) || 0
            const node = findV4Category(categoryId)
            if (!node) return fail('类目不存在')
            const saved = v4CategoryProductConfigStore.get(categoryId)
            return ok({
                ownConfig: Boolean(saved?.ownConfig),
                config: saved?.ownConfig ? saved.config : JSON.stringify(defaultV4ProductConfig()),
            })
        },
    },
    {
        method: 'POST',
        path: '/thingModelV4/category/product-config/save',
        handler({ body }) {
            const categoryId = Number(body?.categoryId) || 0
            v4CategoryProductConfigStore.set(categoryId, {
                ownConfig: true,
                config: typeof body?.config === 'string' ? body.config : JSON.stringify(body?.config || {}),
            })
            return ok(null)
        },
    },
    {
        method: 'GET',
        path: '/thingModelV4/category/services',
        handler({ query }) {
            return ok({ list: getV4CategoryServices(query.categoryId) })
        },
    },
    {
        method: 'GET',
        path: '/thingModelV4/category/services/available',
        handler({ query }) {
            const categoryId = Number(query.categoryId || query.id) || 0
            const existing = new Set(getV4CategoryServices(categoryId).map(s => Number(s.serviceId)))
            const list = v4CategoryServicePool
                .filter(s => !existing.has(Number(s.serviceId)))
                .map(s => ({ ...s }))
            return ok({ list })
        },
    },
    {
        method: 'POST',
        path: '/thingModelV4/category/services/import',
        handler({ body }) {
            const categoryId = Number(body?.categoryId) || 0
            const current = v4CategoryServiceMap.get(categoryId) || []
            const existing = new Set(current.map(s => Number(s.serviceId)))
            const ids = Array.isArray(body?.serviceIds) ? body.serviceIds.map(Number) : []
            let importedCount = 0
            let skippedCount = 0
            const failedIds = []
            const next = [...current]
            for (const id of ids) {
                const poolItem = v4CategoryServicePool.find(s => Number(s.serviceId) === id)
                if (!poolItem) { failedIds.push(id); continue }
                if (existing.has(id)) { skippedCount++; continue }
                next.push({ ...poolItem, enabled: true })
                existing.add(id)
                importedCount++
            }
            v4CategoryServiceMap.set(categoryId, next)
            return ok({ importedCount, skippedCount, failedIds })
        },
    },
    {
        method: 'POST',
        path: '/thingModelV4/category/services/toggle',
        handler({ body }) {
            const categoryId = Number(body?.categoryId) || 0
            const list = v4CategoryServiceMap.get(categoryId) || []
            const target = list.find(s => Number(s.serviceId) === Number(body?.serviceId))
            if (target) target.enabled = Boolean(body?.enabled)
            return ok(null)
        },
    },
    {
        method: 'DELETE',
        path: '/thingModelV4/category/services',
        handler({ query }) {
            const categoryId = Number(query.categoryId) || 0
            const list = v4CategoryServiceMap.get(categoryId) || []
            v4CategoryServiceMap.set(categoryId, list.filter(s => Number(s.serviceId) !== Number(query.serviceId)))
            return ok(null)
        },
    },

    // ======================= 旧版物模型：模块 / 能力 / 类目能力 =======================
    {
        method: 'GET',
        path: '/iot/module/all',
        handler({ query }) {
            const list = oldModules
                .filter(m => {
                    if (query.sourceType !== undefined && query.sourceType !== '' && Number(m.sourceType) !== Number(query.sourceType)) return false
                    if (query.companyId && String(query.companyId) !== '0' && String(m.companyId) !== String(query.companyId)) return false
                    return true
                })
                .map(m => ({ ...m }))
            return ok(list)
        },
    },
    {
        method: 'GET',
        path: '/iot/module/list',
        handler({ query }) {
            const list = oldModules
                .filter(m => {
                    if (query.sourceType !== undefined && query.sourceType !== '' && Number(m.sourceType) !== Number(query.sourceType)) return false
                    if (query.companyId && String(query.companyId) !== '0' && String(m.companyId) !== String(query.companyId)) return false
                    return true
                })
                .map(m => ({ ...m, moduleId: m.id, moduleName: m.name }))
            return ok(list)
        },
    },
    {
        method: 'POST',
        path: '/iot/module/add',
        handler({ body }) {
            const record = {
                id: ++v1ModuleSeed,
                companyId: String(body?.companyId ?? '0'),
                sourceType: Number(body?.sourceType) || 1,
                name: body?.name || '未命名模块',
                identifier: body?.identifier || `Module${v1ModuleSeed}`,
                descr: body?.descr || '',
            }
            oldModules.push(record)
            return ok(record)
        },
    },
    {
        method: 'POST',
        path: '/iot/module/update',
        handler({ body }) {
            const module = findOldModule(body?.id)
            if (!module) return fail('模块不存在')
            Object.assign(module, {
                name: body?.name ?? module.name,
                identifier: body?.identifier ?? module.identifier,
                descr: body?.descr ?? module.descr,
            })
            return ok(null)
        },
    },
    {
        method: 'DELETE',
        path: '/iot/module/delete',
        handler({ query }) {
            const index = oldModules.findIndex(m => Number(m.id) === Number(query.id))
            if (index < 0) return fail('模块不存在')
            oldModules.splice(index, 1)
            return ok(null)
        },
    },
    {
        method: 'POST',
        path: '/iot/capability/list',
        handler({ body }) {
            const sourceType = Number(body?.sourceType) || 1
            const scheme = body?.capabilityScheme !== undefined && body?.capabilityScheme !== '' ? Number(body.capabilityScheme) : 0
            const moduleId = Number(body?.moduleId) || 0
            const keyword = String(body?.keyword || '')
            const categoryId = Number(body?.categoryId) || 0
            const categoryIds = body?.categoryId ? new Set(getOldCategoryCapIds(categoryId).map(Number)) : null
            const list = (sourceType === 2 ? oldCustomCapabilities : oldStandardCapabilities)
                .filter(c => {
                    if (scheme && Number(c.capabilityScheme) !== scheme) return false
                    if (moduleId && Number(c.moduleId) !== moduleId) return false
                    if (categoryIds && !categoryIds.has(Number(c.id))) return false
                    if (keyword && !includesText(c.capabilityName, keyword) && !includesText(c.identifier, keyword)) return false
                    if (body?.companyId && String(body.companyId) !== '0' && String(c.companyId) !== String(body.companyId)) return false
                    return true
                })
                .map(c => ({ ...c }))
            const page = Number(body?.page) || 1
            const pageSize = Number(body?.pageSize) || 10
            const start = (page - 1) * pageSize
            return ok({
                list: list.slice(start, start + pageSize),
                total: list.length,
                page: { totalCount: list.length, page, pageSize },
            })
        },
    },
    {
        method: 'POST',
        path: '/iot/capability/add',
        handler({ body }) {
            const sourceType = Number(body?.sourceType) || 1
            let capabilityJson = typeof body?.capabilityJson === 'string' ? body.capabilityJson : JSON.stringify(body?.capabilityJson || {})
            try {
                const parsed = JSON.parse(capabilityJson)
                body.capabilityName = body?.capabilityName || parsed.Name || '未命名能力'
                body.identifier = body?.identifier || parsed.Identifier || `capability_${oldCapabilitySeed + 1}`
            } catch { /* ignore */ }
            const record = {
                id: sourceType === 2 ? ++oldCapabilitySeed : ++oldCapabilitySeed,
                companyId: String(body?.companyId ?? '0'),
                sourceType,
                capabilityScheme: Number(body?.capabilityScheme) || 1,
                moduleId: Number(body?.moduleId) || 0,
                capabilityType: Number(body?.capabilityType) || 1,
                capabilityName: body?.capabilityName || '未命名能力',
                identifier: body?.identifier || `capability_${oldCapabilitySeed}`,
                capabilityJson,
                descr: body?.descr || '',
            }
            if (sourceType === 2) oldCustomCapabilities.push(record)
            else oldStandardCapabilities.push(record)
            return ok(record)
        },
    },
    {
        method: 'POST',
        path: '/iot/capability/update',
        handler({ body }) {
            const target = oldCapabilityById(body?.id)
            if (!target) return fail('能力项不存在')
            Object.assign(target, {
                moduleId: body?.moduleId !== undefined ? Number(body.moduleId) : target.moduleId,
                capabilityType: body?.capabilityType !== undefined ? Number(body.capabilityType) : target.capabilityType,
                capabilityName: body?.capabilityName ?? target.capabilityName,
                identifier: body?.identifier ?? target.identifier,
                capabilityJson: body?.capabilityJson !== undefined
                    ? (typeof body.capabilityJson === 'string' ? body.capabilityJson : JSON.stringify(body.capabilityJson))
                    : target.capabilityJson,
                descr: body?.descr ?? target.descr,
            })
            return ok(null)
        },
    },
    {
        method: 'DELETE',
        path: '/iot/capability/delete',
        handler({ query }) {
            for (const store of [oldStandardCapabilities, oldCustomCapabilities]) {
                const index = store.findIndex(c => Number(c.id) === Number(query.id))
                if (index >= 0) {
                    store.splice(index, 1)
                    break
                }
            }
            for (const [categoryId, ids] of oldCategoryCapabilityMap.entries()) {
                oldCategoryCapabilityMap.set(categoryId, ids.filter(id => Number(id) !== Number(query.id)))
            }
            return ok(null)
        },
    },
    {
        method: 'POST',
        path: '/iot/category/capabilities',
        handler({ body }) {
            const target = oldCapabilityById(body?.id ?? body?.capabilityId)
            if (!target) return fail('能力项不存在')
            Object.assign(target, {
                capabilityType: body?.capabilityType !== undefined ? Number(body.capabilityType) : target.capabilityType,
                capabilityJson: body?.capabilityJson !== undefined
                    ? (typeof body.capabilityJson === 'string' ? body.capabilityJson : JSON.stringify(body.capabilityJson))
                    : target.capabilityJson,
                moduleId: body?.moduleId !== undefined ? Number(body.moduleId) : target.moduleId,
                descr: body?.descr ?? target.descr,
            })
            try {
                const parsed = JSON.parse(target.capabilityJson || '{}')
                if (parsed.Name) target.capabilityName = parsed.Name
                if (parsed.Identifier) target.identifier = parsed.Identifier
            } catch { /* ignore */ }
            return ok(null)
        },
    },
    {
        method: 'GET',
        path: '/iot/category/capabilities',
        handler({ query }) {
            const categoryId = Number(query.id ?? query.categoryId) || 0
            const sourceType = Number(query.sourceType) || 1
            const ids = getOldCategoryCapIds(categoryId)
            const list = ids
                .map(id => oldCapabilityById(id))
                .filter(c => c && Number(c.sourceType) === sourceType)
                .map(c => ({ ...c }))
            return ok({
                modules: groupOldCapabilitiesByModule(list),
                totalCount: list.length,
            })
        },
    },
    {
        method: 'GET',
        path: '/iot/category/available-capabilities',
        handler({ query }) {
            const categoryId = Number(query.id ?? query.categoryId) || 0
            const sourceType = Number(query.sourceType) || 1
            const keyword = String(query.keyword || '')
            const existing = new Set(getOldCategoryCapIds(categoryId).map(Number))
            const pool = sourceType === 2 ? oldCustomCapabilities : oldStandardCapabilities
            const list = pool
                .filter(c => !existing.has(Number(c.id)))
                .filter(c => !keyword || includesText(c.capabilityName, keyword) || includesText(c.identifier, keyword))
                .map(c => ({ ...c }))
            return ok({ modules: groupOldCapabilitiesByModule(list) })
        },
    },
    {
        method: 'POST',
        path: '/iot/category/capabilities/import',
        handler({ body }) {
            const categoryId = Number(body?.id ?? body?.categoryId) || 0
            const ids = Array.isArray(body?.capabilityIds) ? body.capabilityIds.map(Number) : []
            const merged = [...getOldCategoryCapIds(categoryId)]
            let importedCount = 0
            for (const capId of ids) {
                if (!oldCapabilityById(capId)) continue
                if (merged.includes(capId)) continue
                merged.push(capId)
                importedCount++
            }
            oldCategoryCapabilityMap.set(categoryId, merged)
            return ok({ importedCount })
        },
    },
    {
        method: 'DELETE',
        path: '/iot/category/capabilities',
        handler({ query }) {
            const categoryId = Number(query.id ?? query.categoryId) || 0
            const capId = Number(query.capId ?? query.capabilityId)
            const existing = getOldCategoryCapIds(categoryId)
            oldCategoryCapabilityMap.set(categoryId, existing.filter(id => Number(id) !== capId))
            return ok(null)
        },
    },
]
