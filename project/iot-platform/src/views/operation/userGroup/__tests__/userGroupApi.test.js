import { describe, it, expect, vi, beforeEach } from 'vitest'

// alova 的方法签名是 Post(url, data, config)：第二个参数才是请求体。
// 这里锁住传参位置，避免再次写成 Post(url, { data }) 导致后端收到 {"data":{...}}
const { request } = vi.hoisted(() => ({
  request: {
    Get: vi.fn(() => Promise.resolve({ code: 0 })),
    Post: vi.fn(() => Promise.resolve({ code: 0 })),
    Put: vi.fn(() => Promise.resolve({ code: 0 })),
    Delete: vi.fn(() => Promise.resolve({ code: 0 })),
  },
}))

vi.mock('@/utils/request.js', () => ({ request }))

import { addUserSegment, updateUserSegment, deleteUserSegment } from '@/api/operation/userGroup.js'

const payload = { type: 4, name: '活动新客', code: 'act_spring', description: '', ruleType: 1 }

describe('userGroup api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('addUserSegment 把分群数据作为第二个参数（请求体）传入', async () => {
    await addUserSegment(payload)

    expect(request.Post).toHaveBeenCalledTimes(1)
    const [url, data] = request.Post.mock.calls[0]
    expect(url).toBe('/user/segment')
    expect(data).toBe(payload)
    expect(data).not.toHaveProperty('data')
  })

  it('updateUserSegment 把分群数据作为第二个参数（请求体）传入', async () => {
    const body = { id: 7, name: '活动新客', description: '', ruleType: 1 }
    await updateUserSegment(body)

    expect(request.Put).toHaveBeenCalledTimes(1)
    const [url, data] = request.Put.mock.calls[0]
    expect(url).toBe('/user/segment')
    expect(data).toBe(body)
    expect(data).not.toHaveProperty('data')
  })

  it('deleteUserSegment 只走路径参数，不误传请求体', async () => {
    await deleteUserSegment(7)

    expect(request.Delete).toHaveBeenCalledTimes(1)
    const [url, data] = request.Delete.mock.calls[0]
    expect(url).toBe('/user/segment/7')
    expect(data).toBeUndefined()
  })
})
