// ESP32 Serial Port Server
// This script reads sensor data from a connected ESP32 board and forwards it to Supabase

const { SerialPort } = require('serialport');
const { ReadlineParser } = require('@serialport/parser-readline');
const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

// Supabase configuration - reads from .env file or uses hardcoded values
const supabaseUrl = process.env.VITE_SUPABASE_URL || 'https://diijifrdwpqgxeeaubnz.supabase.co';
const supabaseAnonKey = process.env.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRpaWppZnJkd3BxZ3hlZWF1Ym56Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDY1NDU0NjcsImV4cCI6MjA2MjEyMTQ2N30.rY4EIIJFEiwPwQB46dx72GW4YekrFFC64DWjPPr7R7c';
const supabase = createClient(supabaseUrl, supabaseAnonKey);

// Edge function URL - same as in the ESP32 code
const edgeFunctionUrl = 'https://diijifrdwpqgxeeaubnz.supabase.co/functions/v1/sensor-data';

// Serial port configuration
let port;
let parser;
let connectedDevice = null;
let deviceId = "ESP32_001"; // Default device ID if not provided by ESP32

// Device information - this should match a device in your sensor_devices table
const deviceInfo = {
  name: "Local ESP32",
  type: "environmental",
  subtype: "multi-sensor",
  latitude: 0, // Update with actual location
  longitude: 0, // Update with actual location
  location_description: "Directly Connected",
  device_id: deviceId,
  status: "active",
  battery_level: 100, // Assuming direct power
};

// Function to detect and connect to ESP32
async function detectESP32() {
  try {
    // List available ports
    const ports = await SerialPort.list();
    console.log("Available ports:");
    ports.forEach(port => console.log(` - ${port.path} (${port.manufacturer || 'unknown manufacturer'})`));
    
    // Look for ESP32 device - this might need adjustment based on your ESP32 USB identifier
    const esp32Port = ports.find(port => 
      port.manufacturer?.includes('Silicon Labs') || 
      port.manufacturer?.includes('FTDI') || 
      port.manufacturer?.includes('CP210x')
    );
    
    if (esp32Port) {
      console.log(`Found potential ESP32 device at ${esp32Port.path}`);
      return esp32Port.path;
    } else {
      console.log("No ESP32 device found");
      return null;
    }
  } catch (error) {
    console.error("Error detecting ESP32:", error);
    return null;
  }
}

// Function to connect to ESP32
async function connectToESP32() {
  try {
    const portPath = await detectESP32();
    if (!portPath) {
      console.log("No ESP32 found, will retry in 5 seconds");
      setTimeout(connectToESP32, 5000);
      return;
    }
    
    // Initialize serial port
    port = new SerialPort({ path: portPath, baudRate: 115200 });
    parser = port.pipe(new ReadlineParser({ delimiter: '\n' }));
    
    port.on('open', async () => {
      console.log(`Connected to ESP32 at ${portPath}`);
      connectedDevice = portPath;
      
      // Check if device already exists in database
      const { data: existingDevices } = await supabase
        .from('sensor_devices')
        .select('*')
        .eq('device_id', deviceId);
      
      // If device doesn't exist, create it
      if (!existingDevices || existingDevices.length === 0) {
        const { data, error } = await supabase
          .from('sensor_devices')
          .insert([deviceInfo]);
          
        if (error) {
          console.error("Error creating device:", error);
        } else {
          console.log("Created device in database:", data);
        }
      } else {
        console.log("Device already exists in database");
        
        // Update the device to ensure it's marked as active
        const { error } = await supabase
          .from('sensor_devices')
          .update({ status: 'active', last_seen: new Date().toISOString() })
          .eq('device_id', deviceId);
          
        if (error) {
          console.error("Error updating device status:", error);
        }
      }
    });
    
    port.on('error', (err) => {
      console.error("Serial port error:", err);
      connectedDevice = null;
      setTimeout(connectToESP32, 5000);
    });
    
    port.on('close', () => {
      console.log("Serial port closed");
      connectedDevice = null;
      setTimeout(connectToESP32, 5000);
    });
    
    // Handle data from ESP32
    parser.on('data', async (data) => {
      try {
        // Try to parse the data as JSON
        const sensorData = JSON.parse(data);
        console.log("Received sensor data:", sensorData);
        
        // Extract the device ID if provided
        if (sensorData.device_id) {
          deviceId = sensorData.device_id;
        }
        
        // Format the data for Supabase
        const reading = {
          device_id: deviceId,
          timestamp: new Date().toISOString(),
          temperature: sensorData.temperature || null,
          humidity: sensorData.humidity || null,
          gas_value: sensorData.gas_value || null,
          flame_status: sensorData.flame_status || null,
          water_level: sensorData.water_level || null,
          vibration_status: sensorData.vibration_status || null
        };
        
        // Option 1: Insert the reading directly into Supabase
        const { data: insertedData, error } = await supabase
          .from('sensor_readings')
          .insert([reading]);
          
        if (error) {
          console.error("Error inserting reading:", error);
        } else {
          console.log("Inserted reading:", insertedData);
        }
        
        // Option 2: Also send data to the same edge function used by ESP32
        try {
          const response = await fetch(edgeFunctionUrl, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'apikey': supabaseAnonKey,
              'Authorization': `Bearer ${supabaseAnonKey}`
            },
            body: JSON.stringify(reading)
          });
          
          if (response.ok) {
            console.log('Successfully sent to edge function');
          } else {
            console.error('Error sending to edge function:', await response.text());
          }
        } catch (fetchError) {
          console.error('Error calling edge function:', fetchError);
        }
      } catch (e) {
        console.log("Received non-JSON data:", data);
      }
    });
    
  } catch (error) {
    console.error("Error connecting to ESP32:", error);
    setTimeout(connectToESP32, 5000);
  }
}

// Start the application
console.log("Starting ESP32 Serial Server...");
connectToESP32();

// Set up auto-reconnect
setInterval(async () => {
  if (!connectedDevice) {
    console.log("No connected device, attempting to reconnect...");
    connectToESP32();
  } else {
    // Update last_seen timestamp
    const { error } = await supabase
      .from('sensor_devices')
      .update({ last_seen: new Date().toISOString() })
      .eq('device_id', deviceId);
      
    if (error) {
      console.error("Error updating last_seen:", error);
    }
  }
}, 30000); // Check every 30 seconds
