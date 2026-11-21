import React, { useState, useEffect } from 'react';
import { TrendingUp, FileText, Calendar, Download } from 'lucide-react';
import { motion } from 'framer-motion';
import { fetchReadings } from '../services/apiService'; // Import API service

// --- Interface for type safety (derived from schemas.py) ---
interface ReportData {
  avgAqi: number;
  greenCoverLatest: number;
  sensorTotal: number;
  sensorOnline: number;
  aqiHistory: { date: string; aqi: number }[];
  greenCoverHistory: { date: string; coverage: number }[];
}

const ReportsAnalytics = () => {
  const [reportData, setReportData] = useState<ReportData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [dateRange, setDateRange] = useState('Last 30 Days');
  const [reportType, setReportType] = useState('AQI');

  useEffect(() => {
    const loadData = async () => {
      try {
        // Fetch a batch of readings to calculate averages and get history
        const readingsRes = await fetchReadings(100, 0);
        const items = readingsRes.data.items;

        if (items.length === 0) {
            throw new Error("No reading data available to generate reports.");
        }

        // --- Data Aggregation Logic (Simulated) ---
        const totalAqi = items.reduce((sum, item) => sum + item.server_aqi, 0);
        const avgAqi = Math.round(totalAqi / items.length);

        // Mock Green Cover data as it needs a separate endpoint
        const greenCoverLatest = 22.5;

        // Mock Sensor Data from /devices endpoint (assuming fetchDevices is available in scope)
        const devicesRes = await fetchDevices();
        const totalSensors = devicesRes.data.total;

        // Mock History (In a real app, these would come from dedicated /history endpoints)
        const mockAqiHistory = [
          { date: '2026-11-14', aqi: avgAqi },
          { date: '2026-11-13', aqi: 70 },
          { date: '2026-11-12', aqi: 85 },
        ];
        const mockGreenCoverHistory = [
          { date: '2026-10-01', coverage: 20.0 },
          { date: '2026-11-01', coverage: 21.5 },
        ];

        setReportData({
          avgAqi: avgAqi,
          greenCoverLatest: greenCoverLatest,
          sensorTotal: totalSensors,
          sensorOnline: 84, // Mocking based on device counts
          aqiHistory: mockAqiHistory,
          greenCoverHistory: mockGreenCoverHistory,
        });

      } catch (err) {
        console.error("Data loading failed:", err);
        setError(err instanceof Error ? err.message : "An unknown error occurred during data fetch.");
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, []);

  if (loading) {
    return (
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center py-20">
        <p className="text-lg text-forest-green">Loading analytics data...</p>
        <div className="mt-4 h-10 w-full bg-emerald/20 rounded-full animate-pulse"></div>
      </motion.div>
    );
  }

  if (error) {
    return (
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center py-20 bg-red-100/50 border border-red-300 rounded-2xl shadow-lg p-8">
        <AlertTriangle className="h-10 w-10 text-red-500 mx-auto mb-4" />
        <h1 className="text-2xl text-forest-green mb-2">Connection Error</h1>
        <p className="text-text/70">{error}</p>
        <p className="text-sm mt-3 text-red-700">Ensure the FastAPI backend is running on http://localhost:8000/api and environment variables are set.</p>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="space-y-8"
    >
      <h1 className="text-3xl text-forest-green">Reports & Analytics Center</h1>
      <p className="text-text/70">Generate comprehensive reports on air quality, green cover changes, and sensor performance.</p>

      {/* Controls */}
      <div className="flex flex-wrap gap-4 p-4 rounded-2xl bg-off-white/70 backdrop-blur-md border border-border shadow-glass">
        <div className="flex items-center space-x-2">
          <Calendar className="w-5 h-5 text-emerald-500" />
          <select
            className="p-2 rounded-lg border border-border bg-off-white text-text"
            value={dateRange} onChange={(e) => setDateRange(e.target.value)}
          >
            <option value="Last 30 Days">Last 30 Days</option>
            <option value="Last 7 Days">Last 7 Days</option>
            <option value="Custom">Custom Range</option>
          </select>
        </div>
        <div className="flex items-center space-x-2">
          <FileText className="w-5 h-5 text-forest-green" />
          <select
            className="p-2 rounded-lg border border-border bg-off-white text-text"
            value={reportType} onChange={(e) => setReportType(e.target.value)}
          >
            <option value="AQI">AQI Historical Report</option>
            <option value="GreenCover">Green Cover Change Report</option>
            <option value="Sensor">Sensor Performance Report</option>
          </select>
        </div>
        <motion.button
          whileHover={{ scale: 1.03 }}
          whileTap={{ scale: 0.98 }}
          className="flex items-center space-x-2 px-5 py-2 rounded-xl bg-emerald text-off-white font-semibold shadow-premium transition"
        >
          <Download className="w-5 h-5" />
          <span>Export Report</span>
        </motion.button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-3 gap-6">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="p-6 rounded-2xl bg-off-white/70 backdrop-blur-md border border-border shadow-glass text-center">
            <TrendingUp className="h-6 w-6 text-forest-green mx-auto mb-2" />
            <div className="text-2xl font-bold text-text-h">{reportData?.avgAqi}</div>
            <div className="text-sm text-text/60">Avg AQI ({dateRange})</div>
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="p-6 rounded-2xl bg-off-white/70 backdrop-blur-md border border-border shadow-glass text-center">
            <Leaf className="h-6 w-6 text-mint mx-auto mb-2" />
            <div className="text-2xl font-bold text-mint">{reportData?.greenCoverLatest}%</div>
            <div className="text-sm text-text/60">Latest Green Cover</div>
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="p-6 rounded-2xl bg-off-white/70 backdrop-blur-md border border-border shadow-glass text-center">
            <Cpu className="h-6 w-6 text-forest-green mx-auto mb-2" />
            <div className="text-2xl font-bold text-text-h">{reportData?.sensorOnline}/{reportData?.sensorTotal}</div>
            <div className="text-sm text-text/60">Sensor Health</div>
        </motion.div>
      </div >

      {/* Chart/Report Detail Placeholder */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }} className="p-6 rounded-2xl bg-off-white/70 backdrop-blur-md border border-border shadow-glass">
        <h2 className="text-xl text-forest-green mb-4">Report Visualization: {reportType}</h2>
        <div className="h-96 flex items-center justify-center bg-off-white/50 rounded-lg text-text/50">
          [RECHARTS: Detailed Report Chart Placeholder]
        </div>
      </motion.div>
    </motion.div>
  );
};

export default ReportsAnalytics;