import React, { useState } from 'react';
import { Globe, Clock, TrendingUp, Zap, ChevronLeft, ChevronRight } from 'lucide-react';
import { motion } from 'framer-motion';

// --- Mock Data ---
const mockSatelliteData = {
  lastUpdate: '2026-11-13 05:00 UTC',
  areas: ['Central Vizag', 'East Coast Sector', 'Western Residential'],
  history: ['2026-10-01', '2026-10-15', '2026-11-01', '2026-11-13'],
  ndviLegend: { 0.2: 'Bare Soil', 0.4: 'Sparse Veg', 0.6: 'Dense Veg', 0.8: 'Canopy' }
};

const SatelliteMonitoring = () => {
  const [selectedArea, setSelectedArea] = useState(mockSatelliteData.areas[0]);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="space-y-8"
    >
      <h1 className="text-3xl text-forest-green">Satellite Monitoring & NDVI Analysis</h1>
      <p className="text-text/70">Visual comparison of vegetation health over time using satellite imagery.</p>

      {/* Image Viewer & Controls */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="p-6 rounded-2xl bg-off-white/70 backdrop-blur-md border border-border shadow-premium">
        <div className="h-96 bg-off-white/50 rounded-lg flex items-center justify-center border border-border text-text/50">
          [SATELLITE IMAGE VIEWER PLACEHOLDER: {selectedArea} - Current View]
        </div>

        {/* Timeline Controls */}
        <div className="flex justify-between items-center mt-4">
            <button onClick={() => setCurrentImageIndex(i => Math.max(0, i - 1))} className="p-2 rounded-full text-text/70 hover:bg-emerald/10 transition"><ChevronLeft className="w-5 h-5" /></button>
            <span className="text-sm text-text/70">Viewing image from: {mockSatelliteData.history[currentImageIndex]}</span>
            <button onClick={() => setCurrentImageIndex(i => Math.min(mockSatelliteData.history.length - 1, i + 1))} className="p-2 rounded-full text-text/70 hover:bg-emerald/10 transition"><ChevronRight className="w-5 h-5" /></button>
        </div>
      </motion.div>

      {/* NDVI Legend & Timeline */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="p-6 rounded-2xl bg-off-white/70 backdrop-blur-md border border-border shadow-glass">
            <h2 className="text-xl text-forest-green mb-3">NDVI Legend</h2>
            <div className="space-y-2 text-sm">
                {Object.entries(mockSatelliteData.ndviLegend).map(([val, desc]) => (
                    <div key={val} className="flex items-center space-x-2">
                        <span className="w-4 h-4 bg-green-500 rounded-full"></span>
                        <span>{val}: {desc}</span>
                    </div>
                ))}
            </div>
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }} className="p-6 rounded-2xl bg-off-white/70 backdrop-blur-md border border-border shadow-glass">
            <h2 className="text-xl text-forest-green mb-3">Monitoring Timeline</h2>
            <div className="flex flex-wrap gap-2">
                {mockSatelliteData.history.map(date => (
                    <span key={date} className="text-xs px-3 py-1 rounded-full bg-emerald/20 text-emerald-700">{date}</span>
                ))}
            </div>
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }} className="p-6 rounded-2xl bg-off-white/70 backdrop-blur-md border border-border shadow-glass">
            <h2 className="text-xl text-forest-green mb-3">Status</h2>
            <div className="space-y-2 text-sm">
                <p>Last Update: <span className="font-medium text-text-h">{mockSatelliteData.lastUpdate}</span></p>
                <p>Selected Area: <span className="font-medium text-text-h">{selectedArea}</span></p>
            </div>
        </motion.div>
      </div>
    </motion.div>
  );
};

export default SatelliteMonitoring;