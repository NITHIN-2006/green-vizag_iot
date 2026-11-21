import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import DashboardOverview from './pages/DashboardOverview';
import LiveAQIMonitor from './pages/LiveAQIMonitor';
import VizagMap from './pages/VizagMap';
import GreenCoverAnalysis from './pages/GreenCoverAnalysis';
import SensorNetwork from './pages/SensorNetwork';
import ReportsAnalytics from './pages/ReportsAnalytics';
// Placeholder for other routes: SatelliteMonitoring, Notifications, Settings
import NotFound from './pages/NotFound';

// Components (placeholders for now)
import Sidebar from './components/Sidebar';
import TopNav from './components/TopNav';

const AppLayout = ({ children }: { children: React.ReactNode }) => (
  <div className="flex min-h-screen bg-off-white text-text">
    {/* Sidebar */}
    <Sidebar />

    {/* Main Content Area */}
    <div className="flex-1 flex flex-col overflow-hidden">
      {/* Top Navigation */}
      <TopNav />

      {/* Page Content */}
      <main className="flex-1 p-4 md:p-8 overflow-y-auto">
        {children}
      </main>
    </div>
  </div>
);

function App() {
  return (
    <Router>
      <AppLayout>
        <Routes>
          <Route path="/" element={<DashboardOverview />} />
          <Route path="/aqi" element={<LiveAQIMonitor />} />
          <Route path="/map" element={<VizagMap />} />
          <Route path="/green-cover" element={<GreenCoverAnalysis />} />
          <Route path="/sensors" element={<SensorNetwork />} />
          <Route path="/reports" element={<ReportsAnalytics />} />
          {/* Add routes for SatelliteMonitoring, Notifications, Settings here */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </AppLayout>
    </Router>
  );
}

export default App;