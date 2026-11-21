import React from 'react';
import { Bell, AlertTriangle, Cpu, Sun, FileText } from 'lucide-react';
import { motion } from 'framer-motion';

// --- Mock Notification Data ---
const mockNotifications = [
  { id: 1, type: 'AQI_HIGH', message: 'AQI in Central Vizag exceeded 200 (Poor).', timestamp: '2026-11-14 10:15 UTC', read: false, category: 'Warning' },
  { id: 2, type: 'SENSOR_OFFLINE', message: 'Sensor A003 in Western Residential is currently offline.', timestamp: '2026-11-10 14:00 UTC', read: true, category: 'Critical' },
  { id: 3, type: 'GREEN_DEPLETION', message: 'Significant greenery depletion detected in East Coast Sector.', timestamp: '2026-11-13 00:00 UTC', read: false, category: 'Alert' },
  { id: 4, type: 'SATELLITE_UPDATE', message: 'New satellite analysis available for all areas.', timestamp: '2026-11-13 05:00 UTC', read: true, category: 'Info' },
];

// --- Component for Notification Item ---
const NotificationItem = ({ notification }) => {
  const getIconAndColor = (type: string) => {
    switch (type) {
      case 'AQI_HIGH':
        return { icon: AlertTriangle, color: 'text-orange-500' };
      case 'SENSOR_OFFLINE':
        return { icon: Cpu, color: 'text-red-500' };
      case 'GREEN_DEPLETION':
        return { icon: Leaf, color: 'text-red-700' };
      case 'SATELLITE_UPDATE':
        return { icon: Sun, color: 'text-cyan-500' };
      default:
        return { icon: Bell, color: 'text-text/60' };
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.3 }}
      className={`flex items-start p-4 rounded-xl bg-off-white/70 backdrop-blur-md border border-border shadow-glass transition duration-200 ${notification.read ? 'opacity-70' : 'hover:shadow-premium'}`}
    >
      <div className={`p-3 rounded-lg ${notification.read ? 'bg-gray-200' : 'bg-emerald/10'} mr-4`}>
        <notification.type.includes('CRITICAL') ? <Cpu className="h-5 w-5 text-red-500" /> :
        notification.type.includes('AQI_HIGH') ? <AlertTriangle className="h-5 w-5 text-orange-500" /> :
        notification.type.includes('GREEN') ? <Leaf className="h-5 w-5 text-red-700" : <Bell className="h-5 w-5 text-cyan-500" />
        }
      </div>
      <div className="flex-1 min-w-0">
        <p className={`font-medium ${notification.read ? 'text-text/70' : 'text-text-h'}`}>{notification.message}</p>
        <div className="flex justify-between text-xs mt-1 text-text/60">
          <span>{notification.timestamp}</span>
          {notification.read ? 'Read' : 'Unread'}
        </div>
      </div>
    </motion.div>
  );
};

const Notifications = () => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="space-y-6"
    >
      <h1 className="text-3xl text-forest-green">Notification Center</h1>
      <p className="text-text/70">Receive real-time alerts regarding air quality thresholds, sensor health, and satellite analysis updates.</p>

      {/* Notification List Container */}
      <div className="p-6 rounded-2xl bg-off-white/70 backdrop-blur-md border border-border shadow-glass max-h-[70vh] overflow-y-auto space-y-4 pr-2">
        {mockNotifications.map(n => (
          <NotificationItem key={n.id} notification={n} />
        ))}
        {mockNotifications.length === 0 && (
            <div className="text-center py-10 text-text/50">No new notifications. The air quality in Vizag looks stable!</div>
        )}
      </div>
    </motion.div>
  );
};

export default Notifications;