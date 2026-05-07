import { useState, useEffect } from 'react'
import { useSelector } from 'react-redux'
import Sidebar from './components/Sidebar/Sidebar.jsx'
import LogInteractionPage from './components/LogInteraction/LogInteractionPage.jsx'
import DashboardPage from './components/Dashboard/DashboardPage.jsx'
import HCPsPage from './components/HCPs/HCPsPage.jsx'
import HistoryPage from './components/History/HistoryPage.jsx'
import CalendarPage from './components/Calendar/CalendarPage.jsx'
import AnalyticsPage from './components/Analytics/AnalyticsPage.jsx'
import SettingsPage from './components/Settings/SettingsPage.jsx'
import MailPage from './components/Mail/MailPage.jsx'
import './App.css'

function App() {
  const [activePage, setActivePage] = useState('interactions')
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false)
  const themePreference = useSelector((state) => state.user.preferences?.theme) || 'System Default'

  useEffect(() => {
    const isDarkMode = themePreference === 'Dark Mode' || 
      (themePreference === 'System Default' && window.matchMedia('(prefers-color-scheme: dark)').matches)
    
    if (isDarkMode) {
      document.body.classList.add('dark-theme')
    } else {
      document.body.classList.remove('dark-theme')
    }
  }, [themePreference])

  const renderPage = () => {
    switch (activePage) {
      case 'dashboard': return <DashboardPage />;
      case 'hcps': return <HCPsPage setActivePage={setActivePage} />;
      case 'interactions': return <LogInteractionPage />;
      case 'history': return <HistoryPage />;
      case 'calendar': return <CalendarPage />;
      case 'analytics': return <AnalyticsPage />;
      case 'mail': return <MailPage />;
      case 'settings': return <SettingsPage />;
      default: return <LogInteractionPage />;
    }
  };

  return (
    <div className={`app-layout ${isSidebarCollapsed ? 'collapsed' : ''}`}>
      <Sidebar 
        active={activePage} 
        setActive={setActivePage} 
        isCollapsed={isSidebarCollapsed}
        setIsCollapsed={setIsSidebarCollapsed}
      />
      <main className="app-main">
        {renderPage()}
      </main>
    </div>
  )
}

export default App
