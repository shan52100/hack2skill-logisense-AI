import axios from 'axios'

const api = axios.create({ baseURL: '/api', timeout: 15000 })

// Dashboard
export const getHealth = () => api.get('/health')
export const getDashboardStats = () => api.get('/dashboard/stats')
export const getRiskTrend = () => api.get('/dashboard/trend')

// Live data (weather + traffic)
export const getLiveWeather = () => api.get('/live/weather')
export const getLiveTraffic = () => api.get('/live/traffic')
export const getLiveCombined = () => api.get('/live/combined')

// Shipments
export const getShipments = (params = {}) => api.get('/shipments/', { params })
export const getShipment = (id) => api.get(`/shipments/${id}`)
export const createShipment = (data) => api.post('/shipments/', data)
export const getShipmentRisk = (id) => api.get(`/shipments/${id}/risk`)

// Predictions
export const analyzeFeatures = (data) => api.post('/predictions/analyze', data)
export const analyzeWithAI = (data) => api.post('/predictions/analyze-with-ai', data)
export const batchPredict = () => api.get('/predictions/batch')
export const getFeatureImportance = () => api.get('/predictions/feature-importance')
export const getModelStats = () => api.get('/predictions/model-stats')

// Routes
export const getCities = () => api.get('/routes/cities')
export const optimizeRoute = (data) => api.post('/routes/optimize', data)
export const getAlternateRoutes = (origin, destination) =>
  api.get('/routes/alternate', { params: { origin, destination } })
export const rerouteShipment = (id) => api.post(`/routes/reroute/${id}`)
export const getRouteGraph = () => api.get('/routes/graph')

// Alerts
export const getAlerts = (unreadOnly = false) => api.get('/alerts/', { params: { unread_only: unreadOnly } })
export const getAlertStats = () => api.get('/alerts/stats')
export const markAlertRead = (id) => api.put(`/alerts/${id}/read`)
export const markAllRead = () => api.put('/alerts/mark-all-read')
export const generateAlerts = () => api.post('/alerts/generate')
export const chatWithAI = (messages, includeContext = true) =>
  api.post('/alerts/chat', { messages, include_context: includeContext })
