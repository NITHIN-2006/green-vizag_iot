import React, { useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, GeoJSON } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { motion } from 'framer-motion';
import { MapPin, Leaf, Gauge } from 'lucide-react';

// --- Constants for Vizag Center and Styling ---
// Leaflet expects coordinates as [latitude, longitude]
const VIZAG_CENTER = [17.7030, 83.2470];
const MAP_STYLE = "background-color: #f0fdf4; color: #1E4D2B;"; // Light green tint for nature theme

// --- Mock Data Structures ---
const mockStations = [
  { id: 1, lat: 17.71, lng: 83.25, aqi: 78, status: 'Moderate', isGreen: true },
  { id: 2, lat: 17.69, lng: 83.23, aqi: 45, status: 'Good', isGreen: false },
  { id: 3, lat: 17.72, lng: 83.26, aqi: 150, status: 'Poor', isGreen: true },
];

// --- Icon Helper ---
const getMarkerIcon = (status: string) => {
  let iconColor = 'text-gray-500';
  if (status.includes('Good')) iconColor = 'text-emerald-500';
  else if (status.includes('Moderate')) iconColor = 'text-yellow-500';
  else if (status.includes('Poor') || status.includes('Very Poor') || status.includes('Severe')) iconColor = 'text-red-500';

  return (
    <div className={`p-2 rounded-full ${iconColor} shadow-md border-2 border-off-white`}>
      <Gauge className="h-5 w-5" />
    </div>
  );
};

const VizagMap = () => {
  const [mapLayers, setMapLayers] = useState({
    aqi: true,
    sensors: true,
    greenery: true,
  });

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="space-y-6"
    >
      <h1 className="text-3xl text-forest-green">Interactive GreenVizag Map</h1>
      <p className="text-text/70">Visualizing AQI monitoring stations, IoT sensors, and urban green cover across Visakhapatnam.</p>

      {/* Layer Controls */}
      <div className="p-4 rounded-xl bg-off-white/70 backdrop-blur-md border border-border shadow-glass flex flex-wrap gap-4 items-center">
        <span className="font-medium text-text">Layers:</span>
        {Object.keys(mapLayers).map(key => (
          <label key={key} className="flex items-center space-x-2 cursor-pointer">
            <input
              type="checkbox"
              checked={mapLayers[key] as boolean}
              onChange={() => setMapLayers(prev => ({ ...prev, [key]: !prev[key] as boolean }))}
              className="form-checkbox h-4 w-4 text-emerald rounded border-border"
            />
            <span className="text-sm">{key.charAt(0).toUpperCase() + key.slice(1)}</span>
          </label>
        ))}
      </div >

      {/* Map Container */}
      <div className="h-[600px] rounded-2xl shadow-premium border border-border">
        <MapContainer center={VIZAG_CENTER} zoom={12} style={{ height: '100%', width: '100%' }} className="rounded-2xl">
          <TileLayer
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            attribution='&copy; <a href="http://osm.org/copyright">OpenStreetMap</a> contributors'
          />

          {/* Render Stations/Markers based on layer visibility */}
          {mapLayers.aqi && mockStations.map(station => (
            <Marker key={station.id} position={[station.lat, station.lng]}>
              <Popup>
                <div className="font-semibold text-forest-green">Station ID: {station.id}</div>
                <div className={`text-sm ${station.status.includes('Good') ? 'text-emerald-500' : 'text-red-500'}`}>
                  AQI: {station.aqi} ({station.status})
                </div>
                <div className="text-xs text-text/60 mt-1">Click for detailed readings...</div>
              </Popup>
              {getMarkerIcon(station.status)}
            </Marker>
          ))}

          {/* Placeholder for Greenery Layer (GeoJSON would go here) */}
          {mapLayers.greenery && (
            <GeoJSON
              data={[]} // Placeholder for actual GeoJSON boundary data
              style={{ fillColor: '#3CB371', color: '#1E4D2B', weight: 1, opacity: 0.5 }}
            />
          )}
        </MapContainer>
      </div>
    </motion.div>
  );
};

export default VizagMap;