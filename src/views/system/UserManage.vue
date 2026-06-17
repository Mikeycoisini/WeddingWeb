<template>
  <div>
    <el-card shadow="hover">
      <template #header><b>👥 用户管理</b></template>
      <div style="margin-bottom:12px;">
        <el-button size="small" type="primary" @click="showAdd">+ 新增用户</el-button>
      </div>
      <el-table :data="list" v-loading="loading" stripe size="small" empty-text="暂无用户">
        <el-table-column prop="username" label="用户名" width="100" />
        <el-table-column prop="name" label="姓名" width="100" />
        <el-table-column prop="phone" label="手机号" width="120" />
        <el-table-column prop="email" label="邮箱" min-width="160" />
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
            <el-button size="small" @click="showEdit(row)">编辑</el-button>
            <el-button size="small" :type="row.status ? 'warning' : 'success'" @click="toggleStatus(row)">{{ row.status ? '禁用' : '启用' }}</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <el-dialog v-model="dialogVisible" :title="isEdit ? '编辑用户' : '新增用户'" width="500px">
      <el-form :model="form" label-width="100px">
        <el-form-item label="用户名"><el-input v-model="form.username" :disabled="isEdit" /></el-form-item>
        <el-form-item label="密码" v-if="!isEdit"><el-input v-model="form.password" type="password" show-password /></el-form-item>
        <el-form-item label="姓名"><el-input v-model="form.name" /></el-form-item>
        <el-form-item label="手机号"><el-input v-model="form.phone" /></el-form-item>
        <el-form-item label="邮箱"><el-input v-model="form.email" /></el-form-item>
        <el-form-item label="角色">
          <el-select v-model="form.role" style="width:100%;">
            <el-option label="管理员" value="ADMIN" /><el-option label="销售顾问" value="SALES" />
            <el-option label="策划师" value="PLANNER" /><el-option label="财务" value="FINANCE" />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="handleSave">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import request from '@/utils/request'
import { ElMessage } from 'element-plus'

const list = ref([])
const loading = ref(false)
const dialogVisible = ref(false)
const isEdit = ref(false)
const saving = ref(false)
const editId = ref(null)
const form = ref({ username: '', password: '', name: '', phone: '', email: '', role: 'SALES' })
const roleLabel = (r) => ({ ADMIN: '管理员', SALES: '销售顾问', PLANNER: '策划师', FINANCE: '财务' }[r] || r)

async function fetchData() {
  loading.value = true
  try {
    const res = await request.get('/user/list')
    list.value = res.data || []
  } catch (e) { list.value = [] } finally { loading.value = false }
}
function showAdd() { isEdit.value = false; form.value = { username: '', password: '', name: '', phone: '', email: '', role: 'SALES' }; dialogVisible.value = true }
function showEdit(row) { isEdit.value = true; editId.value = row.id; form.value = { ...row, password: '' }; dialogVisible.value = true }
async function handleSave() {
  saving.value = true
  try {
    if (isEdit.value) {
      await request.put(`/user/${editId.value}`, form.value)
    } else {
      await request.post('/auth/register', { ...form.value })
    }
    ElMessage.success(isEdit.value ? '编辑成功' : '新增成功')
    dialogVisible.value = false; fetchData()
  } catch (e) { /* */ } finally { saving.value = false }
}
async function toggleStatus(row) {
  try {
    await request.put(`/user/${row.id}/status`, { status: row.status ? 0 : 1 })
    row.status = row.status ? 0 : 1
    ElMessage.success(row.status ? '已启用' : '已禁用')
  } catch (e) { /* */ }
}
onMounted(fetchData)
</script>
