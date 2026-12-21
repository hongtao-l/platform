import { request } from '@/utils/request.js'

// 坐席
export function createSeat(data) {
  return request.Post('/cs/seat/create', data, { meta: {} })
}
export function getSeatDetail(seatId) {
  return request.Post('/cs/seat/detail', { seatId }, { meta: {} })
}
export function updateSeat(data) {
  return request.Post('/cs/seat/update', data, { meta: {} })
}
export function deleteSeat(seatId) {
  return request.Post('/cs/seat/delete', { seatId }, { meta: {} })
}
export function getSeatSchedule(seatId) {
  return request.Post('/cs/seat/schedule/get', { seatId }, { meta: {} })
}
export function saveSeatSchedule(data) {
  return request.Post('/cs/seat/schedule/save', data, { meta: {} })
}
export function getSeatOnlineLogs(seatId, page = 1, pageSize = 20) {
  return request.Post('/cs/seat/onlineLog/list', { seatId, page, pageSize }, { meta: {} })
}

// 技能/区域标签
export function createSkillTag(name, description) {
  return request.Post('/cs/skillTag/create', { name, description }, { meta: {} })
}
export function deleteSkillTag(id) {
  return request.Post('/cs/skillTag/delete', { id }, { meta: {} })
}
export function getRegionTags(keyword) {
  return request.Post('/cs/regionTag/list', { keyword }, { meta: {} })
}
export function createRegionTag(name, description) {
  return request.Post('/cs/regionTag/create', { name, description }, { meta: {} })
}
export function deleteRegionTag(id) {
  return request.Post('/cs/regionTag/delete', { id }, { meta: {} })
}

// 客服组
export function getSeatGroups(data) {
  return request.Post('/cs/seatGroup/list', data, { meta: {} })
}
export function getSeatGroupDetail(id) {
  return request.Post('/cs/seatGroup/detail', { id }, { meta: {} })
}
export function createSeatGroup(data) {
  return request.Post('/cs/seatGroup/create', data, { meta: {} })
}
export function updateSeatGroup(data) {
  return request.Post('/cs/seatGroup/update', data, { meta: {} })
}
export function setSeatGroupDefault(id) {
  return request.Post('/cs/seatGroup/setDefault', { id }, { meta: {} })
}
export function deleteSeatGroup(id) {
  return request.Post('/cs/seatGroup/delete', { id }, { meta: {} })
}
export function addSeatGroupMembers(groupId, seatIds) {
  return request.Post('/cs/seatGroup/members/add', { groupId, seatIds }, { meta: {} })
}
export function removeSeatGroupMember(groupId, seatId) {
  return request.Post('/cs/seatGroup/members/remove', { groupId, seatId }, { meta: {} })
}

// 会话标签
export function getSessionTags(keyword) {
  return request.Post('/cs/sessionTag/list', { keyword }, { meta: {} })
}
export function createSessionTag(data) {
  return request.Post('/cs/sessionTag/create', data, { meta: {} })
}
export function updateSessionTag(data) {
  return request.Post('/cs/sessionTag/update', data, { meta: {} })
}
export function deleteSessionTag(id) {
  return request.Post('/cs/sessionTag/delete', { id }, { meta: {} })
}
export function getSessionTagStats(startTime, endTime) {
  return request.Post('/cs/sessionTag/stats', { startTime, endTime }, { meta: {} })
}

// 员工账号
export function getStaffList(data) {
  return request.Post('/cs/staff/list', data, { meta: {} })
}
export function createStaff(data) {
  return request.Post('/cs/staff/create', data, { meta: {} })
}
export function updateStaff(data) {
  return request.Post('/cs/staff/update', data, { meta: {} })
}
export function deleteStaff(userId) {
  return request.Post('/cs/staff/delete', { userId }, { meta: {} })
}
export function resetStaffPassword(userId, newPassword) {
  return request.Post('/cs/staff/resetPassword', { userId, newPassword }, { meta: {} })
}
export function getStaffSchedule(userId) {
  return request.Post('/cs/staff/schedule/get', { userId }, { meta: {} })
}
export function saveStaffSchedule(data) {
  return request.Post('/cs/staff/schedule/save', data, { meta: {} })
}
