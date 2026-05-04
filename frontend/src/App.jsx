import Sidebar from './components/Sidebar/Sidebar.jsx'
import LogInteractionPage from './components/LogInteraction/LogInteractionPage.jsx'
import './App.css'

function App() {
  return (
    <div className="app-layout">
      <Sidebar />
      <main className="app-main">
        <LogInteractionPage />
      </main>
    </div>
  )
}

export default App
