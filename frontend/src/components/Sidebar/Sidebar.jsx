import { useState } from 'react'
import { useSelector } from 'react-redux'
import { FiHome, FiUsers, FiMessageSquare, FiCalendar, FiBarChart2, FiFileText, FiSettings, FiMail, FiMenu } from 'react-icons/fi'
import useTranslation from '../../hooks/useTranslation'
import './Sidebar.css'

export default function Sidebar({ active, setActive, isCollapsed, setIsCollapsed }) {
  const user = useSelector((state) => state.user)
  const { t } = useTranslation();
  const unreadCount = user.emails?.filter(e => !e.read).length || 0;

  const getInitials = (name) => {
    return name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase()
  }

  const navItems = [
    { id: 'dashboard', label: t('dashboard'), icon: <FiHome /> },
    { id: 'hcps', label: t('hcps'), icon: <FiUsers /> },
    { id: 'interactions', label: t('logInteraction'), icon: <FiMessageSquare /> },
    { id: 'history', label: t('interactionHistory'), icon: <FiFileText /> },
    { id: 'mail', label: t('inbox') || 'Inbox', icon: <FiMail />, badge: unreadCount },
    { id: 'calendar', label: t('calendar'), icon: <FiCalendar /> },
    { id: 'analytics', label: t('analytics'), icon: <FiBarChart2 /> },
  ]

  return (
    <aside className={`sidebar ${isCollapsed ? 'collapsed' : ''}`} id="sidebar-nav">
      <div className="sidebar-header">
        <div className="sidebar-logo">
          <div className="sidebar-logo-icon">AI</div>
          {!isCollapsed && (
            <div className="sidebar-logo-text">
              <span className="sidebar-logo-title">CRM Pro</span>
              <span className="sidebar-logo-subtitle">HCP Module</span>
            </div>
          )}
        </div>
        <button 
          className="sidebar-toggle-btn" 
          onClick={() => setIsCollapsed(!isCollapsed)}
          title={isCollapsed ? "Expand Menu" : "Collapse Menu"}
        >
          <FiMenu />
        </button>
      </div>

      <nav className="sidebar-nav">
        {!isCollapsed && <div className="sidebar-section-label">{t('mainMenu')}</div>}
        {navItems.map((item) => (
          <div
            key={item.id}
            className={`sidebar-item ${active === item.id ? 'active' : ''}`}
            onClick={() => setActive(item.id)}
            id={`nav-${item.id}`}
            title={isCollapsed ? item.label : ''}
          >
            <span className="sidebar-item-icon">{item.icon}</span>
            {!isCollapsed && <span>{item.label}</span>}
            {item.badge > 0 && (
              <span className={`sidebar-badge ${isCollapsed ? 'badge-mini' : ''}`}>
                {isCollapsed ? '' : item.badge}
              </span>
            )}
          </div>
        ))}

        {!isCollapsed && <div className="sidebar-section-label">{t('system')}</div>}
        <div 
          className={`sidebar-item ${active === 'settings' ? 'active' : ''}`} 
          id="nav-settings"
          onClick={() => setActive('settings')}
          title={isCollapsed ? t('settings') : ''}
        >
          <span className="sidebar-item-icon"><FiSettings /></span>
          {!isCollapsed && <span>{t('settings')}</span>}
        </div>
      </nav>

      <div className="sidebar-footer">
        <div className="sidebar-user">
          <div className="sidebar-avatar">{getInitials(user.name)}</div>
          {!isCollapsed && (
            <div className="sidebar-user-info">
              <span className="sidebar-user-name">{user.name}</span>
              <span className="sidebar-user-role">{t('role')}: {user.role}</span>
            </div>
          )}
        </div>
      </div>
    </aside>
  )
}
