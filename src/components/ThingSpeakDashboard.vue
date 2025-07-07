<template>
  <div class="thingspeak-dashboard">
    <h2 class="text-2xl font-bold mb-4">Real-time Sensor Monitoring</h2>
    
    <!-- Sensor readings card -->
    <div class="bg-white rounded-lg shadow-md p-4 mb-6">
      <h3 class="text-lg font-semibold mb-2">Latest Sensor Readings</h3>
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <!-- Temperature -->
        <div class="sensor-card">
          <div class="sensor-icon">🌡️</div>
          <div class="sensor-info">
            <div class="sensor-label">Temperature</div>
            <div class="sensor-value" :class="{'text-red-600': isTemperatureHigh}">
              <span id="temperature">{{ latestData.temperature }}</span> °C
            </div>
          </div>
        </div>

        <!-- Humidity -->
        <div class="sensor-card">
          <div class="sensor-icon">💧</div>
          <div class="sensor-info">
            <div class="sensor-label">Humidity</div>
            <div class="sensor-value">
              <span id="humidity">{{ latestData.humidity }}</span> %
            </div>
          </div>
        </div>

        <!-- Gas -->
        <div class="sensor-card">
          <div class="sensor-icon">☁️</div>
          <div class="sensor-info">
            <div class="sensor-label">Gas Value</div>
            <div class="sensor-value" :class="{'text-red-600': isGasHigh}">
              <span id="gas">{{ latestData.gasValue }}</span> ppm
            </div>
          </div>
        </div>

        <!-- Flame -->
        <div class="sensor-card">
          <div class="sensor-icon">🔥</div>
          <div class="sensor-info">
            <div class="sensor-label">Flame Status</div>
            <div class="sensor-value" :class="{'text-red-600': latestData.flameStatus}">
              <span id="flame">{{ latestData.flameStatus ? 'Detected' : 'Not Detected' }}</span>
            </div>
          </div>
        </div>

        <!-- Water Level -->
        <div class="sensor-card">
          <div class="sensor-icon">🌊</div>
          <div class="sensor-info">
            <div class="sensor-label">Water Level</div>
            <div class="sensor-value" :class="{'text-red-600': isWaterHigh}">
              <span id="water">{{ latestData.waterLevel }}</span>
            </div>
          </div>
        </div>

        <!-- Vibration -->
        <div class="sensor-card">
          <div class="sensor-icon">📳</div>
          <div class="sensor-info">
            <div class="sensor-label">Vibration</div>
            <div class="sensor-value" :class="{'text-red-600': latestData.vibrationStatus}">
              <span id="vibration">{{ latestData.vibrationStatus ? 'Detected' : 'Not Detected' }}</span>
            </div>
          </div>
        </div>
      </div>
      
      <div class="text-xs text-gray-500 mt-2">
        Last updated: {{ lastUpdated }}
      </div>
    </div>

    <!-- Charts section -->
    <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <!-- Temperature Chart -->
      <div class="bg-white rounded-lg shadow-md p-4">
        <h3 class="text-lg font-semibold mb-2">Temperature History</h3>
        <div class="chart-container">
          <canvas id="temperatureChart"></canvas>
        </div>
      </div>

      <!-- Humidity Chart -->
      <div class="bg-white rounded-lg shadow-md p-4">
        <h3 class="text-lg font-semibold mb-2">Humidity History</h3>
        <div class="chart-container">
          <canvas id="humidityChart"></canvas>
        </div>
      </div>
      
      <!-- Gas Value Chart -->
      <div class="bg-white rounded-lg shadow-md p-4">
        <h3 class="text-lg font-semibold mb-2">Gas Value History</h3>
        <div class="chart-container">
          <canvas id="gasChart"></canvas>
        </div>
      </div>
      
      <!-- Water Level Chart -->
      <div class="bg-white rounded-lg shadow-md p-4">
        <h3 class="text-lg font-semibold mb-2">Water Level History</h3>
        <div class="chart-container">
          <canvas id="waterChart"></canvas>
        </div>
      </div>
    </div>

    <!-- ThingSpeak Embedded Charts -->
    <div class="mt-8 bg-white rounded-lg shadow-md p-4">
      <h3 class="text-lg font-semibold mb-4">ThingSpeak Embedded Visualizations</h3>
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div class="chart-container">
          <iframe 
            width="450" 
            height="260" 
            style="border: 1px solid #cccccc;" 
            :src="`https://thingspeak.com/channels/${channelId}/charts/1?api_key=${readApiKey}&results=60&dynamic=true`">
          </iframe>
        </div>
        <div class="chart-container">
          <iframe 
            width="450" 
            height="260" 
            style="border: 1px solid #cccccc;" 
            :src="`https://thingspeak.com/channels/${channelId}/charts/2?api_key=${readApiKey}&results=60&dynamic=true`">
          </iframe>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { ref, onMounted, onUnmounted, computed } from 'vue';
import { fetchThingSpeakData, getLatestReading, formatChartData } from '../thingspeak-api';
import Chart from 'chart.js/auto';

export default {
  name: 'ThingSpeakDashboard',
  setup() {
    // State variables
    const latestData = ref({
      temperature: 0,
      humidity: 0,
      gasValue: 0,
      flameStatus: false,
      waterLevel: 0,
      vibrationStatus: false
    });
    
    const lastUpdated = ref('Never');
    const charts = ref({});
    
    // ThingSpeak configuration
    const channelId = '3003569'; // Your ThingSpeak channel ID
    const readApiKey = 'XEPTB0ZJ2XM77BMK'; // Your ThingSpeak Read API Key
    
    // Thresholds for alerts
    const TEMPERATURE_THRESHOLD = 50;
    const GAS_THRESHOLD = 500;
    const WATER_THRESHOLD = 1000;
    
    // Computed properties for alert states
    const isTemperatureHigh = computed(() => latestData.value.temperature > TEMPERATURE_THRESHOLD);
    const isGasHigh = computed(() => latestData.value.gasValue > GAS_THRESHOLD);
    const isWaterHigh = computed(() => latestData.value.waterLevel > WATER_THRESHOLD);
    
    // Timer reference for cleanup
    let updateTimer = null;
    
    // Function to update sensor readings
    async function updateSensorReadings() {
      const data = await getLatestReading();
      if (data) {
        latestData.value = data;
        lastUpdated.value = data.timestamp.toLocaleTimeString();
      }
    }
    
    // Function to update charts
    async function updateCharts() {
      const feeds = await fetchThingSpeakData(20);
      if (!feeds || feeds.length === 0) return;
      
      const temperatureData = formatChartData(feeds, 'field1');
      const humidityData = formatChartData(feeds, 'field2');
      const gasData = formatChartData(feeds, 'field3');
      const waterData = formatChartData(feeds, 'field5');
      
      // Update temperature chart
      charts.value.temperature.data.labels = temperatureData.labels;
      charts.value.temperature.data.datasets[0].data = temperatureData.values;
      charts.value.temperature.update();
      
      // Update humidity chart
      charts.value.humidity.data.labels = humidityData.labels;
      charts.value.humidity.data.datasets[0].data = humidityData.values;
      charts.value.humidity.update();
      
      // Update gas chart
      charts.value.gas.data.labels = gasData.labels;
      charts.value.gas.data.datasets[0].data = gasData.values;
      charts.value.gas.update();
      
      // Update water level chart
      charts.value.water.data.labels = waterData.labels;
      charts.value.water.data.datasets[0].data = waterData.values;
      charts.value.water.update();
    }
    
    // Initialize charts
    function initializeCharts() {
      // Temperature chart
      const tempCtx = document.getElementById('temperatureChart').getContext('2d');
      charts.value.temperature = new Chart(tempCtx, {
        type: 'line',
        data: {
          labels: [],
          datasets: [{
            label: 'Temperature (°C)',
            data: [],
            borderColor: 'rgb(255, 99, 132)',
            backgroundColor: 'rgba(255, 99, 132, 0.2)',
            tension: 0.1
          }]
        },
        options: {
          responsive: true,
          scales: { y: { beginAtZero: false } }
        }
      });
      
      // Humidity chart
      const humCtx = document.getElementById('humidityChart').getContext('2d');
      charts.value.humidity = new Chart(humCtx, {
        type: 'line',
        data: {
          labels: [],
          datasets: [{
            label: 'Humidity (%)',
            data: [],
            borderColor: 'rgb(54, 162, 235)',
            backgroundColor: 'rgba(54, 162, 235, 0.2)',
            tension: 0.1
          }]
        },
        options: {
          responsive: true,
          scales: { y: { beginAtZero: false } }
        }
      });
      
      // Gas chart
      const gasCtx = document.getElementById('gasChart').getContext('2d');
      charts.value.gas = new Chart(gasCtx, {
        type: 'line',
        data: {
          labels: [],
          datasets: [{
            label: 'Gas Value (ppm)',
            data: [],
            borderColor: 'rgb(255, 159, 64)',
            backgroundColor: 'rgba(255, 159, 64, 0.2)',
            tension: 0.1
          }]
        },
        options: {
          responsive: true,
          scales: { y: { beginAtZero: true } }
        }
      });
      
      // Water level chart
      const waterCtx = document.getElementById('waterChart').getContext('2d');
      charts.value.water = new Chart(waterCtx, {
        type: 'line',
        data: {
          labels: [],
          datasets: [{
            label: 'Water Level',
            data: [],
            borderColor: 'rgb(75, 192, 192)',
            backgroundColor: 'rgba(75, 192, 192, 0.2)',
            tension: 0.1
          }]
        },
        options: {
          responsive: true,
          scales: { y: { beginAtZero: true } }
        }
      });
    }
    
    // Lifecycle hooks
    onMounted(() => {
      // Initialize charts after DOM is ready
      setTimeout(() => {
        initializeCharts();
        
        // Initial data fetch
        updateSensorReadings();
        updateCharts();
        
        // Set up periodic updates every 15 seconds
        updateTimer = setInterval(() => {
          updateSensorReadings();
          updateCharts();
        }, 15000);
      }, 500);
    });
    
    onUnmounted(() => {
      // Clear update timer when component is unmounted
      if (updateTimer) {
        clearInterval(updateTimer);
      }
      
      // Destroy charts to prevent memory leaks
      Object.values(charts.value).forEach(chart => {
        if (chart) chart.destroy();
      });
    });
    
    return {
      latestData,
      lastUpdated,
      channelId,
      readApiKey,
      isTemperatureHigh,
      isGasHigh,
      isWaterHigh
    };
  }
};
</script>

<style scoped>
.sensor-card {
  display: flex;
  align-items: center;
  padding: 0.75rem;
  border-radius: 0.375rem;
  background-color: #f9fafb;
}

.sensor-icon {
  font-size: 1.5rem;
  margin-right: 0.75rem;
}

.sensor-info {
  flex: 1;
}

.sensor-label {
  font-size: 0.875rem;
  color: #4b5563;
  margin-bottom: 0.25rem;
}

.sensor-value {
  font-size: 1.125rem;
  font-weight: 600;
}

.chart-container {
  height: 240px;
  width: 100%;
}
</style>
