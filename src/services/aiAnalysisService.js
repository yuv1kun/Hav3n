import axios from 'axios';

// Local Llama 3 service URL
const LLAMA_SERVICE_URL = 'http://localhost:3001';

// Type definitions
export interface SensorData {
  temperature?: number;
  humidity?: number;
  gas_value?: number;
  gasValue?: number;
  flame_status?: boolean;
  flameStatus?: boolean;
  water_level?: number;
  waterLevel?: number;
  vibration_status?: boolean;
  vibrationStatus?: boolean;
  [key: string]: any;
}

export interface AIAnalysis {
  risk_level: string;
  risk_score: number;
  potential_causes: string[];
  recommended_actions: string[];
  analysis_summary: string;
  error?: string;
}

export interface ChartData {
  [key: string]: any;
}

export interface AlertClassification {
  severity: number; // 1-10
  category: string; // earthquake, fire, flood, gas_leak, other
  urgency: string; // immediate, high, medium, low
  recommended_actions: string[];
  affected_radius_meters: number;
}

export interface AlertData {
  id: string;
  type: string;
  message: string;
  timestamp: Date;
  severity: string;
  isActive: boolean;
  sensorData?: SensorData;
  aiClassification?: AlertClassification;
  [key: string]: any;
}

/**
 * Analyzes disaster sensor data using Llama 3 model via the local server
 * @param {Object} sensorData - Sensor readings from ESP32 or other sources
 * @returns {Object} AI analysis of the disaster risk and recommendations
 */
export async function analyzeDisasterData(sensorData) {
  try {
    const response = await axios.post(`${LLAMA_SERVICE_URL}/analyze`, {
      data: sensorData
    });
    
    // The server returns the raw text response which we need to parse
    // Since we requested JSON format, we try to parse it safely
    const analysisText = response.data.analysis;
    
    try {
      // Try to extract the JSON part from the response
      const jsonMatch = analysisText.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      } else {
        // If no JSON object found, return the raw text with a structured wrapper
        return {
          analysis_summary: analysisText,
          risk_level: "unknown",
          risk_score: 0,
          potential_causes: [],
          recommended_actions: []
        };
      }
    } catch (parseError) {
      console.error('Failed to parse AI analysis response:', parseError);
      return {
        analysis_summary: analysisText,
        risk_level: "unknown", 
        risk_score: 0,
        potential_causes: [],
        recommended_actions: []
      };
    }
  } catch (error) {
    console.error('AI analysis error:', error);
    return { 
      error: 'Failed to analyze data',
      risk_level: "unknown",
      risk_score: 0
    };
  }
}

/**
 * Gets AI-powered insights from chart data visualization
 * @param {Object} chartData - Data used in visualization charts
 * @returns {Array} List of insight bullet points
 */
export async function getChartInsights(chartData) {
  try {
    const response = await axios.post(`${LLAMA_SERVICE_URL}/chart-insights`, {
      chartData
    });
    
    return response.data.insights || [];
  } catch (error) {
    console.error('Failed to get chart insights:', error);
    return [];
  }
}

/**
 * Gets emergency guidance for a specific query or situation
 * @param {string} query - User question about emergency situation
 * @returns {string} AI-generated emergency guidance
 */
export async function getEmergencyGuidance(query) {
  try {
    const response = await axios.post(`${LLAMA_SERVICE_URL}/generate-response`, {
      query
    });
    
    return response.data.response;
  } catch (error) {
    console.error('Failed to get emergency guidance:', error);
    return 'Sorry, I could not process your request at this time.';
  }
}

/**
 * Classifies an alert with AI to determine severity and recommended actions
 * @param {Object} alertData - Alert data to be classified
 * @returns {Object} Original alert enhanced with AI classification
 */
export async function classifyAlert(alertData) {
  try {
    const response = await axios.post(`${LLAMA_SERVICE_URL}/classify-alert`, alertData);
    
    try {
      // Try to parse the JSON from the response
      const classificationText = response.data.classification;
      const jsonMatch = classificationText.match(/\{[\s\S]*\}/);
      
      if (jsonMatch) {
        const classification = JSON.parse(jsonMatch[0]);
        return {
          ...alertData,
          aiClassification: classification
        };
      } else {
        // If parsing fails, return the original alert
        return alertData;
      }
    } catch (parseError) {
      console.error('Failed to parse alert classification:', parseError);
      return alertData;
    }
  } catch (error) {
    console.error('Alert classification error:', error);
    return alertData;
  }
}
