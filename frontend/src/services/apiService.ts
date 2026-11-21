// src/services/apiService.ts
import axios from 'axios';

// Load base URL and API Key from environment variables (as per instructions)
const API_BASE_URL = process.env.REACT_APP_API_BASE_URL || 'http://localhost:8000/api';
const API_KEY = process.env.REACT_APP_API_KEY;

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'X-API-Key': API_KEY,
    'Content-Type': 'application/json',
  },
});

// Request interceptor for logging/error handling
api.interceptors.request.use(
  (config) => {
    console.log(`[API] Requesting: ${config.method?.toUpperCase()} ${config.url}`);
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor for centralized error handling
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response) {
      // The request was made and the server responded with a status code outside 2xx range
      console.error(`[API ERROR] ${error.response.status}: ${error.response.data.detail || 'Server Error'}`);
      // In a real app, this would trigger a global Toast notification
      throw new Error(error.response.data.detail || 'An API error occurred.');
    } else if (error.request) {
      // The request was made but no response was received (e.g., service down)
      console.error("[API ERROR] No response received from backend.");
      throw new Error('Service unavailable. Is the FastAPI backend running on port 8000?');
    } else {
      // Something happened in setting up the request that triggered an Error
      console.error("[API ERROR] Request setup failed:", error.message);
      throw new Error('Request setup failed.');
    }
  }
);

// --- API Functions ---

export const fetchReadings = async (limit: number = 50, offset: number = 0, deviceId: string | null = null) => {
  const url = `/readings?limit=${limit}&offset=${offset}${deviceId ? `&device_id=${deviceId}` : ''}`;
  return api.get<any>(url);
};

export const fetchDevices = async () => {
  return api.get<any>('/devices');
};

// Add functions for AQI validation check, etc., as needed for the frontend logic
// e.g., fetchAqiDetails(deviceId: string)
