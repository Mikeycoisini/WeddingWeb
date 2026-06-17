<template>
  <div>
    <!-- Tab 切换：任务模板 / 用户管理 -->
    <el-card shadow="hover">
      <el-tabs v-model="activeTab">
        <!-- 任务模板管理 -->
        <el-tab-pane label="📝 任务模板" name="templates">
          <div style="margin-bottom:12px;">
            <el-button size="small" type="primary" @click="showTemplateAdd">+ 新增模板</el-button>
          </div>
          <el-table :data="templates" v-loading="loadingTpl" size="small" stripe>
            <el-table-column prop="taskName" label="任务名称" min-width="160" />
            <el-table-column prop="category" label="分类" width="80">
              <template #default="{ row }">{{ catMap[row.category] }}</template>
            </el-table-column>
            <el-table-column label="倒计时" width="90">
              <template #default="{ row }">T-{{ row.daysBeforeWedding }}天</template>
            </el-table-column>
            <el-table-column prop="assigneeRole" label="指派人" width="80" />
            <el-table-column label="启用" width="60">
              <template #default="{ row }">
                <el-tag :type="row.isActive ? 'success' : 'info'" size="small">{{ row.isActive ? '是' : '否' }}</el-tag>
              </template>
            </el-table-column>
            <el-table-column label="操作" width="140">
              <template #default="{ row }">
                <el-button size="small" @click="showTemplateEdit(row)">编辑</el-button>
                <el-button size="small" type="danger" @click="handleTemplateDel(row)">删除</el-button>
              </template>
            </el-table-column>
          </el-table>
        </el-tab-pane>

        <!-- 用户管理 -->
        <el-tab-pane label="👥 用户管理" name="users">
          <div style="margin-bottom:12px;">
            <el-button size="small" type="primary" @click="showUserAdd">+ 新增用户</el-button>
          </div>
          <el-table :data="users" v-loading="loadingUser" size="small" stripe>
            <el-table-column prop="username" label="用户名" width="100" />
            <el-table-column prop="name" label="姓名" width="100" />
            <el-table-column prop="phone" label="手机号" width="120" />
            <el-table-column prop="email" label="邮箱" min-width="150" />
            <el-table-column label="角色" width="80">
              <template #default="{ row }">
                <el-tag :class="'role-' + (row.role||'').toLowerCase()" size="small">{{ roleLabel(row.role) }}</el-tag>
              </template>
            </el-table-column>
            <el-table-column label="状态" width="60">
              <template #default="{ row }">
                <el-tag :type="row.status ? 'success' : 'danger'" size="small">{{ row.status ? '启用' : '禁用' }}</el-tag>
              </template>
            </el-table-column>
            <el-table-column label="操作" width="140">
              <template #default="{ row }">
                <el-button size="small" @click="showUserEdit(row)">编辑</el-button>
                <el-button size="small" :type="row.status ? 'warning' : 'success'" @click="toggleUserStatus(row)">
                  {{ row.status ? '禁用' : '启用' }}
                </el-button>
              </template>
            </el-table-column>
          </el-table>
        </el-tab-pane>
      </el-tabs>
    </el-card>

    <!-- 任务模板弹窗 -->
    <el-dialog v-model="tplVisible" :title="tplEditId ? '编辑模板' : '新增模板'" width="500px">
      <el-form :model="tplForm" label-width="110px">
        <el-form-item label="任务名称"><el-input v-model="tplForm.taskName" /></el-form-item>
        <el-form-item label="分类">
          <el-select v-model="tplForm.category" style="width:100%;">
            <el-option v-for="(l,k) in catMap" :key="k" :label="l" :value="k" />
          </el-select>
        </el-form-item>
        <el-form-item label="婚期前天数"><el-input-number v-model="tplForm.daysBeforeWedding" :min="0" style="width:100%;" /></el-form-item>
        <el-form-item label="指派人角色"><el-input v-model="tplForm.assigneeRole" placeholder="SALES/PLANNER" /></el-form-item>
        <el-form-item label="排序"><el-input-number v-model="tplForm.sortOrder" :min="0" style="width:100%;" /></el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="tplVisible = false">取消</el-button>
        <el-button type="primary" :loading="tplSaving" @click="handleTplSave">保存</el-button>
      </template>
    </el-dialog>

    <!-- 用户弹窗 -->
    <el-dialog v-model="userVisible" :title="userEditId ? '编辑用户' : '新增用户'" width="500px">
      <el-form :model="userForm" label-width="100px">
        <el-form-item label="用户名"><el-input v-model="userForm.username" :disabled="!!userEditId" /></el-form-item>
        <el-form-item label="密码" v-if="!userEditId"><el-input v-model="userForm.password" type="password" show-password /></el-form-item>
        <el-form-item label="姓名"><el-input v-model="userForm.name" /></el-form-item>
        <el-form-item label="手机号"><el-input v-model="userForm.phone" /></el-form-item>
        <el-form-item label="邮箱"><el-input v-model="userForm.email" /></el-form-item>
        <el-form-item label="角色">
          <el-select v-model="userForm.role" style="width:100%;">
            <el-option label="管理员" value="ADMIN" /><el-option label="销售顾问" value="SALES" />
            <el-option label="策划师" value="PLANNER" /><el-option label="财务" value="FINANCE" />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="userVisible = false">取消</el-button>
        <el-button type="primary" :loading="userSaving" @click="handleUserSave">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { getTaskTemplates, addTaskTemplate, updateTaskTemplate, deleteTaskTemplate } from '@/utils/api'
import request from '@/utils/request'
import { ElMessage, ElMessageBox } from 'element-plus'

/* ===== 任务模板 ===== */
const activeTab = ref('templates')
const templates = ref([])
const loadingTpl = ref(false)
const tplVisible = ref(false)
const tplEditId = ref(null)
const tplSaving = ref(false)
const tplForm = reactive({ taskName: '', category: 'OTHER', daysBeforeWedding: 30, assigneeRole: 'PLANNER', sortOrder: 0 })
const catMap = { DRESS: '婚纱', GUEST: '宾客', DECOR: '布置', REHEARSAL: '彩排', OTHER: '其他' }

async function loadTemplates() {
  loadingTpl.value = true
  try { const r = await getTaskTemplates(); templates.value = r.data || [] } catch (e) { templates.value = [] } finally { loadingTpl.value = false }
}
function showTemplateAdd() { tplEditId.value = null; Object.assign(tplForm, { taskName: '', category: 'OTHER', daysBeforeWedding: 30, assigneeRole: 'PLANNER', sortOrder: 0 }); tplVisible.value = true }
function showTemplateEdit(row) { tplEditId.value = row.id; Object.assign(tplForm, row); tplVisible.value = true }
async function handleTplSave() {
  tplSaving.value = true
  try {
    if (tplEditId.value) { await updateTaskTemplate(tplEditId.value, tplForm); ElMessage.success('编辑成功') }
    else { await addTaskTemplate(tplForm); ElMessage.success('新增成功') }
    tplVisible.value = false; loadTemplates()
  } catch (e) { /* */ } finally { tplSaving.value = false }
}
async function handleTemplateDel(row) {
  try { await ElMessageBox.confirm('确定删除此模板？', '提示'); await deleteTaskTemplate(row.id); ElMessage.success('删除成功'); loadTemplates() } catch (e) { /* */ }
}

/* ===== 用户管理 ===== */
const users = ref([])
const loadingUser = ref(false)
const userVisible = ref(false)
const userEditId = ref(null)
const userSaving = ref(false)
const userForm = reactive({ username: '', password: '', name: '', phone: '', email: '', role: 'SALES' })
const roleLabel = (r) => ({ ADMIN: '管理员', SALES: '销售顾问', PLANNER: '策划师', FINANCE: '财务' }[r] || r)

async function loadUsers() {
  loadingUser.value = true
  try {
    const r = await request.get('/user/list')
    users.value = r.data || []
  } catch (e) { users.value = [] } finally { loadingUser.value = false }
}
function showUserAdd() { userEditId.value = null; Object.assign(userForm, { username: '', password: '', name: '', phone: '', email: '', role: 'SALES' }); userVisible.value = true }
function showUserEdit(row) { userEditId.value = row.id; Object.assign(userForm, { ...row, password: '' }); userVisible.value = true }
async function handleUserSave() {
  userSaving.value = true
  try {
    if (userEditId.value) { await request.put(`/user/${userEditId.value}`, userForm) } else { await request.post('/auth/register', { ...userForm }) }
    ElMessage.success(userEditId.value ? '编辑成功' : '新增成功'); userVisible.value = false; loadUsers()
  } catch (e) { /* */ } finally { userSaving.value = false }
}
async function toggleUserStatus(row) {
  try { await request.put(`/user/${row.id}/status`, { status: row.status ? 0 : 1 }); row.status = row.status ? 0 : 1; ElMessage.success(row.status ? '已启用' : '已禁用') } catch (e) { /* */ }
}

onMounted(() => { loadTemplates(); loadUsers() })
</script>
