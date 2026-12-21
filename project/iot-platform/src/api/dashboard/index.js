import { request } from '@/utils/request'

export function getDashboard() {
  return request.Get('/dashboard', {
    meta: { server: 'Go' }
  })
}
