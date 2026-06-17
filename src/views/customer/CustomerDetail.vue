<template>
  <div v-loading="loading">
    <el-card shadow="hover" style="margin-bottom:16px;">
      <template #header>
        <b>👤 客户信息</b>
        <el-button size="small" style="float:right;" @click="$router.push('/customer')">返回列表</el-button>
      </template>
      <el-descriptions :column="3" border>
        <el-descriptions-item label="姓名">{{ c.name }}</el-descriptions-item>
        <el-descriptions-item label="手机号">{{ c.phone }}</el-descriptions-item>
        <el-descriptions-item label="状态">
          <el-tag :type="statusType(c.status)" size="small">{{ statusLabel(c.status) }}</el-tag>
        </el-descriptions-item>
        <el-descriptions-item label="预算">{{ c.budgetMin && c.budgetMax ? `${(c.budgetMin/100).toLocaleString()} - ${(c.budgetMax/100).toLocaleString()} 元` : '-' }}</el-descriptions-item>
        <el-descriptions-item label="婚期">{{ c.weddingDate || '-' }}</el-descriptions-item>
        <el-descriptions-item label="宾客数">{{ c.guestCount || '-' }}</el-descriptions-item>
        <el-descriptions-item label="风格偏好">{{ c.stylePreference || '-' }}</el-descriptions-item>
        <el-descriptions-item label="来源">{{ c.source || '-' }}</el-descriptions-item>
        <el-descriptions-item label="备注">{{ c.remark || '-' }}</el-descriptions-item>
      </el-descriptions>

      <!-- 状态流转 -->
      <div style="margin-top:12px;">
        <span style="font-size:14px;font-weight:600;margin-right:12px;">变更状态：</span>
        <el-select v-model="newStatus" placeholder="选择新状态" style="width:160px;" @change="handleChangeStatus">
          <el-option v-for="s in nextStatuses" :key="s" :label="statusLabel(s)" :value="s" />
        </el-select>
      </div>
    </el-card>

    <!-- 跟进记录 -->
    <el-card shadow="hover">
      <template #header><b>📝 跟进记录</b></template>
      <el-timeline>
        <el-timeline-item v-for="f in followUps" :key="f.id" :timestamp="f.createdAt" placement="top">
          <el-tag size="small" round>{{ followTypeMap[f.followType] }}</el-tag>
          <p>{{ f.content }}</p>
          <small v-if="f.nextFollowDate">下次跟进：{{ f.nextFollowDate }}</small>
        </el-timeline-item>
      </el-timeline>
      <div v-if="followUps.length === 0" style="text-align:center;color:#999;padding:20px;">暂无跟进记录</div>

      <!-- 快速添加跟进 -->
      <el-divider />
      <el-form :inline="true" :model="followForm">
        <el-form-item label="方式">
          <el-select v-model="followForm.followType" style="width:120px;">
            <el-option label="电话" value="PHONE" />
            <el-option label="微信" value="WECHAT" />
            <el-option label="到店" value="VISIT" />
          </el-select>
        </el-form-item>
        <el-form-item label="内容" style="width:300px;">
          <el-input v-model="followForm.content" placeholder="跟进内容" />
        </el-form-item>
        <el-form-item label="下次跟进">
          <el-date-picker v-model="followForm.nextFollowDate" type="date" style="width:140px;" />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" size="small" @click="handleAddFollowUp">添加</el-button>
        </el-form-item>
      </el-form>
    </el-card>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { getCustomer, getFollowUps, addFollowUp, updateCustomerStatus } from '@/utils/api'
import { ElMessage } from 'element-plus'

const route = useRoute()
const loading = ref(false)
const c = ref({})
const followUps = ref([])
const newStatus = ref('')
const id = computed(() => route.params.id)

const statusMap = { POTENTIAL: 'info', CONTACTED: 'warning', VISITED: 'primary', SIGNED: 'success', IN_PROGRESS: 'primary', COMPLETED: 'success', LOST: 'danger' }
const statusCn = { POTENTIAL: '潜在客户', CONTACTED: '已联系', VISITED: '已到店', SIGNED: '已签单', IN_PROGRESS: '筹备中', COMPLETED: '已完成', LOST: '已流失' }
const statusType = (s) => statusMap[s] || 'info'
const statusLabel = (s) => statusCn[s] || s
const followTypeMap = { PHONE: '📞 电话', WECHAT: '💬 微信', VISIT: '🏪 到店' }

const nextStatuses = ['CONTACTED', 'VISITED', 'SIGNED', 'IN_PROGRESS', 'COMPLETED', 'LOST']
const followForm = ref({ followType: 'PHONE', content: '', nextFollowDate: null })

async function handleChangeStatus() {
  if (!newStatus.value) return
  try {
    await updateCustomerStatus(id.value, { status: newStatus.value })
    ElMessage.success('状态已变更')
    c.value.status = newStatus.value
  } catch (e) { /* handled */ }
}

async function handleAddFollowUp() {
  if (!followForm.value.content) return ElMessage.warning('请输入跟进内容')
  try {
    await addFollowUp(id.value, followForm.value)
    ElMessage.success('添加成功')
    followForm.value = { followType: 'PHONE', content: '', nextFollowDate: null }
    const res = await getFollowUps(id.value)
    followUps.value = res.data || []
  } catch (e) { /* handled */ }
}

onMounted(async () => {
  loading.value = true
  try {
    const [cRes, fRes] = await Promise.all([
      getCustomer(id.value), getFollowUps(id.value),
    ])
    c.value = cRes.data || {}
    followUps.value = fRes.data || []
  } catch (e) { /* handled */ } finally { loading.value = false }
})
</script>
