import React from 'react';
import { Home, TrendingUp, Leaf, Map, Cpu, FileText, Bell, Settings, Menu } from 'lucide-react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';

// Define navigation items based on the prompt
const navItems = [
  { name: 'Overview', icon: Home, path: '/' },
  { name: 'Live AQI Monitoring', icon: TrendingUp, path: '/aqi' },
  { name: 'Green Cover Analysis', icon: Leaf, path: '/green-cover' },
  { name: 'Satellite Monitoring', icon: Map, path: '/map' }, // Note: Prompt listed Map, but I mapped it to /map for now
  { name: 'Sensor Network', icon: Cpu, path: '/sensors' },
  { name: 'Reports & Analytics', icon: FileText, path: '/reports' },
  { name: 'Notifications', icon: Bell, path: '/notifications' },
  { name: 'Settings', icon: Settings, path: '/settings' },
];

const Sidebar = () => {
  const [isOpen, setIsOpen] = React.useState(true); // Start open for desktop view

  const toggleSidebar = () => {
    setIsOpen(!isOpen);
  };

  return (
    <motion.div
      initial={{ width: 250 }}
      animate={{ width: isOpen ? '250px' : '80px' }}
      transition={{ duration: 0.3 }}
      className={`
        h-screen p-4 flex flex-col transition-all duration-300
        ${isOpen ? 'w-64' : 'w-20'}
        bg-off-white/80 backdrop-blur-md border-r border-border shadow-premium
      `}
    >
      {/* Logo/Branding */}
      <div className={`flex items-center mb-8 ${isOpen ? 'justify-start' : 'justify-center'}`}>
        <div className="text-2xl font-bold text-forest-green">GreenVizag</div>
        {/* Placeholder for collapsed icon */}
        {/* <Menu className="h-6 w-6 ml-auto" /> */}
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 flex flex-col space-y-2">
        {navItems.map((item) => (
          <Link
            key={item.name}
            to={item.path}
            className={`
              flex items-center p-3 rounded-xl transition-all duration-200 group
              ${isOpen ? 'justify-start' : 'justify-center'}
              ${'text-text hover:bg-emerald/10 hover:text-emerald transition-colors'}
            `}
          >
            <item.icon className={`h-6 w-6 ${isOpen ? 'mr-3' : ''} text-emerald`} />
            {isOpen && <span className="whitespace-nowrap text-sm">{item.name}</span>}
          </Link>
        ))}
      </nav>

      {/* Footer/Toggle */}
      <div className={`mt-4 pt-4 border-t border-border flex justify-end ${isOpen ? 'justify-end' : 'justify-center'}`}>
        <button
          onClick={toggleSidebar}
          className="p-2 rounded-full text-text hover:bg-emerald/10 transition-colors"
          aria-label="Toggle sidebar"
        >
          <Menu className={`h-6 w-6 ${isOpen ? 'ml-2' : ''}`} />
        </button>
      </div>
    </motion.div>
  );
};

export default Sidebar;