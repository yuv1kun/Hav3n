// Disaster Management System with ESP32 - Updated for Haven Platform
// Sensors: DHT11, MQ-2, Flame, Water Level (HW-038), Vibration (HW-072)
// Communication: WiFi to Supabase Edge Function + Direct Serial Connection

#include <DHT.h>
#include <WiFi.h>
#include <HTTPClient.h>
#include <ArduinoJson.h>
#include <ThingSpeak.h>

// --- WiFi Credentials ---
const char* ssid = "Airtel_BDA-1403";
const char* password = "@bdaflat1403@";

// --- Supabase Edge Function URL ---
const char* serverURL = "https://diijifrdwpqgxeeaubnz.supabase.co/functions/v1/sensor-data";
const char* apiKey = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRpaWppZnJkd3BxZ3hlZWF1Ym56Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDY1NDU0NjcsImV4cCI6MjA2MjEyMTQ2N30.rY4EIIJFEiwPwQB46dx72GW4YekrFFC64DWjPPr7R7c"; // Replace with your actual anon key

// --- ThingSpeak Configuration ---
unsigned long channelID = 3003569; // Replace with your ThingSpeak Channel ID
const char* thingSpeakWriteAPIKey = "EOETJISO9HHX62P9"; // Replace with your Write API Key
WiFiClient thingSpeakClient;

// --- Device Configuration ---
const char* deviceId = "ESP32_001"; // Change this for each ESP32 device

// --- Pins ---
#define DHTPIN 4
#define DHTTYPE DHT11
#define MQ2_PIN 34
#define FLAME_PIN 35
#define WATER_LEVEL_PIN 32
#define VIBRATION_PIN 33
#define BUZZER_PIN 18
#define LED_PIN 2  // Built-in LED for status indication

// --- Objects ---
DHT dht(DHTPIN, DHTTYPE);
HTTPClient http;

// --- Thresholds ---
float tempThreshold = 50.0;
int gasThreshold = 500;
int waterThreshold = 1000;

// --- Timing ---
unsigned long lastSensorRead = 0;
unsigned long sensorInterval = 1000; // Send data every 5 seconds
unsigned long lastHeartbeat = 0;
unsigned long heartbeatInterval = 10000; // Heartbeat every 30 seconds

void setup() {
  Serial.begin(115200);
  Serial.println("Haven Disaster Management System - ESP32");
  Serial.println("=========================================");

  // Initialize pins
  pinMode(FLAME_PIN, INPUT);
  pinMode(MQ2_PIN, INPUT);
  pinMode(WATER_LEVEL_PIN, INPUT);
  pinMode(VIBRATION_PIN, INPUT);
  pinMode(BUZZER_PIN, OUTPUT);
  pinMode(LED_PIN, OUTPUT);

  // Initialize DHT sensor
  dht.begin();

  // Connect to WiFi
  connectToWiFi();
  
  // Initialize ThingSpeak
  ThingSpeak.begin(thingSpeakClient);

  Serial.println("System initialized successfully!");
  Serial.print("Device ID: ");
  Serial.println(deviceId);
  
  // Initial status indication
  blinkLED(3, 200); // 3 quick blinks to indicate successful initialization
}

void loop() {
  unsigned long currentTime = millis();

  // Check WiFi connection
  if (WiFi.status() != WL_CONNECTED) {
    Serial.println("WiFi disconnected. Reconnecting...");
    connectToWiFi();
  }

  // Read and send sensor data
  if (currentTime - lastSensorRead >= sensorInterval) {
    readAndSendSensorData();
    lastSensorRead = currentTime;
  }

  // Send heartbeat
  if (currentTime - lastHeartbeat >= heartbeatInterval) {
    sendHeartbeat();
    lastHeartbeat = currentTime;
  }

  delay(100); // Small delay to prevent watchdog issues
}

void connectToWiFi() {
  WiFi.begin(ssid, password);
  Serial.print("Connecting to WiFi");
  
  int attempts = 0;
  while (WiFi.status() != WL_CONNECTED && attempts < 20) {
    delay(500);
    Serial.print(".");
    attempts++;
  }
  
  if (WiFi.status() == WL_CONNECTED) {
    Serial.println();
    Serial.println("WiFi connected successfully!");
    Serial.print("IP address: ");
    Serial.println(WiFi.localIP());
    digitalWrite(LED_PIN, HIGH); // Turn on LED to indicate WiFi connection
  } else {
    Serial.println();
    Serial.println("Failed to connect to WiFi!");
    digitalWrite(LED_PIN, LOW);
  }
}

void readAndSendSensorData() {
  // Read sensor values
  float temperature = dht.readTemperature();
  float humidity = dht.readHumidity();
  int gasValue = analogRead(MQ2_PIN);
  bool flameDetected = (digitalRead(FLAME_PIN) == LOW); // LOW means flame detected
  int waterLevel = analogRead(WATER_LEVEL_PIN);
  bool vibrationDetected = (digitalRead(VIBRATION_PIN) == HIGH);

  // Print sensor readings to Serial Monitor
  Serial.println("\n--- Sensor Readings ---");
  Serial.print("Temperature: "); 
  Serial.print(isnan(temperature) ? 0 : temperature); 
  Serial.println(" °C");
  Serial.print("Humidity: "); 
  Serial.print(isnan(humidity) ? 0 : humidity); 
  Serial.println(" %");
  Serial.print("Gas Value: "); 
  Serial.println(gasValue);
  Serial.print("Flame Detected: "); 
  Serial.println(flameDetected ? "YES" : "NO");
  Serial.print("Water Level: "); 
  Serial.println(waterLevel);
  Serial.print("Vibration Detected: "); 
  Serial.println(vibrationDetected ? "YES" : "NO");

  // Send JSON data over serial for direct connection
  StaticJsonDocument<300> jsonDoc;
  jsonDoc["device_id"] = deviceId;
  jsonDoc["temperature"] = isnan(temperature) ? 0 : temperature;
  jsonDoc["humidity"] = isnan(humidity) ? 0 : humidity;
  jsonDoc["gas_value"] = gasValue;
  jsonDoc["flame_status"] = flameDetected;
  jsonDoc["water_level"] = waterLevel;
  jsonDoc["vibration_status"] = vibrationDetected;
  
  // Serialize JSON to Serial port for the serial server
  serializeJson(jsonDoc, Serial);
  Serial.println(); // Add newline for the parser

  // Check for danger conditions
  bool dangerDetected = checkDangerConditions(temperature, gasValue, flameDetected, waterLevel, vibrationDetected);
  
  // Control buzzer based on danger
  digitalWrite(BUZZER_PIN, dangerDetected ? HIGH : LOW);

  // Send data to Haven platform
  if (WiFi.status() == WL_CONNECTED) {
    sendDataToHaven(temperature, humidity, gasValue, flameDetected, waterLevel, vibrationDetected);
    sendDataToThingSpeak(temperature, humidity, gasValue, flameDetected, waterLevel, vibrationDetected);
  } else {
    Serial.println("WiFi not connected. Using serial connection only.");
  }
}

bool checkDangerConditions(float temp, int gas, bool flame, int water, bool vibration) {
  bool danger = false;

  if (!isnan(temp) && temp > tempThreshold) {
    Serial.println("⚠️  HIGH TEMPERATURE ALERT!");
    danger = true;
  }

  if (gas > gasThreshold) {
    Serial.println("⚠️  GAS LEAK ALERT!");
    danger = true;
  }

  if (flame) {
    Serial.println("🔥 FLAME DETECTED ALERT!");
    danger = true;
  }

  if (water > waterThreshold) {
    Serial.println("🌊 FLOOD ALERT!");
    danger = true;
  }

  if (vibration) {
    Serial.println("📳 VIBRATION/EARTHQUAKE ALERT!");
    danger = true;
  }

  return danger;
}

void sendDataToHaven(float temp, float hum, int gas, bool flame, int water, bool vibration) {
  if (WiFi.status() == WL_CONNECTED) {
    http.begin(serverURL);
    http.addHeader("Content-Type", "application/json");
    http.addHeader("apikey", apiKey);
    http.addHeader("Authorization", String("Bearer ") + apiKey);

    // Create JSON payload
    StaticJsonDocument<300> doc;
    doc["device_id"] = deviceId;
    doc["temperature"] = isnan(temp) ? 0 : temp;
    doc["humidity"] = isnan(hum) ? 0 : hum;
    doc["gas_value"] = gas;
    doc["flame_status"] = flame;
    doc["water_level"] = water;
    doc["vibration_status"] = vibration;

    String jsonString;
    serializeJson(doc, jsonString);

    Serial.println("\nSending data to Haven platform...");
    Serial.println("Payload: " + jsonString);

    int httpResponseCode = http.POST(jsonString);

    if (httpResponseCode > 0) {
      String response = http.getString();
      Serial.print("HTTP Response Code: ");
      Serial.println(httpResponseCode);
      Serial.print("Response: ");
      Serial.println(response);
      
      if (httpResponseCode == 200) {
        Serial.println("✅ Data sent successfully!");
        blinkLED(1, 100); // Single quick blink for successful transmission
      } else {
        Serial.println("❌ Error sending data!");
        blinkLED(2, 300); // Two slow blinks for error
      }
    } else {
      Serial.print("❌ HTTP Error: ");
      Serial.println(httpResponseCode);
      blinkLED(3, 500); // Three slow blinks for HTTP error
    }

    http.end();
  }
}

void sendHeartbeat() {
  Serial.println("\n💓 Sending heartbeat...");
  // Heartbeat can be a simple sensor reading with current timestamp
  // This helps track device connectivity
  readAndSendSensorData();
}

void blinkLED(int times, int delayMs) {
  for (int i = 0; i < times; i++) {
    digitalWrite(LED_PIN, LOW);
    delay(delayMs);
    digitalWrite(LED_PIN, HIGH);
    delay(delayMs);
  }
}

// Send data to ThingSpeak
void sendDataToThingSpeak(float temp, float hum, int gas, bool flame, int water, bool vibration) {
  // Set ThingSpeak fields
  ThingSpeak.setField(1, isnan(temp) ? 0 : temp);
  ThingSpeak.setField(2, isnan(hum) ? 0 : hum);
  ThingSpeak.setField(3, gas);
  ThingSpeak.setField(4, flame ? 1 : 0); // Convert boolean to int
  ThingSpeak.setField(5, water);
  ThingSpeak.setField(6, vibration ? 1 : 0); // Convert boolean to int

  // Write to the ThingSpeak channel
  Serial.println("\nSending data to ThingSpeak...");
  int httpCode = ThingSpeak.writeFields(channelID, thingSpeakWriteAPIKey);

  // Check the return code
  if (httpCode == 200) {
    Serial.println("✅ Channel update successful - ThingSpeak");
  } else {
    Serial.println("❌ Error sending to ThingSpeak. HTTP error code: " + String(httpCode));
  }
}

// Function to handle deep sleep (optional - for battery-powered devices)
void enterDeepSleep(int seconds) {
  Serial.println("Entering deep sleep for " + String(seconds) + " seconds...");
  esp_sleep_enable_timer_wakeup(seconds * 1000000); // Convert to microseconds
  esp_deep_sleep_start();
}