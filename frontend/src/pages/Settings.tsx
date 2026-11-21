import React from 'react';
import { Settings, Moon, Sun, Zap, Database } from 'lucide-react';
import { motion } from 'framer-motion';

const Settings = () => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="space-y-8"
    >
      <h1 className="text-3xl text-forest-green">Application Settings</h1>
      <p className="text-text/70">Configure API integrations, database connections, and user preferences for GreenVizag.</p>

      {/* Settings Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Theme Setting */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="p-6 rounded-2xl bg-off-white/70 backdrop-blur-md border border-border shadow-glass">
            <div className="flex items-center space-x-3 mb-3">
                <Moon className="h-6 w-6 text-text/60" />
                <h2 className="text-xl text-forest-green">Appearance</h2>
            </div>
            <div className="flex justify-between items-center mt-4">
                <span className="text-text">Dark Mode</span>
                <button className="px-4 py-2 rounded-full bg-emerald/20 text-emerald font-semibold hover:bg-emerald/30 transition">Enable Dark</button>
            </div>
        </motion.div>

        {/* API Key Setting */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="p-6 rounded-2xl bg-off-white/70 backdrop-blur-md border border-border shadow-glass">
            <div className="flex items-center space-x-3 mb-3">
                <Zap className="h-6 w-6 text-cyan-500" />
                <h2 className="text-xl text-forest-green">API & Backend</h2>
            </div>
            <input type="password" placeholder="Enter X-API-Key" className="w-full p-2 border border-border rounded-lg bg-off-white/70 text-text mb-3"/>
            <button className="w-full py-2 rounded-lg bg-cyan-accent text-off-white font-semibold hover:bg-cyan-accent/80 transition">Save API Key</button>
        </motion.div>

        {/* Database Setting */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="p-6 rounded-2xl bg-off-white/70 backdrop-blur-md border border-border shadow-glass">
            <div className="flex items-center space-x-3 mb-3">
                <Database className="h-6 w-6 text-forest-green" />
                <h2 className="text-xl text-forest-green">Database Connection</h2>
            </div>
            <div className="flex justify-between items-center mt-4">
                <span className="text-text">Mode: MongoDB</span>
                <button className="px-3 py-1 text-sm rounded-full bg-emerald/20 text-emerald font-semibold">Active</button>
            </div>
        </motion.div>
      </div>

      {/* Footer/Save */}
      <div className="text-center pt-4">
        <motion.button
          whileHover={{ scale: 1.03 }}
          whileTap={{ scale: 0.98 }}
          className="px-8 py-3 rounded-xl bg-forest-green text-off-white font-bold shadow-premium transition"
        >
          Save All Settings
        </motion.button>
      </div>
    </motion.div>
  );
};

export default Settings;