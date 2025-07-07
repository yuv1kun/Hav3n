/*
  # Add Sensor Data Tables for Real-time Monitoring

  1. New Tables
    - `sensor_devices`
      - Stores metadata about physical sensors (ESP32 devices)
      - Includes location, type, and configuration information
    
    - `sensor_readings`
      - Stores time-series data from sensors
      - Includes temperature, humidity, gas, flame, water level, and vibration readings
    
  2. Security
    - Enable RLS on both tables
    - Allow all authenticated users to view sensor data
    - Restrict sensor device management to admin users
    - Allow service role to insert sensor readings (for Edge Functions)
    
  3. Triggers
    - Auto-update `updated_at` timestamps
*/

-- Create sensor_devices table
CREATE TABLE IF NOT EXISTS sensor_devices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  type text NOT NULL CHECK (type IN ('environmental', 'security', 'infrastructure')),
  subtype text NOT NULL CHECK (subtype IN ('temperature', 'humidity', 'gas', 'flame', 'water_level', 'vibration', 'multi_sensor')),
  latitude numeric NOT NULL,
  longitude numeric NOT NULL,
  location_description text NOT NULL,
  device_id text UNIQUE, -- ESP32 device identifier
  status text DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'maintenance')),
  battery_level integer DEFAULT 100 CHECK (battery_level >= 0 AND battery_level <= 100),
  last_seen timestamptz,
  configuration jsonb DEFAULT '{}', -- Store sensor-specific config
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create sensor_readings table
CREATE TABLE IF NOT EXISTS sensor_readings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  device_id uuid REFERENCES sensor_devices(id) ON DELETE CASCADE NOT NULL,
  timestamp timestamptz DEFAULT now(),
  temperature numeric, -- Celsius
  humidity numeric, -- Percentage
  gas_value integer, -- Analog reading from MQ-2
  flame_status boolean, -- True if flame detected
  water_level integer, -- Analog reading from water level sensor
  vibration_status boolean, -- True if vibration detected
  raw_data jsonb DEFAULT '{}', -- Store any additional sensor data
  created_at timestamptz DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE sensor_devices ENABLE ROW LEVEL SECURITY;
ALTER TABLE sensor_readings ENABLE ROW LEVEL SECURITY;

-- Sensor Devices Policies
CREATE POLICY "Sensor devices are viewable by all authenticated users"
  ON sensor_devices
  FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Only admins can insert sensor devices"
  ON sensor_devices
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE user_id = auth.uid()
      AND role = 'admin'
    )
  );

CREATE POLICY "Only admins can update sensor devices"
  ON sensor_devices
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE user_id = auth.uid()
      AND role = 'admin'
    )
  );

CREATE POLICY "Only admins can delete sensor devices"
  ON sensor_devices
  FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE user_id = auth.uid()
      AND role = 'admin'
    )
  );

-- Sensor Readings Policies
CREATE POLICY "Sensor readings are viewable by all authenticated users"
  ON sensor_readings
  FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Service role can insert sensor readings"
  ON sensor_readings
  FOR INSERT
  TO service_role
  WITH CHECK (true);

CREATE POLICY "Authenticated users can insert sensor readings"
  ON sensor_readings
  FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS sensor_devices_type_idx ON sensor_devices (type);
CREATE INDEX IF NOT EXISTS sensor_devices_subtype_idx ON sensor_devices (subtype);
CREATE INDEX IF NOT EXISTS sensor_devices_status_idx ON sensor_devices (status);
CREATE INDEX IF NOT EXISTS sensor_devices_location_idx ON sensor_devices (latitude, longitude);
CREATE INDEX IF NOT EXISTS sensor_devices_device_id_idx ON sensor_devices (device_id);

CREATE INDEX IF NOT EXISTS sensor_readings_device_id_idx ON sensor_readings (device_id);
CREATE INDEX IF NOT EXISTS sensor_readings_timestamp_idx ON sensor_readings (timestamp DESC);
CREATE INDEX IF NOT EXISTS sensor_readings_device_timestamp_idx ON sensor_readings (device_id, timestamp DESC);

-- Create triggers for updated_at
CREATE TRIGGER update_sensor_devices_updated_at
  BEFORE UPDATE ON sensor_devices
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Insert sample sensor devices for RV College of Engineering campus
INSERT INTO sensor_devices (name, type, subtype, latitude, longitude, location_description, device_id, status) VALUES
  ('ESP32-ENV-001', 'environmental', 'multi_sensor', 12.9237, 77.4987, 'Main Building - Environmental Monitoring', 'ESP32_001', 'active'),
  ('ESP32-ENV-002', 'environmental', 'multi_sensor', 12.9240, 77.4990, 'Chemical Lab - Multi-sensor Unit', 'ESP32_002', 'active'),
  ('ESP32-SEC-001', 'security', 'multi_sensor', 12.9235, 77.4985, 'Campus Perimeter - Security Monitoring', 'ESP32_003', 'active'),
  ('ESP32-INF-001', 'infrastructure', 'multi_sensor', 12.9238, 77.4983, 'Library Building - Infrastructure Monitor', 'ESP32_004', 'active'),
  ('ESP32-ENV-003', 'environmental', 'multi_sensor', 12.9236, 77.4988, 'Computer Center - Environmental Control', 'ESP32_005', 'active'),
  ('ESP32-SEC-002', 'security', 'multi_sensor', 12.9239, 77.4986, 'Main Gate - Security Station', 'ESP32_006', 'maintenance');

-- Insert sample sensor readings (last 24 hours of data)
INSERT INTO sensor_readings (device_id, timestamp, temperature, humidity, gas_value, flame_status, water_level, vibration_status) 
SELECT 
  sd.id,
  now() - (random() * interval '24 hours'),
  25 + (random() * 10), -- Temperature between 25-35°C
  60 + (random() * 30), -- Humidity between 60-90%
  200 + (random() * 300)::integer, -- Gas value between 200-500
  random() < 0.05, -- 5% chance of flame detection
  100 + (random() * 200)::integer, -- Water level between 100-300
  random() < 0.02 -- 2% chance of vibration detection
FROM sensor_devices sd
CROSS JOIN generate_series(1, 20); -- 20 readings per device