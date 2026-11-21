import React, { useState, useEffect } from 'react';
import { TrendingUp, Leaf, Map, Cpu, FileText, Sun, AlertTriangle } from 'lucide-react';
import { motion } from 'framer-motion';
import { fetchReadings, fetchDevices } from '../services/apiService'; // Import API service

// --- Interface for type safety (derived from schemas.py) ---
interface MetricData {
  title: string;
  value: string | number;
  status: string;
  icon: any;
  color: string;
  trend: string;
}

const DashboardOverview = () => {
  const [metrics, setMetrics] = useState<MetricData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadData = async () => {
      try {
        // 1. Fetch readings (to get current AQI)
        const readingsRes = await fetchReadings(1, 0);
        // In a real scenario, we'd parse readingsRes.data[0] to get AQI, status, etc.
        const currentAqi = readingsRes.data.items.length > 0 ? readingsRes.data.items[0].server_aqi : 78;

        // 2. Fetch devices (to count sensors/areas)
        const devicesRes = await fetchDevices();
        const totalDevices = devicesRes.data.total;

        // 3. Mock Green Cover/Satellite (these might require dedicated endpoints not yet found)
        const greenCoverPct = 22.5;

        // Set up derived metrics based on API responses
        setMetrics([
          { title: "Current AQI", value: currentAqi, status: currentAqi <= 100 ? "Satisfactory" : "Moderate", icon: TrendingUp, color: "text-yellow-600", trend: "▲ 3% (vs yesterday)" },
          { title: "Green Cover %", value: greenCoverPct, status: "Improving", icon: Leaf, color: "text-emerald-500", trend: "▲ 1.2% (last 6mo)" },
          { title: "Monitored Areas", value: 14, status: "Active", icon: Map, color: "text-cyan-500", trend: "— Stable" },
          { title: "Active IoT Sensors", value: totalDevices, status: "Online", icon: Cpu, color: "text-mint", trend: "▲ 2 (last 24h)" },
          { title: "Last Satellite Update", value: "2026-11-13 05:00 UTC", status: "Success", icon: Sun, color: "text-amber-500", trend: "— Stable" },
        ]);

      } catch (err) {
        console.error("Data loading failed:", err);
        setError(err instanceof Error ? err.message : "An unknown error occurred during data fetch.");
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, []);

  // --- Component for Metric Cards ---
  const MetricCard = ({ title, value, status, icon: Icon, color, trend }: {
    title: string;
    value: string | number;
    status: string;
    icon: any;
    color: string;
    trend: string
  }) => (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="p-6 rounded-2xl bg-off-white/70 backdrop-blur-md border border-border shadow-glass transition duration-300 hover:shadow-premium hover:border-emerald"
    >
      <div className="flex justify-between items-start">
        <div className={`p-3 rounded-lg bg-color/10 text-color ${color} mb-3`}>
          <Icon className="h-6 w-6" />
        </div>
        <div className="text-sm text-text/70">{title}</div>
      </div>

      <div className="text-4xl font-bold text-text-h">{value}</div>
      <div className="text-xs mt-1">{status}</div>
      <div className="flex items-center mt-2 text-xs text-text/60">
        <TrendingUp className={`h-3 w-3 mr-1 ${color}`} />
        <span>{trend}</span>
      </div>
    </motion.div>
  );

  if (loading) {
    return (
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center py-20">
        <p className="text-lg text-forest-green">Loading real-time environmental data...</p>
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
      className="space-y-10"
    >
      {/* Welcome Section */}
      <header className="text-center py-10 bg-emerald/5 backdrop-blur-sm rounded-2xl border border-emerald/20 shadow-premium">
        <h1 className="text-5xl font-extrabold text-forest-green">Good morning, Welcome to GreenVizag</h1>
        <p className="text-lg text-text/80 mt-2">Monitoring air quality and protecting urban greenery for a healthier Vizag.</p>
        <p className="text-sm mt-1 text-text/60">Today is 2026-11-14 in Visakhapatnam.</p>
      </header>

      {/* Key Metric Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-6">
        {metrics.map((metric) => (
          <MetricCard key={metric.title} {...metric} />
        ))}
      </div>

      {/* Charts Section (Placeholder for Charts) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="lg:col-span-2 p-6 rounded-2xl bg-off-white/70 backdrop-blur-md border border-border shadow-glass">
          <h2 className="text-xl text-forest-green mb-4">AQI Trends (Last 24 Hours)</h2>
          <div className="h-72 flex items-center justify-center bg-off-white/50 rounded-lg text-text/50">
            [RECHARTS: AQI Line Chart Placeholder]
          </div>
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="p-6 rounded-2xl bg-off-white/70 backdrop-blur-md border border-border shadow-glass">
          <h2 className="text-xl text-forest-green mb-4">Green Cover Change (Last 6 Months)</h2>
          <div className="h-72 flex items-center justify-center bg-off-white/50 rounded-lg text-text/50">
            [RECHARTS: Green Cover Line Chart Placeholder]
          </div>
        </motion.div>
      </div>
    </motion.div>
  );
};

export default DashboardOverview;