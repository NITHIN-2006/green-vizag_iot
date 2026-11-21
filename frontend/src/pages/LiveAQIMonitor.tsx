import React, { useState, useEffect } from 'react';
import { TrendingUp, AlertTriangle, Wind, Clock, MapPin, Gauge } from 'lucide-react';
import { motion } from 'framer-motion';
import { fetchReadings } from '../services/apiService'; // Import API service

// --- CPCB AQI Categories ---
const AQICategories = {
  Good: { range: { lo: 0, hi: 50 }, color: 'bg-emerald-500', text: 'text-emerald-500', description: 'Good - Minimal health risk.' },
  Satisfactory: { range: { lo: 51, hi: 100 }, color: 'bg-emerald-600', text: 'text-emerald-600', description: 'Satisfactory - Acceptable air quality.' },
  Moderate: { range: { lo: 101, hi: 200 }, color: 'bg-yellow-500', text: 'text-yellow-500', description: 'Moderate - Sensitive groups should reduce prolonged exposure.' },
  Poor: { range: { lo: 201, hi: 300 }, color: 'bg-orange-500', text: 'text-orange-500', description: 'Poor - Health concern; limit outdoor activity.' },
  VeryPoor: { range: { lo: 301, hi: 400 }, color: 'bg-red-500', text: 'text-red-500', description: 'Very Poor - Serious health risk; stay indoors.' },
  Severe: { range: { lo: 401, hi: 500 }, color: 'bg-red-700', text: 'text-red-700', description: 'Severe - Emergency condition; avoid all outdoor activity.' },
  Invalid: { range: { lo: 0, hi: 0 }, color: 'bg-gray-400', text: 'text-gray-400', description: 'Invalid - No data available.' },
};

// --- Interface for type safety (derived from schemas.py) ---
interface ReadingData {
  aqi: number;
  category: string;
  pm25: number;
  pm10: number;
  temperature: number;
  humidity: number;
  lastUpdated: string;
  sensorOnline: boolean;
}

const LiveAQIMonitor = () => {
  const [reading, setReading] = useState<ReadingData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadData = async () => {
      try {
        // Fetch the latest reading (limit 1, offset 0)
        const readingsRes = await fetchReadings(1, 0);

        // Assuming the first item in the list is the latest reading
        const latestReading = readingsRes.data.items[0];

        // Map API response structure to local state structure
        setReading({
          aqi: latestReading.server_aqi,
          category: latestReading.aqi_category,
          pm25: latestReading.pm2_5,
          pm10: latestReading.pm10,
          temperature: latestReading.temperature,
          humidity: latestReading.humidity,
          lastUpdated: latestReading.received_at.toISOString().replace('T', ' ').substring(0, 19) + ' UTC',
          sensorOnline: latestReading.aqi_verified, // Reusing verified status as proxy for health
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

  const categoryData = reading ? AQICategories[reading.category] || AQICategories.Invalid : AQICategories.Invalid;

  if (loading) {
    return (
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center py-20">
        <p className="text-lg text-forest-green">Loading live AQI data from backend...</p>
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

  // Component for Metric Cards (Copied from DashboardOverview for consistency)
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

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="space-y-8"
    >
      {/* Main AQI Gauge & Status */}
      <motion.div
        initial={{ scale: 0.9 }}
        animate={{ scale: 1 }}
        transition={{ duration: 0.5 }}
        className="p-10 rounded-3xl bg-off-white/70 backdrop-blur-md border border-emerald/20 shadow-premium text-center"
      >
        <h1 className="text-3xl text-forest-green mb-2">Live Air Quality Index</h1>

        {/* AQI Gauge Visualization */}
        <div className={`w-48 h-48 mx-auto rounded-full flex items-center justify-center transition-all duration-500 ${categoryData.color}`}>
          <span className="text-5xl font-extrabold text-off-white">{reading.aqi}</span>
        </div>

        <div className="mt-6">
          <h2 className="text-2xl font-semibold text-text-h">{reading.category}</h2>
          <p className="text-sm text-text/70 mt-1">{categoryData.description}</p>
        </div>
      </motion.div>

      {/* Detailed Readings & Status */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
        <MetricCard title="PM2.5" value={`${reading.pm25} µg/m³`} status="Current" icon={Wind} color="text-cyan-500" trend="—" />
        <MetricCard title="PM10" value={`${reading.pm10} µg/m³`} status="Current" icon={Wind} color="text-cyan-500" trend="—" />
        <MetricCard title="Temperature" value={`${reading.temperature}°C`} status="Current" icon={Sun} color="text-amber-500" trend="—" />
        <MetricCard title="Humidity" value={`${reading.humidity}%`} status="Current" icon={Clock} color="text-mint" trend="—" />
      </div>

      {/* Sensor & Time Info */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="flex justify-between items-center p-4 rounded-xl bg-off-white/70 backdrop-blur-md border border-border shadow-glass">
        <div className="flex items-center space-x-3">
          <MapPin className="h-5 w-5 text-forest-green" />
          <span className="text-sm text-text">Sensor Location: Vizag Monitoring Station 01</span>
        </div>
        <div className={`flex items-center space-x-3 ${reading.sensorOnline ? 'text-emerald' : 'text-red'}`}>
          {reading.sensorOnline ? <span className="text-sm font-medium">Online</span> : <span className="text-sm font-medium">Offline</span>}
          <span className="text-xs text-text/60">Last Update: {reading.lastUpdated}</span>
        </div>
      </motion.div>

      {/* Charts Placeholder */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }} className="p-6 rounded-2xl bg-off-white/70 backdrop-blur-md border border-border shadow-glass">
          <h2 className="text-xl text-forest-green mb-4">AQI History (24h)</h2>
          <div className="h-80 flex items-center justify-center bg-off-white/50 rounded-lg text-text/50">
            [RECHARTS: AQI History Line Chart Placeholder]
          </div>
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }} className="p-6 rounded-2xl bg-off-white/70 backdrop-blur-md border border-border shadow-glass">
          <h2 className="text-xl text-forest-green mb-4">Area-wise AQI Comparison</h2>
          <div className="h-80 flex items-center justify-center bg-off-white/50 rounded-lg text-text/50">
            [RECHARTS: Bar Chart Placeholder]
          </div>
        </motion.div>
      </div>
    </motion.div>
  );
};

export default LiveAQIMonitor;