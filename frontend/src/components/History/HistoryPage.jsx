import React, { useEffect, useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { fetchInteractions, deleteInteraction } from '../../store/slices/interactionSlice';
import { FiTrash2, FiCalendar, FiMessageSquare, FiMail, FiPhone, FiX } from 'react-icons/fi';
import './HistoryPage.css';

export default function HistoryPage() {
  const dispatch = useDispatch();
  const { interactions, loadStatus } = useSelector((state) => state.interaction);

  const [itemToDelete, setItemToDelete] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    if (loadStatus === 'idle') {
      dispatch(fetchInteractions());
    }
  }, [dispatch, loadStatus]);

  const handleDeleteClick = (e, id, name) => {
    e.stopPropagation();
    setItemToDelete({ id, name });
  };

  const confirmDelete = async () => {
    if (itemToDelete && !isDeleting) {
      setIsDeleting(true);
      try {
        await dispatch(deleteInteraction(itemToDelete.id)).unwrap();
        setItemToDelete(null);
      } catch (err) {
        console.error("Failed to delete interaction:", err);
        alert("Failed to delete the record. Please try again.");
      } finally {
        setIsDeleting(false);
      }
    }
  };

  const getIcon = (type) => {
    switch(type?.toLowerCase()) {
      case 'meeting': return <FiMessageSquare />;
      case 'call': return <FiPhone />;
      case 'email': return <FiMail />;
      default: return <FiCalendar />;
    }
  };

  return (
    <div className="history-page animate-fade-in">
      <div className="page-header flex-between">
        <div>
          <h1 className="page-title">Interaction History</h1>
          <p className="page-subtitle">Review past meetings, calls, and emails.</p>
        </div>
      </div>

      <div className="history-timeline">
        {interactions.length === 0 && loadStatus === 'succeeded' ? (
          <div className="no-history glass-panel">
            <FiCalendar size={48} />
            <p>No interactions found.</p>
          </div>
        ) : (
          interactions.map((int) => (
            <div key={int.id} className="timeline-item glass-panel fade-in">
              <div className="timeline-date">
                <span className="date-day">{new Date(int.date).getDate()}</span>
                <span className="date-month">
                  {new Date(int.date).toLocaleString('default', { month: 'short' })}
                </span>
                <span className="date-year">{new Date(int.date).getFullYear()}</span>
                <span className="date-time">{int.time && int.time.substring(0, 5)}</span>
              </div>
              
              <div className="timeline-content">
                <div className="timeline-header">
                  <div className="hcp-info">
                    <div className="hcp-icon">{getIcon(int.interaction_type)}</div>
                    <h3>{int.hcp_name || `HCP ID: ${int.hcp_id}`}</h3>
                  </div>
                  <div className="header-actions">
                    <span className={`interaction-badge ${int.interaction_type.toLowerCase()}`}>
                      {int.interaction_type}
                    </span>
                    <button 
                      className="delete-history-btn" 
                      onClick={(e) => handleDeleteClick(e, int.id, int.hcp_name)}
                      title="Delete Record"
                    >
                      <FiTrash2 />
                    </button>
                  </div>
                </div>
                
                <p className="timeline-summary">{int.ai_summary || int.topics_discussed || "No details provided."}</p>
                
                <div className="timeline-meta">
                  {int.sentiment && (
                    <span className={`sentiment-indicator ${int.sentiment.toLowerCase()}`}>
                      Sentiment: {int.sentiment}
                    </span>
                  )}
                  {int.materials_shared?.length > 0 && (
                    <span className="meta-tag">Materials: {int.materials_shared.join(', ')}</span>
                  )}
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {itemToDelete && (
        <div className="modal-overlay" onClick={() => setItemToDelete(null)}>
          <div className="modal-content glass-panel shadow-xl slide-in-up" style={{ maxWidth: '400px' }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Confirm Deletion</h2>
              <button className="close-btn" onClick={() => setItemToDelete(null)}><FiX /></button>
            </div>
            <div className="form-body" style={{ padding: '24px' }}>
              <p style={{ color: 'var(--color-text-main)', marginBottom: '16px' }}>
                Are you sure you want to delete the interaction with <strong>{itemToDelete.name}</strong>?
              </p>
              <p style={{ fontSize: '0.85rem', color: 'var(--color-text-light)' }}>
                This action cannot be undone and will permanently remove this record from the history.
              </p>
            </div>
            <div className="modal-footer" style={{ background: 'var(--color-bg-secondary)', display: 'flex', justifyContent: 'flex-end', gap: '12px', padding: '16px 24px' }}>
              <button className="btn-secondary" onClick={() => !isDeleting && setItemToDelete(null)} disabled={isDeleting}>Cancel</button>
              <button 
                className="btn-primary" 
                style={{ 
                  backgroundColor: isDeleting ? '#9ca3af' : '#ef4444', 
                  borderColor: isDeleting ? '#9ca3af' : '#ef4444',
                  cursor: isDeleting ? 'not-allowed' : 'pointer'
                }} 
                onClick={confirmDelete}
                disabled={isDeleting}
              >
                {isDeleting ? 'Deleting...' : 'Delete Record'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
