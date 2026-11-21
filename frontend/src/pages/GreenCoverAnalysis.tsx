import React, { useState } from 'react';
import { Leaf, Globe, TrendingUp, ChevronLeft, ChevronRight } from 'lucide-react';
import { motion } from 'framer-motion';

// --- Mock Data ---
const mockGreenCoverData = {
  total: 22.5,
  increase: 1.2,
  areas: [
    { area: "Central Vizag", coverage: 10.5 },
    { area: "East Coast Sector", coverage: 7.1 },
    { area: "Western Residential", coverage: 5.9 },
  ],
  history: [20.0, 20.5, 21.0, 21.5, 22.0, 22.5], // Last 6 months
};

const GreenCoverAnalysis = () => {
  const [selectedArea, setSelectedArea] = useState(mockGreenCoverData.areas[0].area);
  const [comparisonImage, setComparisonImage] = useState('before'); // 'before' or 'after'

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="space-y-8"
    >
      <h1 className="text-3xl text-forest-green">Urban Green Cover Analysis</h1>
      <p className="text-text/70">Monitoring vegetation health and tracking growth trends across Visakhapatnam using satellite imagery.</p>

      {/* Key Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="p-6 rounded-2xl bg-off-white/70 backdrop-blur-md border border-border shadow-glass">
          <Leaf className="h-6 w-6 text-emerald-500 mb-2" />
          <div className="text-3xl font-bold text-text-h">{mockGreenCoverData.total}%</div>
          <div className="text-sm text-text/60">Total Green Cover in Vizag</div>
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="p-6 rounded-2xl bg-off-white/70 backdrop-blur-md border border-border shadow-glass">
          <TrendingUp className="h-6 w-6 text-mint mb-2" />
          <div className="text-3xl font-bold text-mint">{mockGreenCoverData.increase}%</div>
          <div className="text-sm text-text/60">Increase (Last 6 Months)</div>
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="p-6 rounded-2xl bg-off-white/70 backdrop-blur-md border border-border shadow-glass">
          <MapPin className="h-6 w-6 text-cyan-500 mb-2" />
          <div className="text-xl font-bold text-text-h">{mockGreenCoverData.areas.length}</div>
          <div className="text-sm text-text/60">Areas Monitored</div>
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }} className="p-6 rounded-2xl bg-off-white/70 backdrop-blur-md border border-border shadow-glass">
          <FileText className="h-6 w-6 text-forest-green mb-2" />
          <div className="text-xl font-bold text-text-h">NDVI Avg: 0.62</div>
          <div className="text-sm text-text/60">Average Vegetation Index</div>
        </motion.div>
      </div>

      {/* Satellite Comparison Slider */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }} className="p-6 rounded-2xl bg-off-white/70 backdrop-blur-md border border-border shadow-glass">
        <h2 className="text-xl text-forest-green mb-4">Satellite Image Comparison</h2>
        <div className="relative w-full h-64 bg-off-white/50 rounded-lg flex items-center justify-center border border-border">
          <span className="text-text/50">
            [SAT IMAGE VIEWER PLACEHOLDER: Before/After Slider for {selectedArea}]
          </span>
          {/* Conceptual Slider UI */}
          <div className="absolute bottom-0 left-0 right-0 h-1 bg-border cursor-pointer">
            <div
              className="h-full w-1/2 bg-cyan-accent/50 transition-all duration-150"
              style={{ left: comparisonImage === 'after' ? '75%' : '25%' }}
            ></div>
          </div>
        </div>
        <div className="flex justify-between mt-4 text-sm">
            <button onClick={() => setComparisonImage('before')} className="flex items-center space-x-1 text-text/70 hover:text-forest-green"><ChevronLeft className="w-4 h-4"/><span>Before</span></button>
            <button onClick={() => setComparisonImage('after')} className="flex items-center space-x-1 text-text/70 hover:text-forest-green"><span>After</span><ChevronRight className="w-4 h-4"/> </button>
        </div>
      </motion.div>

      {/* Area Statistics */}
      <div className="p-6 rounded-2xl bg-off-white/70 backdrop-blur-md border border-border shadow-glass">
        <h2 className="text-xl text-forest-green mb-4">Area-wise Vegetation Statistics</h2>
        <div className="space-y-3">
          {mockGreenCoverData.areas.map((area) => (
            <div key={area.area} className="flex justify-between items-center p-3 rounded-lg bg-off-white/80 border border-border">
              <span className="font-medium text-text">{area.area}</span>
              <span className="text-emerald-600 font-semibold">{area.coverage}%</span>
            </div>
          ))}
        </div>
      </div>
    </motion.div>
  );
};

export default GreenCoverAnalysis;