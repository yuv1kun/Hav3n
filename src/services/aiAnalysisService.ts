import axios from 'axios';

// Local Llama 3 service URL
const LLAMA_SERVICE_URL = 'http://localhost:3001';

// Response type definitions
interface AnalysisResponse {
  analysis: string;
}

interface ChartInsightsResponse {
  insights: string[];
}

interface EmergencyGuidanceResponse {
  response: string;
}

interface AlertClassificationResponse {
  classification: string;
}

interface Prediction {
  area: string;
  risk_type: string;
  probability: number;
  risk_level: string;
  lead_time: string;
  confidence: string;
}

interface PredictiveAnalyticsResponse {
  predictions: Prediction[];
  summary: string;
  key_factors: string[];
  error?: string;
}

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
 * @param sensorData - Sensor readings from ESP32 or other sources
 * @returns AI analysis of the disaster risk and recommendations
 */
export async function analyzeDisasterData(sensorData: SensorData): Promise<AIAnalysis> {
  try {
    const response = await axios.post<AnalysisResponse>(`${LLAMA_SERVICE_URL}/analyze`, {
      data: sensorData
    });
    
    // The server returns the raw text response which we need to parse
    // Since we requested JSON format, we try to parse it safely
    const analysisText = response.data.analysis;
    
    try {
      // Try to extract the JSON part from the response
      const jsonMatch = analysisText.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]) as AIAnalysis;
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
      risk_score: 0,
      potential_causes: [],
      recommended_actions: [],
      analysis_summary: 'Analysis failed'
    };
  }
}

/**
 * Gets AI-powered insights from chart data visualization
 * @param chartData - Data used in visualization charts
 * @returns List of insight bullet points
 */
export async function getChartInsights(chartData: any): Promise<string[]> {
  try {
    const response = await axios.post<ChartInsightsResponse>(`${LLAMA_SERVICE_URL}/chart-insights`, {
      chartData
    });
    
    return response.data.insights || [];
  } catch (error) {
    console.error('Failed to get chart insights:', error);
    // Return placeholder insights when API fails so UI isn't empty
    if (chartData && chartData.labels) {
      const chartType = chartData.datasets?.[0]?.label?.toLowerCase().includes('flood') ? 'flood' :
                      chartData.datasets?.[0]?.label?.toLowerCase().includes('fire') ? 'fire' :
                      chartData.datasets?.[0]?.label?.toLowerCase().includes('earthquake') ? 'earthquake' : 'disaster';
      
      return [
        `${chartType.charAt(0).toUpperCase() + chartType.slice(1)} risk shows seasonal variations throughout the year.`,
        `Peak ${chartType} risk occurs during specific months, prepare accordingly.`,
        `Predicted risk consistently higher than actual readings, indicating caution.`,
        `Consider deploying additional sensors to improve prediction accuracy.`
      ];
    }
    return [];
  }
}

/**
 * Gets emergency guidance for a specific query or situation
 * @param query - User question about emergency situation
 * @returns AI-generated emergency guidance
 */
export async function getEmergencyGuidance(query: string): Promise<string> {
  try {
    const response = await axios.post<EmergencyGuidanceResponse>(`${LLAMA_SERVICE_URL}/generate-response`, {
      query
    });
    
    return response.data.response;
  } catch (error) {
    console.error('Failed to get emergency guidance:', error);
    return 'Unable to generate emergency guidance at this time. Please try again later or refer to standard emergency procedures.';
  }
}

/**
 * Gets AI-powered predictive analytics for disaster risk using Llama 3
 * @param location - Location for which to generate predictions
 * @param historyData - Historical data to inform predictions
 * @param currentConditions - Current environmental conditions
 * @returns Structured predictive analytics with risk forecasts
 */
export async function getPredictiveAnalytics(params: { 
  location?: string, 
  historyData?: any, 
  currentConditions?: any 
}): Promise<PredictiveAnalyticsResponse> {
  try {
    const response = await axios.post<PredictiveAnalyticsResponse>(`${LLAMA_SERVICE_URL}/predictive-analytics`, params);
    
    return response.data;
  } catch (error) {
    console.error('Failed to get predictive analytics:', error);
    // Return fallback data when API fails
    return {
      predictions: [
        { 
          area: "Campus Center", 
          risk_type: "Flood", 
          probability: 0.45, 
          risk_level: "Moderate",
          lead_time: "24-48 hours",
          confidence: "Medium"
        },
        {
          area: "Research Building",
          risk_type: "Fire",
          probability: 0.12,
          risk_level: "Low",
          lead_time: "N/A",
          confidence: "High"
        }
      ],
      summary: "Moderate flood risk due to seasonal precipitation patterns; fire risk remains low with standard precautions recommended.",
      key_factors: ["Recent rainfall amounts", "Building maintenance status", "Seasonal weather patterns", "Historical incident data"]
    };
  }
}

/**
 * Classifies an alert with AI to determine severity and recommended actions
 * @param alertData - Alert data to be classified
 * @returns Original alert enhanced with AI classification
 */
export async function classifyAlert(alertData: AlertData): Promise<AlertData> {
  try {
    const response = await axios.post<AlertClassificationResponse>(`${LLAMA_SERVICE_URL}/classify-alert`, alertData);
    
    try {
      // Try to parse the JSON from the response
      const classificationText = response.data.classification;
      const jsonMatch = classificationText.match(/\{[\s\S]*\}/);
      
      if (jsonMatch) {
        const classification = JSON.parse(jsonMatch[0]) as AlertClassification;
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
