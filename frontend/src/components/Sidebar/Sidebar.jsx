import { useState } from 'react'
import { FiHome, FiUsers, FiMessageSquare, FiCalendar, FiBarChart2, FiFileText, FiSettings } from 'react-icons/fi'
import './Sidebar.css'

const navItems = [
  { id: 'dashboard', label: 'Dashboard', icon: <FiHome /> },
  { id: 'hcps', label: 'HCPs', icon: <FiUsers /> },
  { id: 'interactions', label: 'Log Interaction', icon: <FiMessageSquare /> },
  { id: 'history', label: 'Interaction History', icon: <FiFileText /> },
  { id: 'calendar', label: 'Calendar', icon: <FiCalendar /> },
  { id: 'analytics', label: 'Analytics', icon: <FiBarChart2 /> },
]

export default function Sidebar() {
  const [active, setActive] = useState('interactions')

  return (
    <aside className="sidebar" id="sidebar-nav">
      <div className="sidebar-header">
        <div className="sidebar-logo">
          <div className="sidebar-logo-icon">AI</div>
          <div className="sidebar-logo-text">
            <span className="sidebar-logo-title">CRM Pro</span>
            <span className="sidebar-logo-subtitle">HCP Module</span>
          </div>
        </div>
      </div>

      <nav className="sidebar-nav">
        <div className="sidebar-section-label">Main Menu</div>
        {navItems.map((item) => (
          <div
            key={item.id}
            className={`sidebar-item ${active === item.id ? 'active' : ''}`}
            onClick={() => setActive(item.id)}
            id={`nav-${item.id}`}
          >
            <span className="sidebar-item-icon">{item.icon}</span>
            <span>{item.label}</span>
          </div>
        ))}

        <div className="sidebar-section-label">System</div>
        <div className="sidebar-item" id="nav-settings">
          <span className="sidebar-item-icon"><FiSettings /></span>
          <span>Settings</span>
        </div>
      </nav>

      <div className="sidebar-footer">
        <div className="sidebar-user">
          <div className="sidebar-avatar">RK</div>
          <div className="sidebar-user-info">
            <span className="sidebar-user-name">Rahul Kumar</span>
            <span className="sidebar-user-role">Field Representative</span>
          </div>
        </div>
      </div>
    </aside>
  )
}
