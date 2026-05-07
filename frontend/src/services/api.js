import axios from 'axios'

const api = axios.create({
  baseURL: `http://${window.location.hostname}:8000`,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 60000, // 60 second timeout for LLM calls
})

export default api
