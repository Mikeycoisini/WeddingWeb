import { createRouter, createWebHistory } from 'vue-router'
import { useUserStore } from '@/stores/user'
import Login from '@/views/login/Login.vue'
import MainLayout from '@/layouts/MainLayout.vue'

const routes = [
  { path: '/login', name: 'Login', component: Login, meta: { noAuth: true } },
  {
    path: '/',
    component: MainLayout,
    redirect: '/dashboard',
    children: [
      // 📊 数据看板（所有角色都能看，各自展示不同内容）
      { path: 'dashboard', name: 'Dashboard', component: () => import('@/views/dashboard/Dashboard.vue'), meta: { title: '数据看板' } },
      // 👥 客户管理
      { path: 'customer', name: 'CustomerList', component: () => import('@/views/customer/CustomerList.vue'), meta: { title: '客户列表', roles: ['ADMIN', 'SALES'] } },
      { path: 'customer/:id', name: 'CustomerDetail', component: () => import('@/views/customer/CustomerDetail.vue'), meta: { title: '客户详情', roles: ['ADMIN', 'SALES', 'PLANNER'] } },
      // 🎤 服务商管理
      { path: 'provider', name: 'ProviderList', component: () => import('@/views/provider/ProviderList.vue'), meta: { title: '服务商列表', roles: ['ADMIN', 'PLANNER'] } },
      // 💒 方案管理
      { path: 'plan', name: 'PlanList', component: () => import('@/views/plan/PlanList.vue'), meta: { title: '方案列表', roles: ['ADMIN', 'PLANNER'] } },
      { path: 'plan/edit/:id?', name: 'PlanEdit', component: () => import('@/views/plan/PlanEdit.vue'), meta: { title: '方案编辑', roles: ['ADMIN', 'PLANNER'] } },
      // 📋 合同管理
      { path: 'contract', name: 'ContractList', component: () => import('@/views/contract/ContractList.vue'), meta: { title: '合同列表', roles: ['ADMIN', 'SALES', 'FINANCE', 'PLANNER'] } },
      { path: 'contract/:id', name: 'ContractDetail', component: () => import('@/views/contract/ContractDetail.vue'), meta: { title: '合同详情', roles: ['ADMIN', 'SALES', 'FINANCE', 'PLANNER'] } },
      // 📝 任务管理
      { path: 'task', name: 'TaskBoard', component: () => import('@/views/task/TaskBoard.vue'), meta: { title: '任务看板', roles: ['ADMIN', 'PLANNER'] } },
      { path: 'task/template', name: 'TaskTemplate', component: () => import('@/views/task/TaskTemplate.vue'), meta: { title: '任务模板', roles: ['ADMIN'] } },
      // 💼 我的任务（各角色查看指派给自己的任务）
      { path: 'my-tasks', name: 'MyTasks', component: () => import('@/views/task/MyTasks.vue'), meta: { title: '我的任务', roles: ['SALES', 'PLANNER'] } },
      // 💰 财务管理
      { path: 'finance', name: 'FinanceRecord', component: () => import('@/views/finance/FinanceRecord.vue'), meta: { title: '财务记录', roles: ['ADMIN', 'FINANCE'] } },
      { path: 'finance/report', name: 'FinanceReport', component: () => import('@/views/finance/FinanceReport.vue'), meta: { title: '财务报表', roles: ['ADMIN', 'FINANCE'] } },
      // 👑 ADMIN控制台（数据看板+任务模板+用户管理 合三为一）
      { path: 'admin', name: 'AdminConsole', component: () => import('@/views/admin/AdminConsole.vue'), meta: { title: '管理控制台', roles: ['ADMIN'] } },
    ],
  },
]

const router = createRouter({
  history: createWebHistory(),
  routes,
})

// 路由守卫：按角色跳各自首页
const roleHome = { ADMIN: '/admin', SALES: '/dashboard', PLANNER: '/dashboard', FINANCE: '/finance' }

router.beforeEach((to, from, next) => {
  if (to.meta.noAuth) return next()
  const userStore = useUserStore()
  if (!userStore.token) return next('/login')
  // 角色权限检查 → 无权限则跳转角色专属首页
  const roles = to.meta.roles
  if (roles && !roles.includes(userStore.role)) {
    return next(roleHome[userStore.role] || '/dashboard')
  }
  next()
})

export default router
