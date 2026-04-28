import { BrowserRouter as Router, Routes, Route } from 'react-router-dom'
import Navbar from './components/Navbar'
import Dashboard from './pages/Dashboard'
import ShipmentsPage from './pages/ShipmentsPage'
import PredictionsPage from './pages/PredictionsPage'
import RoutesPage from './pages/RoutesPage'
import AlertsPage from './pages/AlertsPage'
import AssistantPage from './pages/AssistantPage'

export default function App() {
  return (
    <Router>
      <div className="min-h-screen flex" style={{ background: '#020817' }}>
        <Navbar />
        <main className="flex-1 overflow-auto" style={{ marginLeft: '256px', padding: '24px' }}>
          <Routes>
            <Route path="/"            element={<Dashboard />} />
            <Route path="/shipments"   element={<ShipmentsPage />} />
            <Route path="/predictions" element={<PredictionsPage />} />
            <Route path="/routes"      element={<RoutesPage />} />
            <Route path="/alerts"      element={<AlertsPage />} />
            <Route path="/assistant"   element={<AssistantPage />} />
          </Routes>
        </main>
      </div>
    </Router>
  )
}
