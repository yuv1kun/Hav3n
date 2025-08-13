/**
 * ThingSpeak API Integration
 * This file handles fetching and processing data from ThingSpeak for real-time sensor monitoring
 */

// ThingSpeak API configuration from environment variables
const CHANNEL_ID = import.meta.env.VITE_THINGSPEAK_CHANNEL_ID || '';  // ThingSpeak channel ID
const READ_API_KEY = import.meta.env.VITE_THINGSPEAK_READ_API_KEY || '';  // ThingSpeak Read API Key
const API_BASE_URL = `https://api.thingspeak.com/channels/${CHANNEL_ID}/feeds.json`;

/**
 * Fetches the latest data from ThingSpeak
 * @param {number} results - Number of data points to retrieve (default 20)
 * @returns {Promise<Array>} - Array of feed data objects
 */
export async function fetchThingSpeakData(results = 20) {
  try {
    const response = await fetch(`${API_BASE_URL}?api_key=${READ_API_KEY}&results=${results}`);
    
    if (!response.ok) {
      throw new Error(`HTTP error! Status: ${response.status}`);
    }
    
    const data = await response.json();
    return data.feeds || [];
  } catch (error) {
    console.error('Error fetching ThingSpeak data:', error);
    return [];
  }
}

/**
 * Gets the latest sensor reading from ThingSpeak
 * @returns {Promise<Object|null>} - Latest sensor reading or null if error
 */
export async function getLatestReading() {
  try {
    const feeds = await fetchThingSpeakData(1);
    if (feeds && feeds.length > 0) {
      return {
        timestamp: new Date(feeds[0].created_at),
        temperature: parseFloat(feeds[0].field1) || 0,
        humidity: parseFloat(feeds[0].field2) || 0,
        gasValue: parseInt(feeds[0].field3) || 0,
        flameStatus: feeds[0].field4 === '1',
        waterLevel: parseInt(feeds[0].field5) || 0,
        vibrationStatus: feeds[0].field6 === '1'
      };
    }
    return null;
  } catch (error) {
    console.error('Error getting latest reading:', error);
    return null;
  }
}

/**
 * Formats ThingSpeak data for chart.js
 * @param {Array} feeds - ThingSpeak feed data
 * @param {string} fieldName - The field to extract (field1, field2, etc)
 * @returns {Object} - Formatted data for chart.js
 */
export function formatChartData(feeds, fieldName) {
  if (!feeds || !feeds.length) return { labels: [], values: [] };
  
  return {
    labels: feeds.map(item => new Date(item.created_at).toLocaleTimeString()),
    values: feeds.map(item => parseFloat(item[fieldName]) || 0)
  };
}
