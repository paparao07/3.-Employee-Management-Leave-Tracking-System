import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:8080/api',
  headers: { 'Content-Type': 'application/json' }
})

// Attach the signed JWT to every protected API request.
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('employee_portal_token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// If a previously authenticated request receives 401, clear the expired/invalid token.
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && !error.config?.url?.includes('/auth/login')) {
      localStorage.removeItem('employee_portal_token')
      localStorage.removeItem('employee_portal_role')
      localStorage.removeItem('employee_portal_user')
      window.location.assign('/')
    }
    return Promise.reject(error)
  }
)

export default api
