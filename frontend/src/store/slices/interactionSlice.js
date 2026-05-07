import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'
import api from '../../services/api.js'

// Async thunks
export const fetchHCPs = createAsyncThunk('interaction/fetchHCPs', async (search) => {
  const response = await api.get('/api/hcps', { params: { search } })
  return response.data
})

export const fetchMaterials = createAsyncThunk('interaction/fetchMaterials', async (search) => {
  const response = await api.get('/api/interactions/materials/list', { params: { search } })
  return response.data
})

export const createHCP = createAsyncThunk('interaction/createHCP', async (hcpData) => {
  const response = await api.post('/api/hcps', hcpData)
  return response.data
})

export const deleteHCP = createAsyncThunk('interaction/deleteHCP', async (hcpId) => {
  await api.delete(`/api/hcps/${hcpId}`)
  return hcpId
})

export const fetchSamples = createAsyncThunk('interaction/fetchSamples', async (search) => {
  const response = await api.get('/api/interactions/samples/list', { params: { search } })
  return response.data
})

export const submitInteraction = createAsyncThunk('interaction/submit', async (formData) => {
  const response = await api.post('/api/interactions', formData)
  return response.data
})

export const fetchInteractions = createAsyncThunk('interaction/fetchAll', async (hcpId) => {
  const params = hcpId ? { hcp_id: hcpId } : {}
  const response = await api.get('/api/interactions', { params })
  return response.data
})

export const deleteInteraction = createAsyncThunk('interaction/delete', async (id) => {
  await api.delete(`/api/interactions/${id}`)
  return id
})

const today = new Date()
const dateStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`
const timeStr = `${String(today.getHours()).padStart(2, '0')}:${String(today.getMinutes()).padStart(2, '0')}`

const initialFormState = {
  hcp_id: '',
  hcp_name: '',
  interaction_type: 'Meeting',
  date: dateStr,
  time: timeStr,
  attendees: [],
  topics_discussed: '',
  materials_shared: [],
  samples_distributed: [],
  sentiment: 'Neutral',
  outcomes: '',
  follow_up_actions: '',
}

const interactionSlice = createSlice({
  name: 'interaction',
  initialState: {
    form: { ...initialFormState },
    hcps: [],
    materials: [],
    samples: [],
    interactions: [],
    aiSuggestions: [],
    submitStatus: 'idle', // idle | loading | succeeded | failed
    submitError: null,
    loadStatus: 'idle',
    showSuccess: false,
  },
  reducers: {
    updateFormField: (state, action) => {
      const { field, value } = action.payload
      state.form[field] = value
    },
    setFormData: (state, action) => {
      state.form = { ...state.form, ...action.payload }
    },
    resetForm: (state) => {
      state.form = { ...initialFormState }
      state.submitStatus = 'idle'
      state.submitError = null
      state.showSuccess = false
    },
    addAttendee: (state, action) => {
      if (!state.form.attendees.includes(action.payload)) {
        state.form.attendees.push(action.payload)
      }
    },
    removeAttendee: (state, action) => {
      state.form.attendees = state.form.attendees.filter(a => a !== action.payload)
    },
    addMaterial: (state, action) => {
      if (!state.form.materials_shared.includes(action.payload)) {
        state.form.materials_shared.push(action.payload)
      }
    },
    removeMaterial: (state, action) => {
      state.form.materials_shared = state.form.materials_shared.filter(m => m !== action.payload)
    },
    addSample: (state, action) => {
      if (!state.form.samples_distributed.includes(action.payload)) {
        state.form.samples_distributed.push(action.payload)
      }
    },
    removeSample: (state, action) => {
      state.form.samples_distributed = state.form.samples_distributed.filter(s => s !== action.payload)
    },
    setAiSuggestions: (state, action) => {
      state.aiSuggestions = action.payload
    },
    dismissSuccess: (state) => {
      state.showSuccess = false
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchHCPs.fulfilled, (state, action) => {
        state.hcps = action.payload
      })
      .addCase(createHCP.fulfilled, (state, action) => {
        state.hcps.unshift(action.payload)
      })
      .addCase(deleteHCP.fulfilled, (state, action) => {
        state.hcps = state.hcps.filter(hcp => hcp.id !== action.payload)
      })
      .addCase(fetchMaterials.fulfilled, (state, action) => {
        state.materials = action.payload
      })
      .addCase(fetchSamples.fulfilled, (state, action) => {
        state.samples = action.payload
      })
      .addCase(submitInteraction.pending, (state) => {
        state.submitStatus = 'loading'
        state.submitError = null
      })
      .addCase(submitInteraction.fulfilled, (state, action) => {
        state.submitStatus = 'succeeded'
        state.showSuccess = true
        state.interactions.unshift(action.payload)
      })
      .addCase(submitInteraction.rejected, (state, action) => {
        state.submitStatus = 'failed'
        state.submitError = action.error.message
      })
      .addCase(fetchInteractions.pending, (state) => {
        state.loadStatus = 'loading'
      })
      .addCase(fetchInteractions.fulfilled, (state, action) => {
        state.loadStatus = 'succeeded'
        state.interactions = action.payload
      })
      .addCase(deleteInteraction.fulfilled, (state, action) => {
        state.interactions = state.interactions.filter(i => i.id !== action.payload)
      })
  },
})

export const {
  updateFormField, setFormData, resetForm,
  addAttendee, removeAttendee,
  addMaterial, removeMaterial,
  addSample, removeSample,
  setAiSuggestions, dismissSuccess,
} = interactionSlice.actions

export default interactionSlice.reducer
