import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
}

interface SensorData {
  device_id: string;
  temperature: number;
  humidity: number;
  gas_value: number;
  flame_status: boolean;
  water_level: number;
  vibration_status: boolean;
  timestamp?: string;
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    // Initialize Supabase client with service role key
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    )

    if (req.method === 'POST') {
      // Handle sensor data from ESP32
      const sensorData: SensorData = await req.json()
      
      // Validate required fields
      if (!sensorData.device_id) {
        return new Response(
          JSON.stringify({ error: 'device_id is required' }),
          { 
            status: 400, 
            headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
          }
        )
      }

      // Find the sensor device by device_id
      const { data: device, error: deviceError } = await supabaseClient
        .from('sensor_devices')
        .select('id')
        .eq('device_id', sensorData.device_id)
        .single()

      if (deviceError || !device) {
        return new Response(
          JSON.stringify({ error: 'Device not found' }),
          { 
            status: 404, 
            headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
          }
        )
      }

      // Insert sensor reading
      const { error: insertError } = await supabaseClient
        .from('sensor_readings')
        .insert({
          device_id: device.id,
          temperature: sensorData.temperature,
          humidity: sensorData.humidity,
          gas_value: sensorData.gas_value,
          flame_status: sensorData.flame_status,
          water_level: sensorData.water_level,
          vibration_status: sensorData.vibration_status,
          timestamp: sensorData.timestamp || new Date().toISOString()
        })

      if (insertError) {
        console.error('Insert error:', insertError)
        return new Response(
          JSON.stringify({ error: 'Failed to insert sensor data' }),
          { 
            status: 500, 
            headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
          }
        )
      }

      // Update device last_seen timestamp
      await supabaseClient
        .from('sensor_devices')
        .update({ last_seen: new Date().toISOString() })
        .eq('id', device.id)

      // Check for alerts and create them if thresholds are exceeded
      const alerts = []
      
      if (sensorData.temperature > 50) {
        alerts.push({
          type: 'fire',
          severity: 'high',
          latitude: 0, // Will be updated with device location
          longitude: 0,
          description: `High temperature detected: ${sensorData.temperature}°C`,
          sensor_id: device.id
        })
      }

      if (sensorData.gas_value > 500) {
        alerts.push({
          type: 'fire',
          severity: 'medium',
          latitude: 0,
          longitude: 0,
          description: `Gas leak detected: ${sensorData.gas_value}`,
          sensor_id: device.id
        })
      }

      if (sensorData.flame_status) {
        alerts.push({
          type: 'fire',
          severity: 'critical',
          latitude: 0,
          longitude: 0,
          description: 'Flame detected!',
          sensor_id: device.id
        })
      }

      if (sensorData.water_level > 1000) {
        alerts.push({
          type: 'flood',
          severity: 'high',
          latitude: 0,
          longitude: 0,
          description: `High water level detected: ${sensorData.water_level}`,
          sensor_id: device.id
        })
      }

      if (sensorData.vibration_status) {
        alerts.push({
          type: 'earthquake',
          severity: 'high',
          latitude: 0,
          longitude: 0,
          description: 'Vibration detected - possible earthquake',
          sensor_id: device.id
        })
      }

      // Insert alerts if any
      if (alerts.length > 0) {
        // Get device location for alerts
        const { data: deviceLocation } = await supabaseClient
          .from('sensor_devices')
          .select('latitude, longitude')
          .eq('id', device.id)
          .single()

        if (deviceLocation) {
          const alertsWithLocation = alerts.map(alert => ({
            ...alert,
            latitude: deviceLocation.latitude,
            longitude: deviceLocation.longitude
          }))

          await supabaseClient
            .from('alerts')
            .insert(alertsWithLocation)
        }
      }

      return new Response(
        JSON.stringify({ 
          success: true, 
          message: 'Sensor data received successfully',
          alerts_created: alerts.length
        }),
        { 
          status: 200, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    if (req.method === 'GET') {
      // Handle requests for latest sensor data
      const url = new URL(req.url)
      const deviceId = url.searchParams.get('device_id')
      const limit = parseInt(url.searchParams.get('limit') || '10')

      let query = supabaseClient
        .from('sensor_readings')
        .select(`
          *,
          sensor_devices!inner(name, device_id, location_description)
        `)
        .order('timestamp', { ascending: false })
        .limit(limit)

      if (deviceId) {
        // Get readings for specific device
        const { data: device } = await supabaseClient
          .from('sensor_devices')
          .select('id')
          .eq('device_id', deviceId)
          .single()

        if (device) {
          query = query.eq('device_id', device.id)
        }
      }

      const { data, error } = await query

      if (error) {
        return new Response(
          JSON.stringify({ error: error.message }),
          { 
            status: 500, 
            headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
          }
        )
      }

      return new Response(
        JSON.stringify({ data }),
        { 
          status: 200, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    return new Response(
      JSON.stringify({ error: 'Method not allowed' }),
      { 
        status: 405, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    )

  } catch (error) {
    console.error('Function error:', error)
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    )
  }
})