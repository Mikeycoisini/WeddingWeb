import request from './request'

/* ===== 🔐 认证 ===== */
export const loginApi = (data) => request.post('/auth/login', data)

/* ===== 👥 客户 ===== */
export const getCustomerPage = (params) => request.get('/customer/page', { params })
export const getCustomer = (id) => request.get(`/customer/${id}`)
export const addCustomer = (data) => request.post('/customer', data)
export const updateCustomer = (id, data) => request.put(`/customer/${id}`, data)
export const deleteCustomer = (id) => request.delete(`/customer/${id}`)
export const updateCustomerStatus = (id, data) => request.put(`/customer/${id}/status`, data)
export const getFollowUps = (id) => request.get(`/customer/${id}/follow-ups`)
export const addFollowUp = (id, data) => request.post(`/customer/${id}/follow-up`, data)

/* ===== 🎤 服务商 ===== */
export const getProviderPage = (params) => request.get('/provider/page', { params })
export const getProvider = (id) => request.get(`/provider/${id}`)
export const addProvider = (data) => request.post('/provider', data)
export const updateProvider = (id, data) => request.put(`/provider/${id}`, data)
export const getSchedule = (id, params) => request.get(`/provider/${id}/schedule`, { params })
export const setSchedule = (id, data) => request.post(`/provider/${id}/schedule`, data)
export const checkConflict = (params) => request.get('/provider/schedule/conflict', { params })
export const updateProviderRating = (id, data) => request.put(`/provider/${id}/rating`, data)

/* ===== 💒 方案 ===== */
export const getPlanPage = (params) => request.get('/plan/page', { params })
export const getPlanDetail = (id) => request.get(`/plan/${id}`)
export const createPlan = (data) => request.post('/plan', data)
export const updatePlan = (id, data) => request.put(`/plan/${id}`, data)
export const updatePlanStatus = (id, data) => request.put(`/plan/${id}/status`, data)
export const addPlanItem = (id, data) => request.post(`/plan/${id}/item`, data)
export const updatePlanItem = (itemId, data) => request.put(`/plan/item/${itemId}`, data)
export const deletePlanItem = (itemId) => request.delete(`/plan/item/${itemId}`)

/* ===== 📋 合同 ===== */
export const getContractPage = (params) => request.get('/contract/page', { params })
export const getContractDetail = (id) => request.get(`/contract/${id}`)
export const createContract = (data) => request.post('/contract', data)
export const updateContract = (id, data) => request.put(`/contract/${id}`, data)
export const updateContractStatus = (id, data) => request.put(`/contract/${id}/status`, data)
export const addPayment = (id, data) => request.post(`/contract/${id}/payment`, data)
export const registerPayment = (paymentId, data) => request.put(`/contract/payment/${paymentId}`, data)
export const getContractProfit = (id) => request.get(`/finance/contract/${id}/profit`)

/* ===== 📝 任务 ===== */
export const getContractTasks = (id) => request.get(`/task/contract/${id}`)
export const updateTaskStatus = (id, data) => request.put(`/task/${id}/status`, data)
export const assignTask = (id, data) => request.put(`/task/${id}/assign`, data)
export const getTaskTemplates = () => request.get('/task-template/list')
export const addTaskTemplate = (data) => request.post('/task-template', data)
export const updateTaskTemplate = (id, data) => request.put(`/task-template/${id}`, data)
export const deleteTaskTemplate = (id) => request.delete(`/task-template/${id}`)

/* ===== 💵 财务 ===== */
export const getFinancePage = (params) => request.get('/finance/record/page', { params })
export const addFinanceRecord = (data) => request.post('/finance/record', data)
export const getMonthlyReport = (params) => request.get('/finance/report/monthly', { params })

/* ===== 📊 看板 ===== */
export const getDashboardSummary = () => request.get('/dashboard/summary')
export const getUpcomingWeddings = () => request.get('/dashboard/upcoming-weddings')
export const getPendingTasks = () => request.get('/dashboard/pending-tasks')
