/**
 * legacy-login.js
 * 老平台登录逻辑集成模块（Vue3 + Pinia）
 * 依赖：pinia, vue-router, jsencrypt
 *
 * 所有状态通过 Pinia persist 持久化到 localStorage
 */

import { defineStore } from 'pinia'
import { ref, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { JSEncrypt } from 'jsencrypt'
import { request } from '@/utils/request.js'
import { useAppStore } from '@/stores/app.js'

// ============================================================
// 1. 动态 server 获取
// ============================================================

export function getLegacyServer() {
  try {
    const app = useAppStore()
    return app.isPlatform ? 'oldManagePlatform' : 'oldPlatform'
  } catch {
    return 'oldPlatform'
  }
}

// ============================================================
// 2. API 接口
// ============================================================

function loginApi(username, password, loginType) {
  const app = useAppStore();
  const accessType = app.isPlatform ? "ADMIN" : 'ENTERPRISE'
  return request.Post('/auth/login', { username, password, loginType, accessType }, {
    meta: {
      server: getLegacyServer(),
      notMessage: true,

    },
    headers: {},
  })
}

function getInfoApi() {
  return request.Get('/system/user/getInfo', {
    meta: {
      notMessage: true,
      server: getLegacyServer()
    },
  })
}

function logoutApi() {
  return request.Delete('/auth/logout', {
    meta: { notMessage: true, server: getLegacyServer() },
  })
}

function refreshTokenApi() {
  return request.Post('/auth/refresh', null, {
    meta: { notMessage: true, server: getLegacyServer() },
  })
}

// ============================================================
// 2. Token 管理（localStorage）
// ============================================================

export const getToken = () => {
  try {
    const stored = JSON.parse(localStorage.getItem('legacy-user') || '{}')
    return stored.token || ''
  } catch {
    return ''
  }
}

export const removeToken = () => {
  try {
    const stored = JSON.parse(localStorage.getItem('legacy-user') || '{}')
    stored.token = ''
    localStorage.setItem('legacy-user', JSON.stringify(stored))
  } catch { }
}

// ============================================================
// 3. RSA 加解密（记住密码用）
// ============================================================

const publicKey =
  'MFwwDQYJKoZIhvcNAQEBBQADSwAwSAJBAKoR8mX0rGKLqzcWmOzbfj64K8ZIgOdH\n' +
  'nzkXSOVOZbFu/TJhZ7rFAN+eaGkl3C4buccQd/EjEsj9ir7ijT7h96MCAwEAAQ=='

const privateKey =
  'MIIBVAIBADANBgkqhkiG9w0BAQEFAASCAT4wggE6AgEAAkEAqhHyZfSsYourNxaY\n' +
  '7Nt+PrgrxkiA50efORdI5U5lsW79MmFnusUA355oaSXcLhu5xxB38SMSyP2KvuKN\n' +
  'PuH3owIDAQABAkAfoiLyL+Z4lf4Myxk6xUDgLaWGximj20CUf+5BKKnlrK+Ed8gA\n' +
  'kM0HqoTt2UZwA5E2MzS4EI2gjfQhz5X28uqxAiEA3wNFxfrCZlSZHb0gn2zDpWow\n' +
  'cSxQAgiCstxGUoOqlW8CIQDDOerGKH5OmCJ4Z21v+F25WaHYPxCFMvwxpcw99Ecv\n' +
  'DQIgIdhDTIqD2jfYjPTY8Jj3EDGPbH2HHuffvflECt3Ek60CIQCFRlCkHpi7hthh\n' +
  'YhovyloRYsM+IS9h/0BzlEAuO0ktMQIgSPT3aFAgJYwKpqRYKlLDVcflZFCKY7u3\n' +
  'UP8iWi1Qw0Y='

export function encrypt(txt) {
  const enc = new JSEncrypt()
  enc.setPublicKey(publicKey)
  return enc.encrypt(txt)
}

export function decrypt(txt) {
  const enc = new JSEncrypt()
  enc.setPrivateKey(privateKey)
  return enc.decrypt(txt)
}

// ============================================================
// 4. Pinia Store — useUserStore
// ============================================================

export const useUserStore = defineStore('legacy-user', () => {
  const token = ref('')
  const name = ref('')
  const avatar = ref('')
  const roles = ref([])
  const permissions = ref([])
  const deptCode = ref('')
  const deptId = ref('')
  // 记住密码相关（持久化到 localStorage）
  const savedUsername = ref('')
  const savedPassword = ref('')
  const savedRememberMe = ref(true)

  async function doLogin(userInfo) {
    const { username, password, loginType } = userInfo
    const res = await loginApi(username.trim(), password, loginType)
    const data = res.data
    token.value = data.access_token
  }

  async function fetchInfo() {
    const res = await getInfoApi()
    const user = res.user
    avatar.value = user.avatar || ''
    name.value = user.userName
    deptCode.value = user.deptCode
    deptId.value = user.deptId
    if (res.roles && res.roles.length > 0) {
      roles.value = res.roles
      permissions.value = res.permissions
    } else {
      roles.value = ['ROLE_DEFAULT']
    }
    return res
  }

  async function doRefreshToken() {
    const res = await refreshTokenApi()
    // refresh 逻辑按需处理
  }

  async function doLogout() {
    await logoutApi()
    resetState()
  }

  function fedLogout() {
    resetState()
  }

  function resetState() {
    token.value = ''
    roles.value = []
    permissions.value = []
  }

  return {
    token, name, avatar, roles, permissions, deptCode, deptId,
    savedUsername, savedPassword, savedRememberMe,
    doLogin, fetchInfo, doRefreshToken, doLogout, fedLogout,
  }
}, {
  persist: true
})

// ============================================================
// 5. Composable — useLogin
// ============================================================

export function useLogin() {
  const router = useRouter()
  const route = useRoute()
  const userStore = useUserStore()

  const loginForm = ref({
    username: '',
    password: '',
    rememberMe: true,
  })
  const loading = ref(false)

  // 从 store 恢复记住的账号密码
  function restoreCredentials() {
    if (userStore.savedUsername) loginForm.value.username = userStore.savedUsername
    if (userStore.savedPassword) loginForm.value.password = decrypt(userStore.savedPassword) || ''
    loginForm.value.rememberMe = userStore.savedRememberMe
  }

  // 保存凭据到 store（通过 persist 自动持久化）
  function saveCredentials() {
    const { username, password } = loginForm.value
    userStore.savedUsername = username
    userStore.savedPassword = encrypt(password)
    userStore.savedRememberMe = true
  }

  // 登录（含路由跳转）
  async function handleLogin() {
    loading.value = true
    try {
      saveCredentials()
      await userStore.doLogin({
        username: loginForm.value.username,
        password: loginForm.value.password,
        loginType: 'USERNAME',
      })
      const redirect = route.query?.redirect || '/'
      router.push(redirect)
    } catch (e) {
      console.error('登录失败', e)
    } finally {
      loading.value = false
    }
  }

  // 仅登录（外部调用，不跳转路由）
  async function loginOnly(username, password) {
    loginForm.value.username = username
    loginForm.value.password = password
    loginForm.value.rememberMe = true
    saveCredentials()
    await userStore.doLogin({
      username: username.trim(),
      password,
      loginType: 'USERNAME',
    })
  }

  onMounted(() => restoreCredentials())

  return { loginForm, loading, handleLogin, loginOnly }
}
