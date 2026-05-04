import { useEffect } from 'react'
import { useSelector, useDispatch } from 'react-redux'
import { fetchHCPs, fetchMaterials, fetchSamples, dismissSuccess } from '../../store/slices/interactionSlice.js'
import InteractionForm from './InteractionForm.jsx'
import AIChatPanel from './AIChatPanel.jsx'
import './LogInteractionPage.css'

export default function LogInteractionPage() {
  const dispatch = useDispatch()
  const { showSuccess } = useSelector((state) => state.interaction)

  useEffect(() => {
    dispatch(fetchHCPs())
    dispatch(fetchMaterials())
    dispatch(fetchSamples())
  }, [dispatch])

  useEffect(() => {
    if (showSuccess) {
      const timer = setTimeout(() => dispatch(dismissSuccess()), 4000)
      return () => clearTimeout(timer)
    }
  }, [showSuccess, dispatch])

  return (
    <div className="log-interaction-page" id="log-interaction-page">
      <h1 className="page-title">Log HCP Interaction</h1>

      <div className="log-interaction-layout">
        <InteractionForm />
        <AIChatPanel />
      </div>

      {showSuccess && (
        <div className="success-toast" id="success-toast">
          <span>✅</span>
          <span>Interaction logged successfully!</span>
          <button className="success-toast-close" onClick={() => dispatch(dismissSuccess())}>×</button>
        </div>
      )}
    </div>
  )
}
