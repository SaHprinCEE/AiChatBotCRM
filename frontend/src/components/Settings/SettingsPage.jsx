import React, { useState, useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { updateProfile, updateNotifications, updatePreferences, receiveEmail } from '../../store/slices/userSlice';
import useTranslation from '../../hooks/useTranslation';
import './SettingsPage.css';
import { FiUser, FiBell, FiLock, FiGlobe, FiCheckCircle } from 'react-icons/fi';

export default function SettingsPage() {
  const dispatch = useDispatch();
  const user = useSelector((state) => state.user);
  const { t } = useTranslation();

  const [activeTab, setActiveTab] = useState('profile');
  const [isSaving, setIsSaving] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);

  const [formData, setFormData] = useState({
    name: user.name,
    email: user.email,
    territory: user.territory,
    notifications: { ...user.notifications },
    preferences: { ...user.preferences },
  });

  useEffect(() => {
    setFormData({
      name: user.name,
      email: user.email,
      territory: user.territory,
      notifications: { ...user.notifications },
      preferences: { ...user.preferences },
    });
  }, [user]);

  const [mockEmail, setMockEmail] = useState(null);

  const handleSave = () => {
    setIsSaving(true);
    // Mock save delay
    setTimeout(() => {
      if (activeTab === 'profile') {
        dispatch(updateProfile({ name: formData.name, email: formData.email, territory: formData.territory }));
      } else if (activeTab === 'notifications') {
        dispatch(updateNotifications(formData.notifications));
        if (formData.notifications.email) {
          const emailData = {
            from: 'CRM Pro System',
            subject: 'Notification Settings Updated',
            body: `Hi ${user.name},\n\nYour email notification preferences have been successfully updated. You will now receive alerts at this address.\n\nBest,\nCRM Pro Team`
          };
          setMockEmail({ to: user.email, ...emailData });
          dispatch(receiveEmail(emailData));
          setTimeout(() => setMockEmail(null), 8000);
        }
      } else if (activeTab === 'preferences') {
        dispatch(updatePreferences(formData.preferences));
      } else if (activeTab === 'security') {
        // Clear password fields after a simulated update
        setFormData({...formData, currentPassword: '', newPassword: ''});
      }

      setIsSaving(false);
      setShowSuccess(true);
      setTimeout(() => setShowSuccess(false), 3000);
    }, 800);
  };

  const renderContent = () => {
    if (activeTab === 'profile') {
      return (
        <>
          <h2 className="panel-title">{t('profileInfo')}</h2>
          <div className="settings-form">
            <div className="form-group">
              <label>{t('fullName')}</label>
              <input 
                type="text" 
                value={formData.name} 
                onChange={(e) => setFormData({...formData, name: e.target.value})} 
                className="settings-input" 
              />
            </div>
            
            <div className="form-group">
              <label>{t('emailAddress')}</label>
              <input 
                type="email" 
                value={formData.email} 
                onChange={(e) => setFormData({...formData, email: e.target.value})} 
                className="settings-input" 
              />
            </div>
            
            <div className="form-group">
              <label>{t('role')}</label>
              <input type="text" value={user.role} disabled className="settings-input disabled" />
            </div>

            <div className="form-group">
              <label>{t('territory')}</label>
              <select 
                className="settings-input" 
                value={formData.territory} 
                onChange={(e) => setFormData({...formData, territory: e.target.value})}
              >
                <option value="North India">North India</option>
                <option value="South India">South India</option>
                <option value="East India">East India</option>
                <option value="West India">West India</option>
              </select>
            </div>

            <div className="settings-actions">
              <button className="btn-primary" onClick={handleSave} disabled={isSaving}>
                {isSaving ? t('saving') : t('saveChanges')}
              </button>
              {showSuccess && <span className="success-msg"><FiCheckCircle /> {t('successMsg')}</span>}
            </div>
          </div>
        </>
      );
    }
    
    if (activeTab === 'notifications') {
      return (
        <>
          <h2 className="panel-title">{t('notifications')}</h2>
          <div className="settings-form">
            <div className="form-group checkbox-group">
              <input 
                type="checkbox" 
                id="emailNotif" 
                checked={formData.notifications.email} 
                onChange={(e) => setFormData({...formData, notifications: {...formData.notifications, email: e.target.checked}})} 
              />
              <label htmlFor="emailNotif">{t('receiveEmailNotif')}</label>
            </div>
            <div className="form-group checkbox-group">
              <input 
                type="checkbox" 
                id="pushNotif" 
                checked={formData.notifications.push} 
                onChange={(e) => setFormData({...formData, notifications: {...formData.notifications, push: e.target.checked}})} 
              />
              <label htmlFor="pushNotif">{t('receivePushNotif')}</label>
            </div>
            
            <div className="settings-actions">
              <button className="btn-primary" onClick={handleSave} disabled={isSaving}>
                {isSaving ? t('saving') : t('savePreferences')}
              </button>
              <button 
                className="btn-secondary" 
                type="button"
                onClick={() => {
                  const emailData = {
                    from: 'CRM Pro Support',
                    subject: 'Test Email from CRM Pro',
                    body: `Hi ${user.name},\n\nThis is a test email to confirm that your notification system is working correctly.\n\nYou have enabled email notifications.\n\nBest,\nCRM Pro Team`
                  };
                  setMockEmail({ to: user.email, ...emailData });
                  dispatch(receiveEmail(emailData));
                  setTimeout(() => setMockEmail(null), 8000);
                }}
                disabled={!formData.notifications.email}
              >
                Send Test Email
              </button>
              {showSuccess && <span className="success-msg"><FiCheckCircle /> {t('successMsg')}</span>}
            </div>
          </div>
        </>
      );
    }

    if (activeTab === 'security') {
      return (
        <>
          <h2 className="panel-title">{t('security')}</h2>
          <div className="settings-form">
            <div className="form-group">
              <label>{t('currentPassword')}</label>
              <input 
                type="password" 
                value={formData.currentPassword || ''}
                onChange={(e) => setFormData({...formData, currentPassword: e.target.value})}
                className="settings-input" 
              />
            </div>
            <div className="form-group">
              <label>{t('newPassword')}</label>
              <input 
                type="password" 
                value={formData.newPassword || ''}
                onChange={(e) => setFormData({...formData, newPassword: e.target.value})}
                className="settings-input" 
              />
            </div>
            
            <div className="settings-actions">
              <button className="btn-primary" onClick={handleSave} disabled={isSaving || !formData.newPassword || !formData.currentPassword}>
                {isSaving ? t('saving') : t('updatePassword')}
              </button>
              {showSuccess && <span className="success-msg"><FiCheckCircle /> {t('successMsg')}</span>}
            </div>
          </div>
        </>
      );
    }

    if (activeTab === 'preferences') {
      return (
        <>
          <h2 className="panel-title">{t('preferences')}</h2>
          <div className="settings-form">
            <div className="form-group">
              <label>{t('theme')}</label>
              <select 
                className="settings-input"
                value={formData.preferences.theme}
                onChange={(e) => setFormData({...formData, preferences: {...formData.preferences, theme: e.target.value}})}
              >
                <option value="System Default">{t('systemDefault')}</option>
                <option value="Light Mode">{t('lightMode')}</option>
                <option value="Dark Mode">{t('darkMode')}</option>
              </select>
            </div>
            <div className="form-group">
              <label>{t('language')}</label>
              <select 
                className="settings-input"
                value={formData.preferences.language}
                onChange={(e) => setFormData({...formData, preferences: {...formData.preferences, language: e.target.value}})}
              >
                <option value="English">English</option>
                <option value="Hindi">Hindi</option>
                <option value="Spanish">Spanish</option>
              </select>
            </div>
            
            <div className="settings-actions">
              <button className="btn-primary" onClick={handleSave} disabled={isSaving}>
                {isSaving ? t('saving') : t('savePreferences')}
              </button>
              {showSuccess && <span className="success-msg"><FiCheckCircle /> {t('successMsg')}</span>}
            </div>
          </div>
        </>
      );
    }
  };

  return (
    <div className="settings-page animate-fade-in">
      <div className="page-header">
        <h1 className="page-title">{t('settings')}</h1>
        <p className="page-subtitle">{t('manageAccount')}</p>
      </div>

      <div className="settings-layout">
        <div className="settings-sidebar">
          <div className={`settings-nav-item ${activeTab === 'profile' ? 'active' : ''}`} onClick={() => setActiveTab('profile')}>
            <FiUser /> {t('profile')}
          </div>
          <div className={`settings-nav-item ${activeTab === 'notifications' ? 'active' : ''}`} onClick={() => setActiveTab('notifications')}>
            <FiBell /> {t('notifications')}
          </div>
          <div className={`settings-nav-item ${activeTab === 'security' ? 'active' : ''}`} onClick={() => setActiveTab('security')}>
            <FiLock /> {t('security')}
          </div>
          <div className={`settings-nav-item ${activeTab === 'preferences' ? 'active' : ''}`} onClick={() => setActiveTab('preferences')}>
            <FiGlobe /> {t('preferences')}
          </div>
        </div>

        <div className="settings-content glass-panel">
          {renderContent()}
        </div>
      </div>

      {mockEmail && (
        <div className="mock-email-popup glass-panel">
          <div className="mock-email-header">
            <h4><FiBell /> {t('notifications')} (Simulated)</h4>
            <span className="mock-email-close" onClick={() => setMockEmail(null)}>&times;</span>
          </div>
          <div className="mock-email-content">
            <div className="mock-email-field">
              <div className="mock-email-label">To:</div>
              <div className="mock-email-value">{mockEmail.to}</div>
            </div>
            <div className="mock-email-field">
              <div className="mock-email-label">Subject:</div>
              <div className="mock-email-value">{mockEmail.subject}</div>
            </div>
            <div className="mock-email-body">
              {mockEmail.body}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
