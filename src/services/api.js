import axios from "axios"

const API = axios.create({
  baseURL: "https://askul-crm.onrender.com/api"
})

// ── Request Interceptor — Token attach karo ───────────────────────────────────
API.interceptors.request.use(
  (req) => {
    const token = localStorage.getItem("token")
    if (token) {
      req.headers.Authorization = `Bearer ${token}`
    }
    return req
  },
  (error) => Promise.reject(error)
)

// ── Response Interceptor — 401 pe auto logout ─────────────────────────────────
API.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Token expire ho gaya — logout karo
      localStorage.removeItem("token")
      localStorage.removeItem("user")
      window.location.href = "/"
    }
    return Promise.reject(error)
  }
)

export default API
