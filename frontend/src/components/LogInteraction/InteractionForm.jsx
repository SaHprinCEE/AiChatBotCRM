import { useState, useRef, useEffect } from 'react'
import { useSelector, useDispatch } from 'react-redux'
import { FiMic, FiSearch, FiPlus, FiX } from 'react-icons/fi'
import {
  updateFormField, resetForm, submitInteraction,
  addAttendee, removeAttendee,
  addMaterial, removeMaterial,
  addSample, removeSample,
  setAiSuggestions,
} from '../../store/slices/interactionSlice.js'
import './InteractionForm.css'

const INTERACTION_TYPES = ['Meeting', 'Call', 'Email', 'Video Call', 'Conference']
const SENTIMENTS = [
  { value: 'Positive', emoji: '😊' },
  { value: 'Neutral', emoji: '😐' },
  { value: 'Negative', emoji: '🙁' },
]

export default function InteractionForm() {
  const dispatch = useDispatch()
  const { form, hcps, materials, samples, submitStatus, aiSuggestions } = useSelector((state) => state.interaction)

  const [hcpSearch, setHcpSearch] = useState('')
  const [showHcpDropdown, setShowHcpDropdown] = useState(false)
  const [attendeeInput, setAttendeeInput] = useState('')
  const [showMaterialsDropdown, setShowMaterialsDropdown] = useState(false)
  const [showSamplesDropdown, setShowSamplesDropdown] = useState(false)

  const attendeeRef = useRef(null)

  // Sync search field with Redux state (e.g., when scheduling from HCP page)
  useEffect(() => {
    if (form.hcp_name) {
      setHcpSearch(form.hcp_name)
    }
  }, [form.hcp_name])

  // ─── HCP Selection ──────────────────────────────────────
  const filteredHcps = hcps.filter(h =>
    h.name.toLowerCase().includes(hcpSearch.toLowerCase())
  )

  const handleHcpSelect = (hcp) => {
    dispatch(updateFormField({ field: 'hcp_id', value: hcp.id }))
    dispatch(updateFormField({ field: 'hcp_name', value: hcp.name }))
    setHcpSearch(hcp.name)
    setShowHcpDropdown(false)
  }

  // ─── Attendees ──────────────────────────────────────────
  const handleAttendeeKeyDown = (e) => {
    if (e.key === 'Enter' && attendeeInput.trim()) {
      e.preventDefault()
      dispatch(addAttendee(attendeeInput.trim()))
      setAttendeeInput('')
    }
  }

  // ─── Submit ─────────────────────────────────────────────
  const handleSubmit = (e) => {
    e.preventDefault()
    if ((!form.hcp_id && !form.hcp_name) || !form.interaction_type || !form.date || !form.time || !form.topics_discussed.trim() || !form.outcomes.trim() || !form.follow_up_actions.trim()) {
      alert('Please fill out all required fields')
      return
    }
    const payload = { ...form }
    if (!payload.hcp_id) {
      payload.hcp_id = null
    }
    dispatch(submitInteraction(payload))
  }

  // ─── Default suggestions ───────────────────────────────
  const defaultSuggestions = [
    'Schedule follow-up meeting in 2 weeks',
    'Send OncoBoost Phase III PDF',
    'Add Dr. Sharma to advisory board invite list',
  ]

  const suggestions = aiSuggestions.length > 0 ? aiSuggestions : defaultSuggestions

  return (
    <form className="card interaction-form-card" onSubmit={handleSubmit} id="interaction-form">
      <h2 className="form-section-title">Interaction Details</h2>

      {/* Row 1: HCP Name + Interaction Type */}
      <div className="form-row">
        <div className="form-group">
          <label htmlFor="hcp-name">HCP Name <span style={{ color: 'red' }}>*</span></label>
          <div className="hcp-search-wrapper">
            <input
              type="text"
              id="hcp-name"
              placeholder="Search or select HCP..."
              value={hcpSearch}
              onChange={(e) => {
                setHcpSearch(e.target.value)
                dispatch(updateFormField({ field: 'hcp_name', value: e.target.value }))
                dispatch(updateFormField({ field: 'hcp_id', value: '' }))
                setShowHcpDropdown(true)
              }}
              onFocus={() => setShowHcpDropdown(true)}
              onBlur={() => setTimeout(() => setShowHcpDropdown(false), 200)}
              autoComplete="off"
            />
            {showHcpDropdown && filteredHcps.length > 0 && (
              <div className="hcp-dropdown" id="hcp-dropdown">
                {filteredHcps.map((hcp) => (
                  <div
                    key={hcp.id}
                    className="hcp-dropdown-item"
                    onMouseDown={() => handleHcpSelect(hcp)}
                  >
                    <span className="hcp-dropdown-name">{hcp.name}</span>
                    <span className="hcp-dropdown-detail">
                      {hcp.specialty} • {hcp.institution}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="form-group">
          <label htmlFor="interaction-type">Interaction Type <span style={{ color: 'red' }}>*</span></label>
          <select
            id="interaction-type"
            value={form.interaction_type}
            onChange={(e) => dispatch(updateFormField({ field: 'interaction_type', value: e.target.value }))}
          >
            {INTERACTION_TYPES.map((type) => (
              <option key={type} value={type}>{type}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Row 2: Date + Time */}
      <div className="form-row">
        <div className="form-group">
          <label htmlFor="interaction-date">Date <span style={{ color: 'red' }}>*</span></label>
          <input
            type="date"
            id="interaction-date"
            value={form.date}
            onChange={(e) => dispatch(updateFormField({ field: 'date', value: e.target.value }))}
          />
        </div>
        <div className="form-group">
          <label htmlFor="interaction-time">Time <span style={{ color: 'red' }}>*</span></label>
          <input
            type="time"
            id="interaction-time"
            value={form.time}
            onChange={(e) => dispatch(updateFormField({ field: 'time', value: e.target.value }))}
          />
        </div>
      </div>

      {/* Attendees */}
      <div className="form-row-full">
        <label>Attendees</label>
        <div className="tags-input-wrapper" onClick={() => attendeeRef.current?.focus()}>
          {form.attendees.map((attendee) => (
            <span key={attendee} className="tag-chip">
              {attendee}
              <button type="button" className="tag-chip-remove" onClick={() => dispatch(removeAttendee(attendee))}>×</button>
            </span>
          ))}
          <input
            ref={attendeeRef}
            type="text"
            className="tags-input"
            placeholder="Enter names or search..."
            value={attendeeInput}
            onChange={(e) => setAttendeeInput(e.target.value)}
            onKeyDown={handleAttendeeKeyDown}
            id="attendees-input"
          />
        </div>
      </div>

      {/* Topics Discussed */}
      <div className="form-row-full">
        <label htmlFor="topics-discussed">Topics Discussed <span style={{ color: 'red' }}>*</span></label>
        <div className="topics-wrapper">
          <textarea
            id="topics-discussed"
            placeholder="Enter key discussion points..."
            value={form.topics_discussed}
            onChange={(e) => dispatch(updateFormField({ field: 'topics_discussed', value: e.target.value }))}
            rows={3}
          />
          <FiMic className="mic-icon" title="Voice input" />
        </div>
      </div>

      {/* Voice Note Button */}
      <button type="button" className="voice-note-btn" id="voice-note-btn">
        <span>✨</span> Summarize from Voice Note (Requires Consent)
      </button>

      {/* Materials Shared / Samples Distributed */}
      <div className="form-row-full">
        <label style={{ marginBottom: '8px', fontSize: '0.85rem' }}>Materials Shared / Samples Distributed</label>

        {/* Materials */}
        <div className="materials-section">
          <div className="materials-section-header">
            <span className="materials-section-title">Materials Shared</span>
            <div style={{ position: 'relative' }}>
              <button
                type="button"
                className="materials-section-btn"
                onClick={() => setShowMaterialsDropdown(!showMaterialsDropdown)}
                id="add-material-btn"
              >
                <FiSearch size={13} /> Search/Add
              </button>
              {showMaterialsDropdown && (
                <div className="materials-dropdown">
                  {materials.map((m) => (
                    <div
                      key={m.id}
                      className="materials-dropdown-item"
                      onClick={() => {
                        dispatch(addMaterial(m.name))
                        setShowMaterialsDropdown(false)
                      }}
                    >
                      {m.name}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
          {form.materials_shared.length > 0 ? (
            <div className="materials-list">
              {form.materials_shared.map((mat) => (
                <span key={mat} className="tag-chip">
                  {mat}
                  <button type="button" className="tag-chip-remove" onClick={() => dispatch(removeMaterial(mat))}>×</button>
                </span>
              ))}
            </div>
          ) : (
            <span className="materials-empty">No materials added.</span>
          )}
        </div>

        {/* Samples */}
        <div className="materials-section">
          <div className="materials-section-header">
            <span className="materials-section-title">Samples Distributed</span>
            <div style={{ position: 'relative' }}>
              <button
                type="button"
                className="materials-section-btn"
                onClick={() => setShowSamplesDropdown(!showSamplesDropdown)}
                id="add-sample-btn"
              >
                <FiPlus size={13} /> Add Sample
              </button>
              {showSamplesDropdown && (
                <div className="materials-dropdown">
                  {samples.map((s) => (
                    <div
                      key={s.id}
                      className="materials-dropdown-item"
                      onClick={() => {
                        dispatch(addSample(s.name))
                        setShowSamplesDropdown(false)
                      }}
                    >
                      {s.name} ({s.product})
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
          {form.samples_distributed.length > 0 ? (
            <div className="materials-list">
              {form.samples_distributed.map((smp) => (
                <span key={smp} className="tag-chip">
                  {smp}
                  <button type="button" className="tag-chip-remove" onClick={() => dispatch(removeSample(smp))}>×</button>
                </span>
              ))}
            </div>
          ) : (
            <span className="materials-empty">No samples added.</span>
          )}
        </div>
      </div>

      {/* Sentiment */}
      <div className="sentiment-section">
        <label>Observed/Inferred HCP Sentiment</label>
        <div className="sentiment-options" id="sentiment-options">
          {SENTIMENTS.map(({ value, emoji }) => (
            <label key={value} className="sentiment-option">
              <input
                type="radio"
                name="sentiment"
                className="sentiment-radio"
                value={value}
                checked={form.sentiment === value}
                onChange={(e) => dispatch(updateFormField({ field: 'sentiment', value: e.target.value }))}
              />
              <span className="sentiment-emoji">{emoji}</span>
              <span className="sentiment-label">{value}</span>
            </label>
          ))}
        </div>
      </div>

      {/* Outcomes */}
      <div className="form-row-full">
        <label htmlFor="outcomes">Outcomes <span style={{ color: 'red' }}>*</span></label>
        <textarea
          id="outcomes"
          placeholder="Key outcomes or agreements..."
          value={form.outcomes}
          onChange={(e) => dispatch(updateFormField({ field: 'outcomes', value: e.target.value }))}
          rows={2}
        />
      </div>

      {/* Follow-up Actions */}
      <div className="form-row-full">
        <label htmlFor="follow-up-actions">Follow-up Actions <span style={{ color: 'red' }}>*</span></label>
        <textarea
          id="follow-up-actions"
          placeholder="Enter next steps or tasks..."
          value={form.follow_up_actions}
          onChange={(e) => dispatch(updateFormField({ field: 'follow_up_actions', value: e.target.value }))}
          rows={2}
        />
      </div>

      {/* AI Suggested Follow-ups */}
      <div className="ai-suggestions" id="ai-suggestions">
        <div className="ai-suggestions-title">AI Suggested Follow-ups:</div>
        {suggestions.map((suggestion, idx) => (
          <div
            key={idx}
            className="ai-suggestion-item"
            onClick={() => {
              const current = form.follow_up_actions
              const newVal = current ? `${current}\n• ${suggestion}` : `• ${suggestion}`
              dispatch(updateFormField({ field: 'follow_up_actions', value: newVal }))
            }}
          >
            <span className="ai-suggestion-prefix">+</span>
            <span>{suggestion}</span>
          </div>
        ))}
      </div>

      {/* Submit */}
      <div className="form-submit-row">
        <button
          type="button"
          className="btn btn-secondary btn-reset"
          onClick={() => {
            dispatch(resetForm())
            setHcpSearch('')
          }}
          id="reset-form-btn"
        >
          Reset
        </button>
        <button
          type="submit"
          className="btn btn-primary btn-submit"
          disabled={submitStatus === 'loading'}
          id="submit-interaction-btn"
        >
          {submitStatus === 'loading' ? (
            <>
              <div className="btn-spinner" />
              Saving...
            </>
          ) : (
            <>💾 Save Interaction</>
          )}
        </button>
      </div>
    </form>
  )
}
