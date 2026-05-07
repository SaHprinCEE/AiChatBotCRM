import React, { useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { markAllAsRead, deleteEmail } from '../../store/slices/userSlice';
import useTranslation from '../../hooks/useTranslation';
import { FiMail, FiTrash2, FiSearch, FiStar, FiClock, FiAlertCircle } from 'react-icons/fi';
import './MailPage.css';

export default function MailPage() {
  const user = useSelector((state) => state.user);
  const emails = user.emails || [];
  const { t } = useTranslation();
  const dispatch = useDispatch();
  
  const [selectedEmail, setSelectedEmail] = useState(emails.length > 0 ? emails[0] : null);

  const handleMarkAllRead = () => {
    dispatch(markAllAsRead());
  };

  const handleDeleteEmail = () => {
    if (selectedEmail) {
      dispatch(deleteEmail(selectedEmail.id));
      setSelectedEmail(null);
    }
  };

  return (
    <div className="mail-page animate-fade-in">
      <div className="page-header">
        <h1 className="page-title">{t('inbox') || 'Inbox'}</h1>
        <div className="page-actions">
          <button className="btn-secondary btn-sm" onClick={handleMarkAllRead}>
            Mark all as read
          </button>
        </div>
      </div>

      <div className="mail-layout glass-panel">
        <div className="mail-list">
          <div className="mail-search">
            <FiSearch />
            <input type="text" placeholder="Search mail..." />
          </div>
          
          {emails.length === 0 ? (
            <div className="mail-empty">
              <FiMail size={40} />
              <p>Your inbox is empty</p>
            </div>
          ) : (
            emails.map((email) => (
              <div 
                key={email.id} 
                className={`mail-item ${selectedEmail?.id === email.id ? 'active' : ''} ${!email.read ? 'unread' : ''}`}
                onClick={() => setSelectedEmail(email)}
              >
                <div className="mail-item-header">
                  <span className="mail-from">{email.from}</span>
                  <span className="mail-time">{email.time}</span>
                </div>
                <div className="mail-subject">{email.subject}</div>
                <div className="mail-preview">{email.body.substring(0, 50)}...</div>
              </div>
            ))
          )}
        </div>

        <div className="mail-detail">
          {selectedEmail ? (
            <>
              <div className="mail-detail-header">
                <div className="mail-detail-title">
                  <h2>{selectedEmail.subject}</h2>
                  <div className="mail-detail-actions">
                    <FiStar />
                    <FiTrash2 onClick={handleDeleteEmail} style={{ cursor: 'pointer' }} />
                  </div>
                </div>
                <div className="mail-detail-info">
                  <div className="mail-detail-avatar">
                    {selectedEmail.from[0]}
                  </div>
                  <div className="mail-detail-meta">
                    <div className="mail-detail-from">
                      <strong>{selectedEmail.from}</strong> &lt;system@crmpro.ai&gt;
                    </div>
                    <div className="mail-detail-to">
                      to me ({user.email})
                    </div>
                  </div>
                  <div className="mail-detail-time">
                    <FiClock /> {selectedEmail.time}
                  </div>
                </div>
              </div>
              <div className="mail-detail-body">
                {selectedEmail.body}
              </div>
            </>
          ) : (
            <div className="mail-detail-empty">
              <FiMail size={48} />
              <p>Select an email to read</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
