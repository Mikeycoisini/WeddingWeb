<template>
  <div>
    <el-card shadow="hover" style="margin-bottom:16px;">
      <el-form :inline="true">
        <el-form-item label="类型">
          <el-select v-model="query.type" placeholder="全部" clearable @change="search" style="width:140px;">
            <el-option v-for="t in types" :key="t.value" :label="t.label" :value="t.value" />
          </el-select>
        </el-form-item>
        <el-form-item label="关键词">
          <el-input v-model="query.keyword" placeholder="名称搜索" clearable @change="search" />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="search">查询</el-button>
          <el-button type="primary" plain @click="showAdd">+ 新增服务商</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <el-row :gutter="16">
      <el-col :span="8" v-for="p in list" :key="p.id" style="margin-bottom:16px;">
        <el-card shadow="hover">
          <div class="provider-card">
            <div class="provider-type">{{ typeLabel(p.type) }}</div>
            <h3>{{ p.name }}</h3>
            <p class="provider-contact">📞 {{ p.contactPerson }} | {{ p.phone }}</p>
            <p class="provider-price">💰 {{ p.priceMin ? (p.priceMin/100).toLocaleString() : '-' }} ~ {{ p.priceMax ? (p.priceMax/100).toLocaleString() : '-' }} 元</p>
            <el-rate v-model="p.rating" show-score text-color="#D4A574" score-template="{value}分" style="margin-top:8px;" @change="(val) => handleRatingChange(p, val)" />
            <div style="margin-top:12px;display:flex;gap:8px;">
              <el-button size="small" @click="showEdit(p)">编辑</el-button>
              <el-button size="small" @click="showSchedule(p)">📅 档期</el-button>
            </div>
          </div>
        </el-card>
      </el-col>
    </el-row>
    <div v-if="list.length === 0 && !loading" style="text-align:center;padding:40px;color:#999;">暂无服务商数据</div>
    <el-pagination v-if="total > query.pageSize" v-model:current-page="query.page" v-model:page-size="query.pageSize" :total="total" layout="prev, pager, next" @change="fetchData" />

    <!-- 新增/编辑弹窗 -->
    <el-dialog v-model="dialogVisible" :title="isEdit ? '编辑服务商' : '新增服务商'" width="560px">
      <el-form :model="form" label-width="100px">
        <el-row :gutter="16">
          <el-col :span="12"><el-form-item label="名称"><el-input v-model="form.name" /></el-form-item></el-col>
          <el-col :span="12"><el-form-item label="类型"><el-select v-model="form.type" style="width:100%"><el-option v-for="t in types" :key="t.value" :label="t.label" :value="t.value" /></el-select></el-form-item></el-col>
        </el-row>
        <el-row :gutter="16">
          <el-col :span="12"><el-form-item label="联系人"><el-input v-model="form.contactPerson" /></el-form-item></el-col>
          <el-col :span="12"><el-form-item label="电话"><el-input v-model="form.phone" /></el-form-item></el-col>
        </el-row>
        <el-form-item label="描述"><el-input v-model="form.description" type="textarea" :rows="2" /></el-form-item>
        <el-form-item label="评分">
          <el-rate v-model="form.rating" show-score score-template="{value}分" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="handleSave">保存</el-button>
      </template>
    </el-dialog>

    <!-- 档期弹窗 -->
    <el-dialog v-model="scheduleVisible" :title="`📅 ${scheduleProviderName} - 档期`" width="700px">
      <el-calendar v-model="scheduleDate">
        <template #date-cell="{ data }">
          <div class="schedule-cell" :class="getScheduleStatus(data.day)" @click="toggleSchedule(data.day)">
            {{ data.day.split('-')[2] }}
          </div>
        </template>
      </el-calendar>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { getProviderPage, addProvider, updateProvider, getSchedule, setSchedule, updateProviderRating } from '@/utils/api'
import { ElMessage } from 'element-plus'

const list = ref([])
const total = ref(0)
const loading = ref(false)
const dialogVisible = ref(false)
const isEdit = ref(false)
const saving = ref(false)
const editId = ref(null)
const scheduleVisible = ref(false)
const scheduleProviderId = ref(null)
const scheduleProviderName = ref('')
const scheduleDate = ref(new Date())
const scheduleData = ref([])

const query = reactive({ page: 1, pageSize: 12, type: '', keyword: '' })
const form = reactive({ name: '', type: 'PHOTOGRAPHY', contactPerson: '', phone: '', priceMin: null, priceMax: null, rating: null, description: '' })
const types = [
  { label: '司仪', value: 'EMCEE' }, { label: '摄影', value: 'PHOTOGRAPHY' },
  { label: '摄像', value: 'VIDEOGRAPHY' }, { label: '化妆', value: 'MAKEUP' },
  { label: '车队', value: 'CAR_FLEET' }, { label: '场地', value: 'VENUE' },
  { label: '布置', value: 'DECORATION' },
]
const typeLabel = (v) => types.find(t => t.value === v)?.label || v
const scheduleStatusMap = { AVAILABLE: 'available', BOOKED: 'booked', REST: 'rest' }
const getScheduleStatus = (day) => {
  const s = scheduleData.value.find(d => d.date === day)
  return s ? scheduleStatusMap[s.status] || '' : ''
}

async function fetchData() {
  loading.value = true
  try {
    const res = await getProviderPage(query)
    list.value = res.data?.records || []
    total.value = res.data?.total || 0
  } catch (e) { list.value = [] } finally { loading.value = false }
}

function search() { query.page = 1; fetchData() }
function showAdd() { isEdit.value = false; editId.value = null; Object.assign(form, { name: '', type: 'PHOTOGRAPHY', contactPerson: '', phone: '', priceMin: null, priceMax: null, rating: null, description: '' }); dialogVisible.value = true }
function showEdit(row) { isEdit.value = true; editId.value = row.id; Object.assign(form, row); dialogVisible.value = true }

async function handleSave() {
  saving.value = true
  try {
    if (isEdit.value) { await updateProvider(editId.value, form); ElMessage.success('编辑成功') }
    else { await addProvider(form); ElMessage.success('新增成功') }
    dialogVisible.value = false; fetchData()
  } catch (e) { /* handled */ } finally { saving.value = false }
}

async function showSchedule(row) {
  scheduleProviderId.value = row.id
  scheduleProviderName.value = row.name
  scheduleVisible.value = true
  const now = new Date()
  const res = await getSchedule(row.id, { year: now.getFullYear(), month: now.getMonth() + 1 })
  scheduleData.value = res.data || []
}

async function handleRatingChange(row, val) {
  try {
    await updateProviderRating(row.id, { rating: val })
    ElMessage.success(`评分已更新：${val}分`)
  } catch (e) {
    // 回退到原来的评分
    fetchData()
  }
}

function toggleSchedule(day) {
  // 快速设置 AVAILABLE/BOOKED
  setSchedule(scheduleProviderId.value, { date: day, timeSlot: 'FULL_DAY', status: 'AVAILABLE' })
    .then(() => ElMessage.success('档期已设置'))
    .catch(() => {})
}

onMounted(fetchData)
</script>

<style scoped>
.provider-card { position: relative; }
.provider-type { position: absolute; top: 0; right: 0; background: var(--wedding-primary-light); padding: 2px 8px; border-radius: 4px; font-size: 12px; color: var(--wedding-primary-dark); }
h3 { margin: 0 0 8px; font-size: 16px; }
.provider-contact { font-size: 13px; color: #666; margin: 4px 0; }
.provider-price { font-size: 14px; color: var(--wedding-brown); font-weight: 600; margin: 4px 0; }
.schedule-cell { text-align: center; padding: 4px; cursor: pointer; border-radius: 4px; }
.schedule-cell.available { background: #e1f3d8; }
.schedule-cell.booked { background: #fde2e2; }
.schedule-cell.rest { background: #eee; }
</style>
