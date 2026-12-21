import { describe, it, expect } from 'vitest'
import { ANNOUNCEMENT_TAB, ANNOUNCEMENT_TABS, buildAnnouncementQuery } from '../helper.js'

describe('buildAnnouncementQuery', () => {
  it('「全部」标签不携带 unreadOnly', () => {
    expect(buildAnnouncementQuery({ tab: ANNOUNCEMENT_TAB.ALL, page: 1, pageSize: 5 }))
      .toEqual({ page: 1, pageSize: 5 })
  })

  it('「未读」标签追加 unreadOnly: true', () => {
    expect(buildAnnouncementQuery({ tab: ANNOUNCEMENT_TAB.UNREAD, page: 2, pageSize: 10 }))
      .toEqual({ page: 2, pageSize: 10, unreadOnly: true })
  })

  it('缺省 tab 为「全部」', () => {
    expect(buildAnnouncementQuery()).toEqual({ page: 1, pageSize: 5 })
    expect(buildAnnouncementQuery({})).toEqual({ page: 1, pageSize: 5 })
  })

  it('未知 tab 视为「全部」（不误加 unreadOnly）', () => {
    expect(buildAnnouncementQuery({ tab: 'xxx' })).toEqual({ page: 1, pageSize: 5 })
  })

  it('常量与标签项定义正确', () => {
    expect(ANNOUNCEMENT_TAB.ALL).toBe('all')
    expect(ANNOUNCEMENT_TAB.UNREAD).toBe('unread')
    expect(ANNOUNCEMENT_TABS.map(i => i.key)).toEqual(['all', 'unread'])
    expect(ANNOUNCEMENT_TABS.map(i => i.label)).toEqual(['全部', '未读'])
  })
})
