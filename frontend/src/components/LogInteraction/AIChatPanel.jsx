import { useState, useRef, useEffect } from 'react'
import { useSelector, useDispatch } from 'react-redux'
import { sendMessage, addUserMessage, clearChat } from '../../store/slices/chatSlice.js'
import { setAiSuggestions } from '../../store/slices/interactionSlice.js'
import './AIChatPanel.css'

export default function AIChatPanel() {
  const dispatch = useDispatch()
  const { messages, conversationId, isLoading, lastSuggestions } = useSelector((state) => state.chat)
  const [input, setInput] = useState('')
  const messagesEndRef = useRef(null)

  // Auto-scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, isLoading])

  // Push AI suggestions to interaction form
  useEffect(() => {
    if (lastSuggestions.length > 0) {
      dispatch(setAiSuggestions(lastSuggestions))
    }
  }, [lastSuggestions, dispatch])

  const handleSend = () => {
    const trimmed = input.trim()
    if (!trimmed || isLoading) return

    dispatch(addUserMessage(trimmed))
    dispatch(sendMessage({ message: trimmed, conversationId }))
    setInput('')
  }

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  const formatTime = (timestamp) => {
    const date = new Date(timestamp)
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  }

  return (
    <div className="card ai-chat-panel" id="ai-chat-panel">
      {/* Header */}
      <div className="ai-chat-header">
        <div className="ai-chat-icon">🤖</div>
        <div className="ai-chat-header-text">
          <span className="ai-chat-title">AI Assistant</span>
          <span className="ai-chat-subtitle">Log interaction via chat</span>
        </div>
      </div>

      {/* Messages */}
      <div className="ai-chat-messages" id="ai-chat-messages">
        {messages.length === 0 && (
          <div className="chat-example">
            Log interaction details here (e.g., "Met Dr. Smith, discussed Product X efficacy, positive sentiment, shared brochure") or ask for help.
          </div>
        )}

        {messages.map((msg, idx) => (
          <div key={idx} className={`chat-message ${msg.role}`}>
            <div className={`chat-bubble ${msg.isError ? 'error' : ''}`}>
              {msg.content}
            </div>

            {msg.toolCalls && msg.toolCalls.length > 0 && (
              <div className="chat-tool-calls">
                {msg.toolCalls.map((tc, i) => (
                  <span key={i} className="tool-call-badge">{tc.tool}</span>
                ))}
              </div>
            )}

            <span className="chat-timestamp">{formatTime(msg.timestamp)}</span>
          </div>
        ))}

        {isLoading && (
          <div className="chat-message assistant">
            <div className="typing-indicator">
              <div className="typing-dot" />
              <div className="typing-dot" />
              <div className="typing-dot" />
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="ai-chat-input-row">
        <input
          type="text"
          className="ai-chat-input"
          placeholder="Describe interaction..."
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          disabled={isLoading}
          id="ai-chat-input"
        />
        <button
          className="ai-chat-send-btn"
          onClick={handleSend}
          disabled={isLoading || !input.trim()}
          id="ai-chat-send-btn"
        >
          <span className="ai-chat-send-icon">🤖</span>
          Log
        </button>
      </div>
    </div>
  )
}
