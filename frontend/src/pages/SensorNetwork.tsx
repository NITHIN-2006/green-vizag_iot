import React, { useState, useEffect } from 'react';
import { Cpu, CheckCircle, XCircle, AlertTriangle, MapPin } from 'lucide-react';
import { motion } from 'framer-motion';
import { fetchDevices } from '../services/apiService'; // Import API service

// --- Interface for type safety (derived from schemas.py) ---
interface Sensor {
  id: string;
  location: string;
  lat: number;
  lng: number;
  lastSeen: string;
  aqi: number;
  isOnline: boolean;
}

// --- Component for Sensor Card ---
const SensorCard = ({ sensor }: { sensor: Sensor }) => {
  const statusText = sensor.isOnline ? "Online" : "Offline";
  const statusColor = sensor.isOnline ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-700";
  const statusIcon = sensor.isOnline ? <CheckCircle className="h-5 w-5" /> : <XCircle className="h-5 w-5" />;

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.4 }}
      className="p-5 rounded-2xl bg-off-white/70 backdrop-blur-md border border-border shadow-glass hover:shadow-premium transition duration-300 flex flex-col justify-between"
    >
      <div>
        <div className="flex items-center space-x-2 mb-2">
          <Cpu className="h-5 w-5 text-forest-green" />
          <span className="font-bold text-text-h">{sensor.id}</span>
        </div>
        <p className="text-sm text-text/70 mb-3">{sensor.location}</p>
        <div className="flex justify-between text-xs">
          <div className="flex items-center space-x-1"><MapPin className="w-3 h-3 text-cyan-500"/> <span>{sensor.lat.toFixed(2)}, {sensor.lng.toFixed(2)}</span></div>
          <div className="flex items-center space-x-1"><Clock className="w-3 h-3 text-text/60"/> <span>{sensor.lastSeen.split(' ')[1]}</span></div>
        </div>
      </div>

      {/* Status & AQI */}
      <div className="mt-4 pt-3 border-t border-border flex justify-between items-center">
        <div className={`px-3 py-1 rounded-full text-xs font-semibold ${statusColor}`}>{statusText}</div>
        <div className="text-right">
          <p className="text-lg font-bold text-text-h">{sensor.aqi}</p>
          <p className="text-xs text-text/60">AQI</p>
        </div>
      </div>
    </motion.div>
  );
};

const SensorNetwork = () => {
  const [sensors, setSensors] = useState<Sensor[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadData = async () => {
      try {
        const devicesRes = await fetchDevices();
        // Map API response structure (DeviceOut) to Sensor interface
        const sensorList: Sensor[] = devicesRes.data.items.map(d => ({
          id: d.device_id,
          location: d.location.name,
          lat: d.location.latitude,
          lng: d.location.longitude,
          lastSeen: d.last_seen,
          aqi: d.server_aqi,
          isOnline: d.last_seen > new Date().toISOString().slice(0, 19) // Simple check for recency
        }));
        setSensors(sensorList);
      } catch (err) {
        console.error("Data loading failed:", err);
        setError(err instanceof Error ? err.message : "An unknown error occurred during data fetch.");
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, []);

  // Summary calculation based on fetched data
  const totalSensors = sensors.length;
  const onlineSensors = sensors.filter(s => s.isOnline).length;
  const offlineSensors = totalSensors - onlineSensors;

  if (loading) {
    return (
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center py-20">
        <p className="text-lg text-forest-green">Loading sensor network data...</p>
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
      <h1 className="text-3xl text-forest-green">IoT Sensor Network Management</h1>
      <p className="text-text/70">Overview of all registered sensors, their health, and latest readings.</p>

      {/* Sensor Summary Cards */}
      <div className="grid grid-cols-3 gap-6">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="p-6 rounded-2xl bg-off-white/70 backdrop-blur-md border border-border shadow-glass text-center">
            <Cpu className="h-8 w-8 text-forest-green mx-auto mb-2" />
            <div className="text-2xl font-bold text-text-h">{totalSensors}</div>
            <div className="text-sm text-text/60">Total Registered</div>
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="p-6 rounded-2xl bg-off-white/70 backdrop-blur-md border border-border shadow-glass text-center">
            <CheckCircle className="h-8 w-8 text-emerald-500 mx-auto mb-2" />
            <div className="text-2xl font-bold text-emerald-700">{onlineSensors}</div>
            <div className="text-sm text-text/60">Online Sensors</div>
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="p-6 rounded-2xl bg-off-white/70 backdrop-blur-md border border-border shadow-glass text-center">
            <XCircle className="h-8 w-8 text-red-500 mx-auto mb-2" />
            <div className="text-2xl font-bold text-red-700">{offlineSensors}</div>
            <div className="text-sm text-text/60">Offline Sensors</div>
        </motion.div>
      </div >

      {/* Sensor List */}
      <div className="p-6 rounded-2xl bg-off-white/70 backdrop-blur-md border border-border shadow-glass">
        <h2 className="text-xl text-forest-green mb-4">Sensor Details</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {sensors.map(sensor => (
            <SensorCard key={sensor.id} sensor={sensor} />
          ))}
        </div>
      </div>
    </motion.div>
  );
};

export default SensorNetwork;