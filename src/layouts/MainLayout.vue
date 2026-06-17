<template>
  <el-container style="height: 100vh">
    <!-- 侧边栏 -->
    <el-aside width="220px" style="background: #fff; border-right: 1px solid var(--wedding-border)">
      <div class="logo">
        <span class="logo-icon">💒</span>
        <span class="logo-text">婚庆管理</span>
      </div>
      <el-menu :default-active="route.path" router @select="handleMenuSelect">
        <template v-for="item in menuItems" :key="item.path">
          <el-menu-item v-if="!item.children" :index="item.path">
            <el-icon><component :is="item.icon" /></el-icon>
            <span>{{ item.title }}</span>
          </el-menu-item>
          <el-sub-menu v-else :index="item.path">
            <template #title>
              <el-icon><component :is="item.icon" /></el-icon>
              <span>{{ item.title }}</span>
            </template>
            <el-menu-item v-for="child in item.children" :key="child.path" :index="child.path">
              <span>{{ child.title }}</span>
            </el-menu-item>
          </el-sub-menu>
        </template>
      </el-menu>
    </el-aside>

    <!-- 主区域 -->
    <el-container>
      <!-- 顶栏 -->
      <el-header style="background: #fff; border-bottom: 1px solid var(--wedding-border); display: flex; align-items: center; justify-content: space-between; height: 56px; padding: 0 20px;">
        <div class="page-title">{{ pageTitle }}</div>
        <div class="user-info">
          <el-tag :class="'role-' + userStore.role.toLowerCase()" size="small" round>
            {{ userStore.roleName }}
          </el-tag>
          <span style="margin: 0 12px;">{{ userStore.realName }}</span>
          <el-button size="small" @click="passwordVisible = true">修改密码</el-button>
          <el-button size="small" @click="handleLogout" style="margin-left:4px;">退出</el-button>
        </div>
      </el-header>

      <!-- 内容 -->
      <el-main style="background: var(--wedding-bg); padding: 20px; overflow-y: auto;">
        <router-view />
      </el-main>
    </el-container>

    <!-- 修改密码弹窗 -->
    <el-dialog v-model="passwordVisible" title="修改密码" width="400px" :close-on-click-modal="false" @close="resetPwdForm">
      <el-form :model="pwdForm" ref="pwdRef" :rules="pwdRules" label-width="100px" @submit.prevent>
        <el-form-item label="当前密码" prop="oldPassword">
          <el-input v-model="pwdForm.oldPassword" type="password" show-password autocomplete="off" />
        </el-form-item>
        <el-form-item label="新密码" prop="newPassword">
          <el-input v-model="pwdForm.newPassword" type="password" show-password autocomplete="new-password" />
        </el-form-item>
        <el-form-item label="确认密码" prop="confirmPassword">
          <el-input v-model="pwdForm.confirmPassword" type="password" show-password autocomplete="new-password" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="passwordVisible = false">取消</el-button>
        <el-button type="primary" :loading="pwdSaving" native-type="submit" @click="handleChangePwd">确认修改</el-button>
      </template>
    </el-dialog>
  </el-container>
</template>

<script setup>
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useUserStore } from '@/stores/user'
import { ElMessage } from 'element-plus'
import request from '@/utils/request'

const route = useRoute()
const router = useRouter()
const userStore = useUserStore()

const pageTitle = computed(() => route.meta.title || '')
const passwordVisible = ref(false)
const pwdSaving = ref(false)
const pwdRef = ref(null)
const pwdForm = ref({ oldPassword: '', newPassword: '', confirmPassword: '' })
const pwdRules = {
  oldPassword: [{ required: true, message: '请输入当前密码', trigger: 'blur' }],
  newPassword: [{ required: true, min: 6, message: '新密码至少6位', trigger: 'blur' }],
  confirmPassword: [
    { required: true, message: '请确认新密码', trigger: 'blur' },
    { validator: (rule, val, cb) => val === pwdForm.value.newPassword ? cb() : cb(new Error('两次密码不一致')), trigger: 'blur' },
  ],
}

function resetPwdForm() {
  pwdForm.value = { oldPassword: '', newPassword: '', confirmPassword: '' }
  pwdRef.value?.clearValidate()
}

async function handleChangePwd() {
  const valid = await pwdRef.value.validate().catch(() => false)
  if (!valid) return
  pwdSaving.value = true
  try {
    await request.put('/auth/password', {
      userId: userStore.userId,
      oldPassword: pwdForm.value.oldPassword,
      newPassword: pwdForm.value.newPassword,
    })
    ElMessage.success('密码修改成功，请重新登录')
    passwordVisible.value = false
    resetPwdForm()
    userStore.logout()
    router.push('/login')
  } catch (e) { /* handled */ } finally { pwdSaving.value = false }
}

const allMenus = [
  { path: '/dashboard', title: '数据看板', icon: 'DataBoard', roles: ['ADMIN', 'SALES', 'PLANNER', 'FINANCE'] },
  { path: '/customer', title: '客户管理', icon: 'User', roles: ['ADMIN', 'SALES'] },
  { path: '/provider', title: '服务商管理', icon: 'OfficeBuilding', roles: ['ADMIN', 'PLANNER'] },
  { path: '/plan', title: '方案管理', icon: 'Document', roles: ['ADMIN', 'PLANNER'] },
  { path: '/contract', title: '合同管理', icon: 'Tickets', roles: ['ADMIN', 'SALES', 'FINANCE'] },
  { path: '/task', title: '任务管理', icon: 'List', roles: ['ADMIN', 'PLANNER'] },
  { path: '/my-tasks', title: '我的任务', icon: 'Checked', roles: ['SALES', 'PLANNER'] },
  { path: '/finance', title: '财务管理', icon: 'Money', roles: ['ADMIN', 'FINANCE'] },
  { path: '/admin', title: '管理控制台', icon: 'Setting', roles: ['ADMIN'] },
]

const menuItems = computed(() => {
  return allMenus.filter(m => m.roles.includes(userStore.role)).map(m => {
    if (m.children) {
      return { ...m, children: m.children.filter(c => !c.roles || c.roles.includes(userStore.role)) }
    }
    return m
  })
})

function handleMenuSelect(index) {
  router.push(index)
}

function handleLogout() {
  userStore.logout()
  router.push('/login')
}
</script>

<style scoped>
.logo {
  height: 56px;
  display: flex;
  align-items: center;
  padding: 0 16px;
  border-bottom: 1px solid var(--wedding-border);
}
.logo-icon { font-size: 24px; margin-right: 8px; }
.logo-text { font-size: 18px; font-weight: 700; color: var(--wedding-brown); }
.user-info { display: flex; align-items: center; font-size: 14px; }
.page-title { font-size: 16px; font-weight: 600; color: var(--wedding-text); }
</style>
