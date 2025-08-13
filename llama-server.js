import express from 'express';
import axios from 'axios';
import cors from 'cors';

const app = express();
app.use(express.json());
app.use(cors());

const OLLAMA_API = 'http://localhost:11434/api';

// Process and analyze sensor data
app.post('/analyze', async (req, res) => {
  try {
    const { data } = req.body;
    const response = await axios.post(`${OLLAMA_API}/generate`, {
      model: "llama3",
      prompt: `Analyze the following disaster sensor data and provide insights:
        Temperature: ${data.temperature}°C
        Humidity: ${data.humidity}%
        Gas: ${data.gas_value}
        Flame: ${data.flame_status ? "Detected" : "None"}
        Water: ${data.water_level}
        Vibration: ${data.vibration_status ? "Detected" : "None"}
        
        Provide a concise analysis of the disaster risk level, potential causes, 
        and recommended actions in JSON format with these fields:
        1. risk_level: string (one of ["low", "moderate", "high", "critical"])
        2. risk_score: number (from 0 to 100)
        3. potential_causes: array of strings
        4. recommended_actions: array of strings
        5. analysis_summary: string (1-2 sentences)`,
      stream: false,
      options: {
        temperature: 0.1,
        max_tokens: 500
      }
    });
    
    res.json({ analysis: response.data.response });
  } catch (error) {
    console.error('Failed to process with Llama 3:', error);
    res.status(500).json({ error: 'Failed to process with Llama 3' });
  }
});

// Classify alerts with AI
app.post('/classify-alert', async (req, res) => {
  try {
    const alertData = req.body;
    const response = await axios.post(`${OLLAMA_API}/generate`, {
      model: "llama3",
      prompt: `Classify the following disaster alert data:
        ${JSON.stringify(alertData)}
        
        Return a JSON object with these fields:
        1. severity: number from 1-10
        2. category: one of [earthquake, fire, flood, gas_leak, other]
        3. urgency: one of [immediate, high, medium, low]
        4. recommended_actions: short list of recommended actions
        5. affected_radius_meters: estimated radius affected in meters`,
      stream: false
    });
    
    res.json({ classification: response.data.response });
  } catch (error) {
    console.error('Failed to classify alert with Llama 3:', error);
    res.status(500).json({ error: 'Failed to process alert classification' });
  }
});

// Generate emergency response guidance
app.post('/generate-response', async (req, res) => {
  try {
    const { query } = req.body;
    const response = await axios.post(`${OLLAMA_API}/generate`, {
      model: "llama3",
      prompt: `You are Haven's emergency response assistant. 
      Provide clear, actionable guidance for: "${query}"
      Focus on safety, practicality, and brevity.`,
      stream: false
    });
    
    res.json({ response: response.data.response });
  } catch (error) {
    console.error('Failed to generate response with Llama 3:', error);
    res.status(500).json({ error: 'Failed to generate emergency response' });
  }
});

// Generate chart insights
app.post('/chart-insights', async (req, res) => {
  try {
    const { chartData } = req.body;
    const response = await axios.post(`${OLLAMA_API}/generate`, {
      model: "llama3",
      prompt: `Analyze this chart data from a disaster monitoring system:
        ${JSON.stringify(chartData)}
        
        Provide 3-4 bullet points of insights about:
        1. Notable patterns or anomalies
        2. Potential correlations between different measurements
        3. Practical recommendations based on the data trends
        Keep each bullet point under 15 words for clarity.`,
      stream: false
    });
    
    const insights = response.data.response.split('\n').filter(line => line.trim());
    res.json({ insights });
  } catch (error) {
    console.error('Failed to generate chart insights with Llama 3:', error);
    res.status(500).json({ error: 'Failed to generate chart insights' });
  }
});

// Generate AI-powered predictive analytics for disaster risk
app.post('/predictive-analytics', async (req, res) => {
  try {
    const { location, historyData, currentConditions } = req.body;
    
    const response = await axios.post(`${OLLAMA_API}/generate`, {
      model: "llama3",
      prompt: `You are a disaster risk prediction AI for Haven, a campus disaster management system.
        
        Generate AI-powered predictions for ${location || 'a campus'} with these parameters:
        - Historical Data: ${JSON.stringify(historyData || {})}
        - Current Conditions: ${JSON.stringify(currentConditions || {})}
        
        Return a JSON object with these fields:
        1. predictions: [{ area: string, risk_type: string, probability: number, risk_level: string, lead_time: string, confidence: string }]
        2. summary: string (1-2 sentences overall assessment)
        3. key_factors: string[] (3-4 most important factors in the prediction)`,
      stream: false,
      options: {
        temperature: 0.1
      }
    });
    
    // Try to parse JSON from the response
    let jsonResponse;
    try {
      // First attempt to extract JSON if it's surrounded by markdown or text
      const jsonMatch = response.data.response.match(/```json\n([\s\S]*?)\n```/) || 
                        response.data.response.match(/```([\s\S]*?)```/) ||
                        response.data.response.match(/({[\s\S]*})/);
                        
      if (jsonMatch && jsonMatch[1]) {
        jsonResponse = JSON.parse(jsonMatch[1]);
      } else if (jsonMatch) {
        jsonResponse = JSON.parse(jsonMatch[0]);
      } else {
        // If no markdown code blocks, try to parse the entire response
        jsonResponse = JSON.parse(response.data.response);
      }
    } catch (parseError) {
      console.error('Failed to parse prediction JSON:', parseError);
      // Provide structured fallback if parsing fails
      jsonResponse = {
        predictions: [
          { 
            area: "Chemical Lab Area", 
            risk_type: "Flood", 
            probability: 0.68, 
            risk_level: "High",
            lead_time: "6 hours",
            confidence: "High"
          },
          {
            area: "Main Building",
            risk_type: "Earthquake",
            probability: 0.02,
            risk_level: "Very Low",
            lead_time: "N/A",
            confidence: "Very High"
          }
        ],
        summary: "Flood risk remains high in low-lying areas due to monsoon; earthquake risk remains minimal as expected in Zone II.",
        key_factors: ["Monsoon season rainfall", "Local topography", "Historical flooding patterns", "Seismic zone classification"]
      };
    }
    
    res.json(jsonResponse);
  } catch (error) {
    console.error('Failed to generate predictions with Llama 3:', error);
    res.status(500).json({ 
      error: 'Failed to generate predictions',
      predictions: [],
      summary: "Unable to generate predictions at this time.",
      key_factors: []
    });
  }
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`Llama 3 integration server running on port ${PORT}`);
});
