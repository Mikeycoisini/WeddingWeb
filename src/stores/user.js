import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { loginApi } from '@/utils/api'

export const useUserStore = defineStore('user', () => {
  const token = ref(localStorage.getItem('token') || '')
  const userId = ref(Number(localStorage.getItem('userId') || 0))
  const username = ref(localStorage.getItem('username') || '')
  const realName = ref(localStorage.getItem('realName') || '')
  const role = ref(localStorage.getItem('role') || '')

  const isLoggedIn = computed(() => !!token.value)
  const roleName = computed(() => ({ ADMIN: '管理员', SALES: '销售顾问', PLANNER: '策划师', FINANCE: '财务' }[role.value] || ''))

  function restore() {
    token.value = localStorage.getItem('token') || ''
    userId.value = Number(localStorage.getItem('userId') || 0)
    username.value = localStorage.getItem('username') || ''
    realName.value = localStorage.getItem('realName') || ''
    role.value = localStorage.getItem('role') || ''
  }

  function saveUser(data) {
    token.value = data.token
    userId.value = data.userId
    username.value = data.username
    realName.value = data.realName
    role.value = data.role
    localStorage.setItem('token', data.token)
    localStorage.setItem('userId', String(data.userId))
    localStorage.setItem('username', data.username)
    localStorage.setItem('realName', data.realName)
    localStorage.setItem('role', data.role)
  }

  async function login(loginData) {
    const res = await loginApi(loginData)
    saveUser(res.data)
    return res
  }

  function logout() {
    token.value = ''
    userId.value = 0
    username.value = ''
    realName.value = ''
    role.value = ''
    localStorage.clear()
  }

  return { token, userId, username, realName, role, isLoggedIn, roleName, restore, saveUser, login, logout }
})
