import React, { useEffect, useState, useRef } from 'react';
// Import Chart.js directly, it's properly installed as a dependency
import Chart from 'chart.js/auto';

// Import ThingSpeak API functions using ES modules
import { fetchThingSpeakData, getLatestReading } from '../thingspeak-api.js';

// Fallback functions in case imports fail
const mockFetchThingSpeakData = async (results = 20) => {
  console.warn('Using mock ThingSpeak data');
  return Array(results).fill(null).map((_, i) => ({
    created_at: new Date(Date.now() - i * 60000).toISOString(),
    field1: 25 + Math.random() * 5,
    field2: 60 + Math.random() * 10,
    field3: 350 + Math.random() * 50,
    field4: Math.random() > 0.8 ? 1 : 0,
    field5: 500 + Math.random() * 100,
    field6: Math.random() > 0.9 ? 1 : 0
  }));
};

const mockGetLatestReading = async () => {
  console.warn('Using mock sensor reading');
  return {
    temperature: 25 + Math.random() * 5,
    humidity: 60 + Math.random() * 10,
    gasValue: 350 + Math.random() * 50,
    flameStatus: Math.random() > 0.8,
    waterLevel: 500 + Math.random() * 100,
    vibrationStatus: Math.random() > 0.9,
    timestamp: new Date()
  };
};

// ThingSpeak configuration from environment variables
const CHANNEL_ID = import.meta.env.VITE_THINGSPEAK_CHANNEL_ID || '3003569'; // Fallback for development
const READ_API_KEY = import.meta.env.VITE_THINGSPEAK_READ_API_KEY || ''; // No fallback for security reasons

// Thresholds for alerts from environment variables
const TEMPERATURE_THRESHOLD = Number(import.meta.env.VITE_TEMPERATURE_THRESHOLD || 50);
const GAS_THRESHOLD = Number(import.meta.env.VITE_GAS_THRESHOLD || 500);
const WATER_THRESHOLD = Number(import.meta.env.VITE_WATER_THRESHOLD || 1000);

interface SensorData {
  temperature: number;
  humidity: number;
  gasValue: number;
  flameStatus: boolean;
  waterLevel: number;
  vibrationStatus: boolean;
  timestamp?: Date;
}

const ThingSpeakDashboard: React.FC = () => {
  // State variables
  const [latestData, setLatestData] = useState<SensorData>({
    temperature: 0,
    humidity: 0,
    gasValue: 0,
    flameStatus: false,
    waterLevel: 0,
    vibrationStatus: false
  });
  
  const [lastUpdated, setLastUpdated] = useState<string>('Never');
  
  // Chart references
  const tempChartRef = useRef<HTMLCanvasElement | null>(null);
  const humChartRef = useRef<HTMLCanvasElement | null>(null);
  const gasChartRef = useRef<HTMLCanvasElement | null>(null);
  const waterChartRef = useRef<HTMLCanvasElement | null>(null);
  const flameChartRef = useRef<HTMLCanvasElement | null>(null);
  const vibrationChartRef = useRef<HTMLCanvasElement | null>(null);
  
  // Chart instances
  const tempChartInstance = useRef<any>(null);
  const humChartInstance = useRef<any>(null);
  const gasChartInstance = useRef<any>(null);
  const waterChartInstance = useRef<any>(null);
  const flameChartInstance = useRef<any>(null);
  const vibrationChartInstance = useRef<any>(null);
  
  // Function to update sensor readings
  const updateSensorReadings = async () => {
    try {
      console.log('Fetching ThingSpeak data...');
      const latestData = await getLatestReading().catch(err => {
        console.error('Error in getLatestReading():', err);
        // Fall back to mock data if real API fails
        return mockGetLatestReading();
      });
      
      if (latestData) {
        console.log('Got sensor data:', latestData);
        setLatestData(latestData);
        if (latestData.timestamp) {
          setLastUpdated(latestData.timestamp.toLocaleTimeString());
        }
      }
    } catch (error) {
      console.error('Error updating sensor readings:', error);
      // Set mock data as fallback
      const mockData = await mockGetLatestReading();
      setLatestData(mockData);
    }
  };
  
  // This function is now replaced by formatChartDataLocal
  
  // Function to update charts
  const updateCharts = async () => {
    try {
      console.log('Updating ThingSpeak charts...');
      // Fetch data from ThingSpeak with fallback to mock data
      const data = await fetchThingSpeakData(30).catch(err => {
        console.error('Error fetching ThingSpeak data:', err);
        return mockFetchThingSpeakData(30);
      });
      
      if (data.length === 0) {
        console.warn('No ThingSpeak data received, using mock data');
        const mockData = await mockFetchThingSpeakData(30);
        updateChartsWithData(mockData);
      } else {
        updateChartsWithData(data);
      }
    } catch (error) {
      console.error('Error updating charts:', error);
      // Use mock data as fallback
      const mockData = await mockFetchThingSpeakData(30);
      updateChartsWithData(mockData);
    }
  };
  
  // Local formatChartData function for mock data or if the imported one fails
  const formatChartDataLocal = (feeds: any[], fieldName: string) => {
    if (!feeds || !feeds.length) return { labels: [], values: [] };
    
    return {
      labels: feeds.map(item => new Date(item.created_at).toLocaleTimeString()),
      values: feeds.map(item => parseFloat(item[fieldName]) || 0)
    };
  };
  
  // Update all charts with provided data
  const updateChartsWithData = (data: any[]) => {
    try {
      // Update temperature chart
      if (tempChartInstance.current) {
        const { labels, values } = formatChartDataLocal(data, 'field1');
        tempChartInstance.current.data.labels = labels;
        tempChartInstance.current.data.datasets[0].data = values;
        tempChartInstance.current.update();
      }
      
      // Update humidity chart
      if (humChartInstance.current) {
        const { labels, values } = formatChartDataLocal(data, 'field2');
        humChartInstance.current.data.labels = labels;
        humChartInstance.current.data.datasets[0].data = values;
        humChartInstance.current.update();
      }
      
      // Update gas chart
      if (gasChartInstance.current) {
        const { labels, values } = formatChartDataLocal(data, 'field3');
        gasChartInstance.current.data.labels = labels;
        gasChartInstance.current.data.datasets[0].data = values;
        gasChartInstance.current.update();
      }
      
      // Update water level chart
      if (waterChartInstance.current) {
        const { labels, values } = formatChartDataLocal(data, 'field5');
        waterChartInstance.current.data.labels = labels;
        waterChartInstance.current.data.datasets[0].data = values;
        waterChartInstance.current.update();
      }
      
      // Update flame status chart
      if (flameChartInstance.current) {
        const labels = data.map(item => new Date(item.created_at).toLocaleTimeString());
        const values = data.map(item => parseInt(item.field4) === 1 ? 1 : 0);
        flameChartInstance.current.data.labels = labels;
        flameChartInstance.current.data.datasets[0].data = values;
        flameChartInstance.current.update();
      }
      
      // Update vibration status chart
      if (vibrationChartInstance.current) {
        const labels = data.map(item => new Date(item.created_at).toLocaleTimeString());
        const values = data.map(item => parseInt(item.field6) === 1 ? 1 : 0);
        vibrationChartInstance.current.data.labels = labels;
        vibrationChartInstance.current.data.datasets[0].data = values;
        vibrationChartInstance.current.update();
      }
    } catch (error) {
      console.error('Error updating chart data:', error);
    }
  };
  
  // Initialize charts with error handling
  const initializeCharts = () => {
    try {
      console.log('Initializing charts...');
      if (!Chart) {
        console.error('Chart.js not loaded!');
        return;
      }

      // Initialize temperature chart
      if (tempChartRef.current) {
        const ctx = tempChartRef.current.getContext('2d');
        if (ctx) {
          tempChartInstance.current = new Chart(ctx, {
            type: 'line',
            data: {
              labels: [],
              datasets: [{
                label: 'Temperature (°C)',
                data: [],
                borderColor: 'rgb(255, 99, 132)',
                backgroundColor: 'rgba(255, 99, 132, 0.2)',
                borderWidth: 2,
                tension: 0.1
              }]
            },
            options: {
              responsive: true,
              scales: {
                y: {
                  beginAtZero: false
                }
              }
            }
          });
        } else {
          console.error('Failed to get temperature chart context');
        }
      }
      
      // Initialize humidity chart
      if (humChartRef.current) {
        const ctx = humChartRef.current.getContext('2d');
        if (ctx) {
          humChartInstance.current = new Chart(ctx, {
            type: 'line',
            data: {
              labels: [],
              datasets: [{
                label: 'Humidity (%)',
                data: [],
                borderColor: 'rgb(54, 162, 235)',
                backgroundColor: 'rgba(54, 162, 235, 0.2)',
                borderWidth: 2,
                tension: 0.1
              }]
            },
            options: {
              responsive: true,
              scales: {
                y: {
                  beginAtZero: false
                }
              }
            }
          });
        } else {
          console.error('Failed to get humidity chart context');
        }
      }
      
      // Initialize gas chart
      if (gasChartRef.current) {
        const ctx = gasChartRef.current.getContext('2d');
        if (ctx) {
          gasChartInstance.current = new Chart(ctx, {
            type: 'line',
            data: {
              labels: [],
              datasets: [{
                label: 'Gas Value',
                data: [],
                borderColor: 'rgb(255, 159, 64)',
                backgroundColor: 'rgba(255, 159, 64, 0.2)',
                borderWidth: 2,
                tension: 0.1
              }]
            },
            options: {
              responsive: true,
              scales: {
                y: {
                  beginAtZero: true
                }
              }
            }
          });
        } else {
          console.error('Failed to get gas chart context');
        }
      }
      
      // Initialize water level chart
      if (waterChartRef.current) {
        const ctx = waterChartRef.current.getContext('2d');
        if (ctx) {
          waterChartInstance.current = new Chart(ctx, {
            type: 'line',
            data: {
              labels: [],
              datasets: [{
                label: 'Water Level',
                data: [],
                borderColor: 'rgb(75, 192, 192)',
                backgroundColor: 'rgba(75, 192, 192, 0.2)',
                borderWidth: 2,
                tension: 0.1
              }]
            },
            options: {
              responsive: true,
              scales: {
                y: {
                  beginAtZero: true
                }
              }
            }
          });
        } else {
          console.error('Failed to get water level chart context');
        }
      }
      
      // Initialize flame status chart
      if (flameChartRef.current) {
        const ctx = flameChartRef.current.getContext('2d');
        if (ctx) {
          flameChartInstance.current = new Chart(ctx, {
            type: 'line',
            data: {
              labels: [],
              datasets: [{
                label: 'Flame Status',
                data: [],
                borderColor: 'rgb(255, 0, 0)',
                backgroundColor: 'rgba(255, 0, 0, 0.2)',
                borderWidth: 2,
                tension: 0,
                stepped: true
              }]
            },
            options: {
              responsive: true,
              scales: {
                y: {
                  beginAtZero: true,
                  max: 1,
                  ticks: {
                    stepSize: 1,
                    callback: function(value) {
                      return value === 0 ? 'Not Detected' : 'Detected';
                    }
                  }
                }
              }
            }
          });
        } else {
          console.error('Failed to get flame chart context');
        }
      }
      
      // Initialize vibration status chart
      if (vibrationChartRef.current) {
        const ctx = vibrationChartRef.current.getContext('2d');
        if (ctx) {
          vibrationChartInstance.current = new Chart(ctx, {
            type: 'line',
            data: {
              labels: [],
              datasets: [{
                label: 'Vibration Status',
                data: [],
                borderColor: 'rgb(153, 102, 255)',
                backgroundColor: 'rgba(153, 102, 255, 0.2)',
                borderWidth: 2,
                tension: 0,
                stepped: true
              }]
            },
            options: {
              responsive: true,
              scales: {
                y: {
                  beginAtZero: true,
                  max: 1,
                  ticks: {
                    stepSize: 1,
                    callback: function(value) {
                      return value === 0 ? 'Not Detected' : 'Detected';
                    }
                  }
                }
              }
            }
          });
        } else {
          console.error('Failed to get vibration chart context');
        }
      }
      
      console.log('Charts initialized successfully!');
    } catch (error) {
      console.error('Error initializing charts:', error);
    }
  }; 
  
  // Initial setup and data fetching
  useEffect(() => {
    console.log('ThingSpeakDashboard mounted');
    
    let updateTimer: NodeJS.Timeout | null = null;
    
    try {
      // Initialize charts after DOM is ready
      const initTimeout = setTimeout(() => {
        try {
          console.log('Initializing ThingSpeak charts...');
          initializeCharts();
          
          // Initial data fetch
          updateSensorReadings()
            .catch(e => console.error('Error updating sensor readings:', e));
          
          updateCharts()
            .catch(e => console.error('Error updating charts:', e));
        } catch (e) {
          console.error('Error in ThingSpeak dashboard initialization:', e);
        }
      }, 1000);
      
      // Set up periodic updates every 15 seconds to match ThingSpeak rate limits
      updateTimer = setInterval(() => {
        updateSensorReadings();
        updateCharts();
      }, 15000);
      
      // Cleanup function
      return () => {
        console.log('ThingSpeakDashboard unmounting');
        clearTimeout(initTimeout);
        if (updateTimer) clearInterval(updateTimer);
        
        // Destroy charts to prevent memory leaks
        try {
          if (tempChartInstance.current) tempChartInstance.current.destroy();
          if (humChartInstance.current) humChartInstance.current.destroy();
          if (gasChartInstance.current) gasChartInstance.current.destroy();
          if (waterChartInstance.current) waterChartInstance.current.destroy();
        } catch (e) {
          console.error('Error destroying charts:', e);
        }
      };
    } catch (e) {
      console.error('Critical error in ThingSpeak dashboard:', e);
      return () => {
        if (updateTimer) clearInterval(updateTimer);
      };
    }
  }, []);
  
  return (
    <div className="thingspeak-dashboard">
      <h2 className="text-2xl font-bold mb-4">Real-time Sensor Monitoring</h2>
      
      {/* Sensor readings card */}
      <div className="bg-white rounded-lg shadow-md p-4 mb-6">
        <h3 className="text-lg font-semibold mb-2">Latest Sensor Readings</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {/* Temperature */}
          <div className="sensor-card">
            <div className="sensor-icon">🌡️</div>
            <div className="sensor-info">
              <div className="sensor-label">Temperature</div>
              <div className={`sensor-value ${latestData.temperature > TEMPERATURE_THRESHOLD ? 'text-red-600' : ''}`}>
                <span id="temperature">{latestData.temperature}</span> °C
              </div>
            </div>
          </div>

          {/* Humidity */}
          <div className="sensor-card">
            <div className="sensor-icon">💧</div>
            <div className="sensor-info">
              <div className="sensor-label">Humidity</div>
              <div className="sensor-value">
                <span id="humidity">{latestData.humidity}</span> %
              </div>
            </div>
          </div>

          {/* Gas */}
          <div className="sensor-card">
            <div className="sensor-icon">☁️</div>
            <div className="sensor-info">
              <div className="sensor-label">Gas Value</div>
              <div className={`sensor-value ${latestData.gasValue > GAS_THRESHOLD ? 'text-red-600' : ''}`}>
                <span id="gas">{latestData.gasValue}</span> ppm
              </div>
            </div>
          </div>

          {/* Flame */}
          <div className="sensor-card">
            <div className="sensor-icon">🔥</div>
            <div className="sensor-info">
              <div className="sensor-label">Flame Status</div>
              <div className={`sensor-value ${latestData.flameStatus ? 'text-red-600' : ''}`}>
                <span id="flame">{latestData.flameStatus ? 'Detected' : 'Not Detected'}</span>
              </div>
            </div>
          </div>

          {/* Water Level */}
          <div className="sensor-card">
            <div className="sensor-icon">🌊</div>
            <div className="sensor-info">
              <div className="sensor-label">Water Level</div>
              <div className={`sensor-value ${latestData.waterLevel > WATER_THRESHOLD ? 'text-red-600' : ''}`}>
                <span id="water">{latestData.waterLevel}</span>
              </div>
            </div>
          </div>

          {/* Vibration */}
          <div className="sensor-card">
            <div className="sensor-icon">📳</div>
            <div className="sensor-info">
              <div className="sensor-label">Vibration</div>
              <div className={`sensor-value ${latestData.vibrationStatus ? 'text-red-600' : ''}`}>
                <span id="vibration">{latestData.vibrationStatus ? 'Detected' : 'Not Detected'}</span>
              </div>
            </div>
          </div>
        </div>
        
        <div className="text-xs text-gray-500 mt-2">
          Last updated: {lastUpdated}
        </div>
      </div>

      {/* Charts section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Temperature Chart */}
        <div className="bg-white rounded-lg shadow-md p-4">
          <h3 className="text-lg font-semibold mb-2">Temperature History</h3>
          <div className="chart-container">
            <canvas ref={tempChartRef}></canvas>
          </div>
        </div>

        {/* Humidity Chart */}
        <div className="bg-white rounded-lg shadow-md p-4">
          <h3 className="text-lg font-semibold mb-2">Humidity History</h3>
          <div className="chart-container">
            <canvas ref={humChartRef}></canvas>
          </div>
        </div>
        
        {/* Gas Value Chart */}
        <div className="bg-white rounded-lg shadow-md p-4">
          <h3 className="text-lg font-semibold mb-2">Gas Value History</h3>
          <div className="chart-container">
            <canvas ref={gasChartRef}></canvas>
          </div>
        </div>
        
        {/* Water Level Chart */}
        <div className="bg-white rounded-lg shadow-md p-4">
          <h3 className="text-lg font-semibold mb-2">Water Level History</h3>
          <div className="chart-container">
            <canvas ref={waterChartRef}></canvas>
          </div>
        </div>
        
        {/* Flame Status Chart */}
        <div className="bg-white rounded-lg shadow-md p-4">
          <h3 className="text-lg font-semibold mb-2">Flame Status History</h3>
          <div className="chart-container">
            <canvas ref={flameChartRef}></canvas>
          </div>
        </div>
        
        {/* Vibration Status Chart */}
        <div className="bg-white rounded-lg shadow-md p-4">
          <h3 className="text-lg font-semibold mb-2">Vibration History</h3>
          <div className="chart-container">
            <canvas ref={vibrationChartRef}></canvas>
          </div>
        </div>
      </div>

      {/* ThingSpeak Embedded Charts */}
      <div className="mt-8 bg-white rounded-lg shadow-md p-4">
        <h3 className="text-lg font-semibold mb-4">Real time Visualizations</h3>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Temperature Embedded Chart */}
          <div className="chart-container">
            <h4 className="text-md font-medium mb-2">Temperature Chart</h4>
            <iframe 
              width="450" 
              height="260" 
              style={{ border: "1px solid #cccccc" }} 
              src={`https://thingspeak.com/channels/${CHANNEL_ID}/charts/1?api_key=${READ_API_KEY}&results=60&dynamic=true`}
              title="Temperature Chart"
            />
          </div>
          
          {/* Humidity Embedded Chart */}
          <div className="chart-container">
            <h4 className="text-md font-medium mb-2">Humidity Chart</h4>
            <iframe 
              width="450" 
              height="260" 
              style={{ border: "1px solid #cccccc" }} 
              src={`https://thingspeak.com/channels/${CHANNEL_ID}/charts/2?api_key=${READ_API_KEY}&results=60&dynamic=true`}
              title="Humidity Chart"
            />
          </div>
          
          {/* Gas Value Embedded Chart */}
          <div className="chart-container">
            <h4 className="text-md font-medium mb-2">Gas Value Chart</h4>
            <iframe 
              width="450" 
              height="260" 
              style={{ border: "1px solid #cccccc" }} 
              src={`https://thingspeak.com/channels/${CHANNEL_ID}/charts/3?api_key=${READ_API_KEY}&results=60&dynamic=true`}
              title="Gas Value Chart"
            />
          </div>
          
          {/* Flame Status Embedded Chart */}
          <div className="chart-container">
            <h4 className="text-md font-medium mb-2">Flame Status Chart</h4>
            <iframe 
              width="450" 
              height="260" 
              style={{ border: "1px solid #cccccc" }} 
              src={`https://thingspeak.com/channels/${CHANNEL_ID}/charts/4?api_key=${READ_API_KEY}&results=60&dynamic=true`}
              title="Flame Status Chart"
            />
          </div>
          
          {/* Water Level Embedded Chart */}
          <div className="chart-container">
            <h4 className="text-md font-medium mb-2">Water Level Chart</h4>
            <iframe 
              width="450" 
              height="260" 
              style={{ border: "1px solid #cccccc" }} 
              src={`https://thingspeak.com/channels/${CHANNEL_ID}/charts/5?api_key=${READ_API_KEY}&results=60&dynamic=true`}
              title="Water Level Chart"
            />
          </div>
          
          {/* Vibration Status Embedded Chart */}
          <div className="chart-container">
            <h4 className="text-md font-medium mb-2">Vibration Status Chart</h4>
            <iframe 
              width="450" 
              height="260" 
              style={{ border: "1px solid #cccccc" }} 
              src={`https://thingspeak.com/channels/${CHANNEL_ID}/charts/6?api_key=${READ_API_KEY}&results=60&dynamic=true`}
              title="Vibration Status Chart"
            />
          </div>
        </div>
      </div>

      {/* Custom styles are applied directly via Tailwind classes in the JSX */}
    </div>
  );
};

export default ThingSpeakDashboard;
