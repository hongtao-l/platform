// 客服工作台域节点（与 ServiceAgent 原版登录页节点选择器一致）
export const WORKSPACE_NODES = [
  { regionCode: 'cn', name: '国内节点', url: 'https://serviceagent-node-cn.smartcloudcon.com' },
  { regionCode: 'th', name: '亚太节点', url: 'https://serviceagent-node-th.smartcloudcon.com' },
  { regionCode: 'de', name: '欧洲节点', url: 'https://serviceagent-node-de.smartcloudcon.com' },
  { regionCode: 'us', name: '北美节点', url: 'https://serviceagent-node-us.smartcloudcon.com' },
]

// 生成节点登录页地址
export function buildWorkspaceLoginUrl(regionCode) {
  const node = WORKSPACE_NODES.find((n) => n.regionCode === regionCode)
  if (!node) return ''
  return `${node.url.replace(/\/$/, '')}/login`
}
