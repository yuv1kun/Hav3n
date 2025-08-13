import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { getLatestReading } from '../thingspeak-api';
import { classifyAlert } from '../services/aiAnalysisService';

// Import Alert classification type
import { AlertClassification } from '../services/aiAnalysisService';

// Define the structure for an alert
export interface Alert {
  id: string;
  type: 'temperature' | 'gas' | 'flame' | 'water' | 'vibration';
  message: string;
  timestamp: Date;
  severity: 'warning' | 'danger';
  isActive: boolean;
  aiClassification?: AlertClassification;
}

interface AlertContextType {
  alerts: Alert[];
  activeAlerts: Alert[];
  alertHistory: Alert[];
  clearAlert: (id: string) => void;
  clearAllAlerts: () => void;
}

const AlertContext = createContext<AlertContextType | undefined>(undefined);

// Thresholds for alerts (matching ESP32 values)
const THRESHOLDS = {
  temperature: 50.0,
  gas: 500,
  water: 1000,
};

export const AlertProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const alertSoundRef = React.useRef<HTMLAudioElement | null>(null);

  // Initialize the audio element on component mount
  useEffect(() => {
    alertSoundRef.current = new Audio('/alert-sound.mp3');
    alertSoundRef.current.preload = 'auto';
    
    // Cleanup on unmount
    return () => {
      if (alertSoundRef.current) {
        alertSoundRef.current.pause();
        alertSoundRef.current = null;
      }
    };
  }, []);
  
  // Function to play alert sound
  const playAlertSound = () => {
    if (alertSoundRef.current) {
      // Reset the audio to the beginning if it's already playing
      alertSoundRef.current.pause();
      alertSoundRef.current.currentTime = 0;
      
      // Play the sound with better error handling
      alertSoundRef.current.play().catch(error => {
        console.error('Error playing alert sound:', error);
        // Create a new audio instance as fallback
        const fallbackSound = new Audio('/alert-sound.mp3');
        fallbackSound.play().catch(err => 
          console.error('Failed to play fallback alert sound:', err)
        );
      });
    }
  };

  // Poll sensor data and check for alerts
  useEffect(() => {
    const checkSensorData = async () => {
      try {
        const reading = await getLatestReading();
        
        if (!reading) return;
        
        const newAlerts: Alert[] = [];
        const timestamp = new Date();
        
        // Check temperature
        if (reading.temperature > THRESHOLDS.temperature) {
          newAlerts.push({
            id: `temp-${timestamp.getTime()}`,
            type: 'temperature',
            message: `High temperature detected: ${reading.temperature.toFixed(1)}°C`,
            timestamp,
            severity: 'danger',
            isActive: true
          });
        }
        
        // Check gas level
        if (reading.gasValue > THRESHOLDS.gas) {
          newAlerts.push({
            id: `gas-${timestamp.getTime()}`,
            type: 'gas',
            message: `Gas leak detected: ${reading.gasValue} ppm`,
            timestamp,
            severity: 'danger',
            isActive: true
          });
        }
        
        // Check flame status
        if (reading.flameStatus) {
          newAlerts.push({
            id: `flame-${timestamp.getTime()}`,
            type: 'flame',
            message: 'Fire detected!',
            timestamp,
            severity: 'danger',
            isActive: true
          });
        }
        
        // Check water level
        if (reading.waterLevel > THRESHOLDS.water) {
          newAlerts.push({
            id: `water-${timestamp.getTime()}`,
            type: 'water',
            message: `Flood risk detected: Water level ${reading.waterLevel}`,
            timestamp,
            severity: 'danger',
            isActive: true
          });
        }
        
        // Check vibration status
        if (reading.vibrationStatus) {
          newAlerts.push({
            id: `vibration-${timestamp.getTime()}`,
            type: 'vibration',
            message: 'Earthquake/vibration detected!',
            timestamp,
            severity: 'danger',
            isActive: true
          });
        }
        
        if (newAlerts.length > 0) {
          // Process alerts with AI classification before adding them
          const processedAlerts = await Promise.all(
            newAlerts.map(async (alert) => {
              try {
                // Create a data object with relevant sensor data to help the AI
                const alertData = {
                  ...alert,
                  sensorData: {
                    temperature: reading.temperature,
                    humidity: reading.humidity,
                    gasValue: reading.gasValue,
                    flameStatus: reading.flameStatus,
                    waterLevel: reading.waterLevel,
                    vibrationStatus: reading.vibrationStatus
                  }
                };
                
                // Classify the alert with Llama 3
                const enhancedAlert = await classifyAlert(alertData);
                console.log('AI-enhanced alert:', enhancedAlert);
                // Ensure the enhancedAlert conforms to Alert interface
                return {
                  ...alert,
                  aiClassification: enhancedAlert.aiClassification
                };
              } catch (error) {
                console.error('Error classifying alert:', error);
                return alert; // Return original alert if classification fails
              }
            })
          );
          
          // Add AI-enhanced alerts to the state
          setAlerts(prev => [...processedAlerts, ...prev]);
          
          // Play alert sound when new alerts are detected
          playAlertSound();
          console.log('New alerts detected, playing sound notification');
        }
      } catch (error) {
        console.error('Error checking sensor data:', error);
      }
    };

    // Check for alerts every 10 seconds
    const intervalId = setInterval(checkSensorData, 10000);
    
    // Initial check
    checkSensorData();
    
    return () => clearInterval(intervalId);
  }, []);

  const clearAlert = (id: string) => {
    setAlerts(prev => 
      prev.map(alert => 
        alert.id === id 
          ? { ...alert, isActive: false } 
          : alert
      )
    );
  };

  const clearAllAlerts = () => {
    setAlerts(prev => 
      prev.map(alert => ({ ...alert, isActive: false }))
    );
  };

  // Filter active alerts and alert history
  const activeAlerts = alerts.filter(alert => alert.isActive);
  const alertHistory = [...alerts].sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());

  return (
    <AlertContext.Provider value={{ 
      alerts, 
      activeAlerts, 
      alertHistory, 
      clearAlert, 
      clearAllAlerts 
    }}>
      {children}
    </AlertContext.Provider>
  );
};

export const useAlerts = () => {
  const context = useContext(AlertContext);
  if (context === undefined) {
    throw new Error('useAlerts must be used within an AlertProvider');
  }
  return context;
};
