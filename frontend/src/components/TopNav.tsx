import React, { useState } from 'react';
import { Search, Bell, User, Sun, Moon } from 'lucide-react';
import { motion } from 'framer-motion';

const TopNav = () => {
  const [isDarkMode, setIsDarkMode] = useState(false);

  // In a real app, this would toggle the class on the root element
  const toggleTheme = () => {
    setIsDarkMode(!isDarkMode);
    // Logic to persist theme preference here
  };

  return (
    <motion.header
      initial={{ y: -20 }}
      animate={{ y: 0 }}
      transition={{ duration: 0.4 }}
      className="sticky top-0 z-10 p-4 bg-off-white/90 backdrop-blur-md border-b border-border shadow-premium flex justify-between items-center h-16"
    >
      {/* Location & Search */}
      <div className="flex items-center space-x-4">
        <span className="text-sm font-medium text-text">📍 Visakhapatnam</span>
        <div className="relative hidden md:block">
          <input
            type="text"
            placeholder="Search sensors, devices, reports..."
            className="pl-10 pr-4 py-2 border border-border rounded-full bg-off-white/70 focus:ring-emerald focus:border-emerald transition text-sm shadow-sm"
          />
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-text/60" />
        </div>
      </div>

      {/* Actions */}
      <div className="flex items-center space-x-3">
        {/* Notification */}
        <button className="p-2 rounded-full text-text hover:bg-emerald/10 transition relative" aria-label="Notifications">
          <Bell className="h-6 w-6" />
          <span className="absolute top-1 right-1 block h-2 w-2 rounded-full ring-2 ring-off-white bg-red-500"></span>
        </button>

        {/* Theme Toggle */}
        <button onClick={toggleTheme} className="p-2 rounded-full text-text hover:bg-emerald/10 transition" aria-label="Toggle Theme">
          {isDarkMode ? <Sun className="h-6 w-6" /> : <Moon className="h-6 w-6" />}
        </button>

        {/* User Profile */}
        <div className="flex items-center space-x-2 cursor-pointer hover:opacity-80 transition">
          <div className="w-10 h-10 rounded-full bg-emerald/20 flex items-center justify-center text-emerald font-semibold text-sm">VU</div>
          <span className="text-sm hidden sm:inline text-text">Admin User</span>
        </div>
      </div>
    </motion.header>
  );
};

export default TopNav;