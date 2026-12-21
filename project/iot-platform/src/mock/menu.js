// 根据本地路由定义反向生成侧边栏菜单树（线上菜单由后端 /menu/list 下发，无后端时本地拼装）
// 后端菜单字段契约：{ id, menuName, menuType: 1目录/2菜单, perms, path, icon, isVisible, children }
// 叶子菜单 perms 必须与路由 meta.key 一致，createAccountRouter 才能通过 getRoute(perms) 注册路由
import { manageRouters } from '@/router/manage.js'
import { userRouters } from '@/router/company.js'
import { publicRouters } from '@/router/publiceMenu.js'
import { thingModelV4Routers } from '@/router/thingModelV4.js'
import { dashboardRouters } from '@/router/dashboard.js'

// 分组配置：按顺序匹配路由 path 前缀，归入对应一级目录
const GROUPS = [
    {
        name: '首页',
        icon: 'i-ant-design:home-outlined',
        prefixes: ['/dashboard'],
    },
    {
        name: '产品管理',
        icon: 'i-ant-design:appstore-outlined',
        prefixes: ['/product', '/product-v4', '/thing-model', '/thing-model-v4'],
    },
    {
        name: '设备管理',
        icon: 'i-ant-design:video-camera-outlined',
        prefixes: ['/device', '/firmware', '/module-change', '/dispatch', '/4g', '/compile', '/traffic'],
    },
    {
        name: '应用管理',
        icon: 'i-ant-design:mobile-outlined',
        prefixes: ['/applicationService', '/app'],
    },
    {
        name: '验证码管理',
        icon: 'i-ant-design:safety-certificate-outlined',
        prefixes: ['/verification'],
    },
    {
        name: '套餐与订单',
        icon: 'i-ant-design:shopping-outlined',
        prefixes: ['/package', '/order'],
    },
    {
        name: '运营管理',
        icon: 'i-ant-design:fund-outlined',
        prefixes: ['/operation', '/ad', '/abtest'],
    },
    {
        name: '财务管理',
        icon: 'i-ant-design:account-book-outlined',
        prefixes: ['/finance', '/cost', '/share', '/ent-data', '/distribution'],
    },
    {
        name: '生产管理',
        icon: 'i-ant-design:build-outlined',
        prefixes: ['/production'],
    },
    {
        name: '智能体',
        icon: 'i-ant-design:robot-outlined',
        prefixes: ['/agent'],
    },
    {
        name: '算法物模型',
        icon: 'i-ant-design:deployment-unit-outlined',
        prefixes: ['/algorithm', '/iot'],
    },
    {
        name: '客服中心',
        icon: 'i-ant-design:customer-service-outlined',
        prefixes: ['/customer', '/cs'],
    },
    {
        name: '企业与系统',
        icon: 'i-ant-design:setting-outlined',
        prefixes: ['/company', '/insideAccount', '/insideRole', '/companyRole', '/companyAdmin', '/root', '/user', '/authentication', '/audit-log', '/announcement', '/release-notes'],
    },
]

const EXTRA_MENU_ITEMS = [
    // 本地独有功能（线上 front/ 没有，由本地原型迁移而来）
    { roles: ['platform'], menuName: 'A/B Test', perms: 'abtest:list', path: '/abtest' },
    // 隐藏路由：不展示在菜单，但需要通过菜单树注册路由
    { roles: ['platform'], menuName: '实验数据看板', perms: 'abtest:detail', path: '/abtest/:id', isVisible: 1 },
    { roles: ['platform'], menuName: 'Agent 工厂', perms: 'agent:workflow', path: '/agent/workflow' },
    { roles: ['platform'], menuName: '工作流配置', perms: 'agent:workflow:editor', path: '/agent/workflow/:id', isVisible: 1 },
    // 应用配置（平台端隐藏路由：应用列表「配置」按钮跳转目标）
    { roles: ['platform'], menuName: '应用配置', perms: 'applicationService:config', path: '/applicationService/config', isVisible: 1 },
    // 验证码管理（平台端：通道/默认规则/发送记录；企业端：企业通道/发送记录）
    // 验证码管理：默认规则改为通道管理页内按钮触达，发送记录暂不开放
    { roles: ['platform'], menuName: '验证码通道', perms: 'verification:channel', path: '/verification/channel' },
    { roles: ['enterprise'], menuName: '企业通道', perms: 'verification:channel', path: '/verification/channel' },
]

let seed = 1
function nextId() {
    return seed++
}

function routeTitle(route) {
    return route.meta?.title || route.meta?.menuName || route.path
}

function collectLeaves(routes, seen) {
    const leaves = []
    for (const route of routes || []) {
        if (!route || !route.path) continue
        const key = route.meta?.key
        // 动态详情页（带 :param）、隐藏路由、无 key 的路由不进菜单
        if (!key || route.meta?.hidden || route.meta?.isVisible === 1 || route.path.includes(':')) continue
        // 同一路径（如 /product、/applicationService/manage）可能同时出现在多个数组，去重
        if (seen.has(route.path) || seen.has(key)) continue
        seen.add(route.path)
        seen.add(key)
        leaves.push({
            id: nextId(),
            menuName: routeTitle(route),
            menuType: 2,
            perms: key,
            path: route.path.startsWith('/') ? route.path : `/${route.path}`,
            icon: '',
            isVisible: 0,
            children: [],
        })
    }
    return leaves
}

function buildGroupTree(leaves) {
    const groups = new Map()
    for (const leaf of leaves) {
        const group = GROUPS.find(g => g.prefixes.some(p => leaf.path === p || leaf.path.startsWith(`${p}/`)))
        const groupName = group ? group.name : '其他'
        if (!groups.has(groupName)) {
            groups.set(groupName, {
                id: nextId(),
                menuName: groupName,
                menuType: 1,
                perms: '',
                path: '',
                icon: group?.icon || 'i-ant-design:unordered-list-outlined',
                isVisible: 0,
                children: [],
            })
        }
        groups.get(groupName).children.push(leaf)
    }
    // 按 GROUPS 顺序输出，未匹配的「其他」放最后
    const order = [...GROUPS.map(g => g.name), '其他']
    return order.filter(name => groups.has(name)).map(name => groups.get(name))
}

export function buildMenuTree({ platform = true } = {}) {
    seed = 1
    // 平台管理员：平台专属 manageRouters + 公共路由；企业用户：userRouters + 公共路由
    const base = platform ? [...manageRouters, ...publicRouters] : [...userRouters, ...publicRouters]
    const routes = [...dashboardRouters, ...thingModelV4Routers, ...base]
    const seen = new Set()
    const leaves = collectLeaves(routes, seen)

    // 追加扩展菜单（本地独有功能 + 验证码管理，按平台/企业角色区分）
    const role = platform ? 'platform' : 'enterprise'
    for (const extra of EXTRA_MENU_ITEMS) {
        if (!(extra.roles || ['platform']).includes(role)) continue
        if (seen.has(extra.path) || seen.has(extra.perms)) continue
        seen.add(extra.path)
        seen.add(extra.perms)
        leaves.push({
            id: nextId(),
            menuName: extra.menuName,
            menuType: 2,
            perms: extra.perms,
            path: extra.path,
            icon: '',
            isVisible: extra.isVisible || 0,
            children: [],
        })
    }

    return buildGroupTree(leaves)
}
