import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'
import api from '../../services/api.js'

export const sendMessage = createAsyncThunk('chat/sendMessage', async ({ message, conversationId }) => {
  const response = await api.post('/api/agent/chat', {
    message,
    conversation_id: conversationId,
  })
  return response.data
})

const chatSlice = createSlice({
  name: 'chat',
  initialState: {
    messages: [],
    conversationId: `session-${Date.now()}`,
    isLoading: false,
    error: null,
    lastToolCalls: [],
    lastSuggestions: [],
  },
  reducers: {
    addUserMessage: (state, action) => {
      state.messages.push({
        role: 'user',
        content: action.payload,
        timestamp: new Date().toISOString(),
      })
    },
    clearChat: (state) => {
      state.messages = []
      state.conversationId = `session-${Date.now()}`
      state.lastToolCalls = []
      state.lastSuggestions = []
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(sendMessage.pending, (state) => {
        state.isLoading = true
        state.error = null
      })
      .addCase(sendMessage.fulfilled, (state, action) => {
        state.isLoading = false
        const { response, tool_calls, suggestions } = action.payload
        state.messages.push({
          role: 'assistant',
          content: response,
          toolCalls: tool_calls || [],
          timestamp: new Date().toISOString(),
        })
        state.lastToolCalls = tool_calls || []
        state.lastSuggestions = suggestions || []
      })
      .addCase(sendMessage.rejected, (state, action) => {
        state.isLoading = false
        state.error = action.error.message
        state.messages.push({
          role: 'assistant',
          content: 'Sorry, I encountered an error. Please try again.',
          isError: true,
          timestamp: new Date().toISOString(),
        })
      })
  },
})

export const { addUserMessage, clearChat } = chatSlice.actions
export default chatSlice.reducer
