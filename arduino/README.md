# Haven ESP32 Sensor Integration

This directory contains the Arduino code for integrating ESP32 devices with the Haven disaster response platform.

## Hardware Requirements

### ESP32 Development Board
- ESP32-WROOM-32 or compatible
- Built-in WiFi capability

### Sensors
- **DHT11** - Temperature and humidity sensor
- **MQ-2** - Gas/smoke sensor
- **Flame Sensor** - Fire detection
- **HW-038** - Water level sensor
- **HW-072** - Vibration sensor (for earthquake detection)
- **Buzzer** - Alert notification
- **LED** - Status indication

## Wiring Diagram

```
ESP32 Pin | Component
----------|----------
GPIO 4    | DHT11 Data Pin
GPIO 34   | MQ-2 Analog Output
GPIO 35   | Flame Sensor Digital Output
GPIO 32   | Water Level Sensor Analog Output
GPIO 33   | Vibration Sensor Digital Output
GPIO 18   | Buzzer Positive
GPIO 2    | Built-in LED
3.3V      | Sensor VCC (use 5V for some sensors)
GND       | Sensor GND
```

## Software Setup

### 1. Install Required Libraries

In Arduino IDE, install these libraries:
- **DHT sensor library** by Adafruit
- **ArduinoJson** by Benoit Blanchon
- **ESP32** board package

### 2. Configure the Code

1. Open `disaster_management_esp32.ino`
2. Update these configuration values:

```cpp
// WiFi Credentials
const char* ssid = "your-wifi-name";
const char* password = "your-wifi-password";

// Supabase Configuration
const char* serverURL = "https://your-project-ref.supabase.co/functions/v1/sensor-data";
const char* apiKey = "your-supabase-anon-key";

// Device ID (unique for each ESP32)
const char* deviceId = "ESP32_001"; // Change for each device
```

### 3. Deploy the Edge Function

Before uploading to ESP32, make sure the Supabase Edge Function is deployed:

1. In your Supabase dashboard, go to Edge Functions
2. Deploy the `sensor-data` function
3. Test the endpoint to ensure it's working

### 4. Upload to ESP32

1. Connect ESP32 to your computer via USB
2. Select the correct board and port in Arduino IDE
3. Upload the code
4. Open Serial Monitor to view debug output

## Device Configuration

### Multiple ESP32 Devices

For each ESP32 device:

1. Change the `deviceId` in the code:
   ```cpp
   const char* deviceId = "ESP32_002"; // Unique for each device
   ```

2. Update the device record in Supabase to match:
   - The `device_id` field should match your Arduino code
   - Set the correct location coordinates
   - Update the location description

### Sensor Thresholds

Adjust these thresholds based on your environment:

```cpp
float tempThreshold = 50.0;    // Temperature alert threshold (°C)
int gasThreshold = 500;        // Gas level alert threshold
int waterThreshold = 1000;     // Water level alert threshold
```

## Monitoring and Debugging

### Serial Monitor Output

The ESP32 will output detailed information:
- WiFi connection status
- Sensor readings
- HTTP request/response details
- Alert conditions

### LED Status Indicators

- **Solid ON**: WiFi connected
- **1 quick blink**: Data sent successfully
- **2 slow blinks**: HTTP error
- **3 slow blinks**: Connection error

### Troubleshooting

**WiFi Connection Issues:**
- Check SSID and password
- Ensure ESP32 is in range
- Try different WiFi network

**Sensor Reading Issues:**
- Check wiring connections
- Verify sensor power supply
- Test sensors individually

**HTTP Request Issues:**
- Verify Supabase URL and API key
- Check Edge Function deployment
- Monitor Supabase logs

## Data Flow

1. **ESP32** reads sensor values every 5 seconds
2. **Data** is formatted as JSON and sent via HTTP POST
3. **Edge Function** receives data and stores in Supabase
4. **Alerts** are automatically created for threshold violations
5. **Frontend** displays real-time data via WebSocket subscriptions

## Power Management

For battery-powered deployments:

```cpp
// Enable deep sleep (uncomment in main loop)
if (batteryLow) {
  enterDeepSleep(300); // Sleep for 5 minutes
}
```

## Security Notes

- Use environment variables for sensitive data in production
- Consider using device certificates for authentication
- Implement rate limiting on the Edge Function
- Monitor for unusual data patterns

## Support

For issues or questions:
1. Check the Serial Monitor output
2. Verify Supabase Edge Function logs
3. Test individual sensor components
4. Review the Haven platform documentation