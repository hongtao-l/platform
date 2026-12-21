import { describe, it, expect } from 'vitest'
import { WORKSPACE_NODES, buildWorkspaceLoginUrl } from '../workspaceNodes.js'

describe('workspaceNodes', () => {
  it('固定返回 4 个域节点', () => {
    expect(WORKSPACE_NODES.map((n) => n.regionCode)).toEqual(['cn', 'th', 'de', 'us'])
    expect(WORKSPACE_NODES.map((n) => n.url)).toEqual([
      'https://serviceagent-node-cn.smartcloudcon.com',
      'https://serviceagent-node-th.smartcloudcon.com',
      'https://serviceagent-node-de.smartcloudcon.com',
      'https://serviceagent-node-us.smartcloudcon.com',
    ])
  })

  it('拼出对应节点登录页地址', () => {
    expect(buildWorkspaceLoginUrl('cn')).toBe('https://serviceagent-node-cn.smartcloudcon.com/login')
    expect(buildWorkspaceLoginUrl('th')).toBe('https://serviceagent-node-th.smartcloudcon.com/login')
    expect(buildWorkspaceLoginUrl('de')).toBe('https://serviceagent-node-de.smartcloudcon.com/login')
    expect(buildWorkspaceLoginUrl('us')).toBe('https://serviceagent-node-us.smartcloudcon.com/login')
  })

  it('未知 regionCode 返回空字符串', () => {
    expect(buildWorkspaceLoginUrl('jp')).toBe('')
    expect(buildWorkspaceLoginUrl('')).toBe('')
  })
})
