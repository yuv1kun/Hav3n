import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';

interface SensorDevice {
  id: string;
  name: string;
  type: 'environmental' | 'security' | 'infrastructure';
  subtype: string;
  latitude: number;
  longitude: number;
  location_description: string;
  device_id: string;
  status: 'active' | 'inactive' | 'maintenance';
  battery_level: number;
  last_seen: string | null;
  created_at: string;
  updated_at: string;
}

interface SensorReading {
  id: string;
  device_id: string;
  timestamp: string;
  temperature: number | null;
  humidity: number | null;
  gas_value: number | null;
  flame_status: boolean | null;
  water_level: number | null;
  vibration_status: boolean | null;
  created_at: string;
  sensor_devices?: SensorDevice;
}

export function useSensorDevices() {
  const [devices, setDevices] = useState<SensorDevice[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    const fetchDevices = async () => {
      try {
        const { data, error } = await supabase
          .from('sensor_devices')
          .select('*')
          .order('created_at', { ascending: false });

        if (error) throw error;
        setDevices(data || []);
      } catch (err) {
        setError(err as Error);
      } finally {
        setLoading(false);
      }
    };

    fetchDevices();

    // Set up real-time subscription for device updates
    const subscription = supabase
      .channel('sensor-devices-changes')
      .on('postgres_changes', { 
        event: '*', 
        schema: 'public', 
        table: 'sensor_devices' 
      }, (payload) => {
        console.log('Device change received:', payload);
        fetchDevices(); // Refetch devices on any change
      })
      .subscribe();

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  return { devices, loading, error };
}

export function useSensorReadings(deviceId?: string, limit: number = 50) {
  const [readings, setReadings] = useState<SensorReading[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    const fetchReadings = async () => {
      try {
        let query = supabase
          .from('sensor_readings')
          .select(`
            *,
            sensor_devices!inner(*)
          `)
          .order('timestamp', { ascending: false })
          .limit(limit);

        if (deviceId) {
          query = query.eq('device_id', deviceId);
        }

        const { data, error } = await query;

        if (error) throw error;
        setReadings(data || []);
      } catch (err) {
        setError(err as Error);
      } finally {
        setLoading(false);
      }
    };

    fetchReadings();

    // Set up real-time subscription for new readings
    const subscription = supabase
      .channel('sensor-readings-changes')
      .on('postgres_changes', { 
        event: 'INSERT', 
        schema: 'public', 
        table: 'sensor_readings' 
      }, (payload) => {
        console.log('New sensor reading:', payload);
        // Add new reading to the beginning of the array
        setReadings(current => [payload.new as SensorReading, ...current.slice(0, limit - 1)]);
      })
      .subscribe();

    return () => {
      subscription.unsubscribe();
    };
  }, [deviceId, limit]);

  return { readings, loading, error };
}

export function useLatestSensorReadings() {
  const [latestReadings, setLatestReadings] = useState<Record<string, SensorReading>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    const fetchLatestReadings = async () => {
      try {
        // Get the latest reading for each device
        const { data, error } = await supabase
          .from('sensor_readings')
          .select(`
            *,
            sensor_devices!inner(*)
          `)
          .order('timestamp', { ascending: false });

        if (error) throw error;

        // Group by device_id and keep only the latest reading for each device
        const latestByDevice: Record<string, SensorReading> = {};
        data?.forEach(reading => {
          if (!latestByDevice[reading.device_id] || 
              new Date(reading.timestamp) > new Date(latestByDevice[reading.device_id].timestamp)) {
            latestByDevice[reading.device_id] = reading;
          }
        });

        setLatestReadings(latestByDevice);
      } catch (err) {
        setError(err as Error);
      } finally {
        setLoading(false);
      }
    };

    fetchLatestReadings();

    // Set up real-time subscription for new readings
    const subscription = supabase
      .channel('latest-sensor-readings')
      .on('postgres_changes', { 
        event: 'INSERT', 
        schema: 'public', 
        table: 'sensor_readings' 
      }, (payload) => {
        const newReading = payload.new as SensorReading;
        setLatestReadings(current => ({
          ...current,
          [newReading.device_id]: newReading
        }));
      })
      .subscribe();

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  return { latestReadings, loading, error };
}