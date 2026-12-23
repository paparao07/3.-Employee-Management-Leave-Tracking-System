
import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'https://three-employee-management-leave-tracking.onrender.com/api',
  headers: { 'Content-Type': 'application/json' }
})

// Attach JWT token to protected requests.
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('employee_portal_token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// Handle expired or invalid JWT.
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
