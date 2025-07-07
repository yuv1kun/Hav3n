import React, { useState } from 'react';
import { 
  Thermometer, 
  Droplets, 
  Wind, 
  Flame, 
  Waves, 
  Activity,
  Wifi,
  WifiOff,
  Battery,
  Clock,
  MapPin,
  AlertTriangle,
  CheckCircle,
  Wrench
} from 'lucide-react';
import { format } from 'date-fns';
import { useSensorDevices, useLatestSensorReadings } from '../hooks/useSensorData';

const RealTimeSensorDashboard: React.FC = () => {
  const { devices, loading: devicesLoading } = useSensorDevices();
  const { latestReadings, loading: readingsLoading } = useLatestSensorReadings();
  const [selectedDevice, setSelectedDevice] = useState<string | null>(null);

  const getSensorIcon = (subtype: string, value?: number | boolean | null) => {
    const isActive = value !== null && value !== undefined;
    const iconClass = `w-5 h-5 ${isActive ? 'text-green-600' : 'text-gray-400'}`;
    
    switch (subtype) {
      case 'temperature':
        return <Thermometer className={iconClass} />;
      case 'humidity':
        return <Droplets className={iconClass} />;
      case 'gas':
        return <Wind className={iconClass} />;
      case 'flame':
        return <Flame className={iconClass} />;
      case 'water_level':
        return <Waves className={iconClass} />;
      case 'vibration':
        return <Activity className={iconClass} />;
      default:
        return <Activity className={iconClass} />;
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'active':
        return <CheckCircle className="w-4 h-4 text-green-600" />;
      case 'inactive':
        return <WifiOff className="w-4 h-4 text-red-600" />;
      case 'maintenance':
        return <Wrench className="w-4 h-4 text-yellow-600" />;
      default:
        return <AlertTriangle className="w-4 h-4 text-gray-600" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active':
        return 'bg-green-100 text-green-800';
      case 'inactive':
        return 'bg-red-100 text-red-800';
      case 'maintenance':
        return 'bg-yellow-100 text-yellow-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getBatteryColor = (level: number) => {
    if (level > 70) return 'text-green-600';
    if (level > 30) return 'text-yellow-600';
    return 'text-red-600';
  };

  const getAlertLevel = (reading: any) => {
    if (!reading) return 'normal';
    
    const alerts = [];
    
    if (reading.temperature > 50) alerts.push('critical');
    if (reading.gas_value > 500) alerts.push('warning');
    if (reading.flame_status) alerts.push('critical');
    if (reading.water_level > 1000) alerts.push('warning');
    if (reading.vibration_status) alerts.push('warning');
    
    if (alerts.includes('critical')) return 'critical';
    if (alerts.includes('warning')) return 'warning';
    return 'normal';
  };

  const getAlertColor = (level: string) => {
    switch (level) {
      case 'critical':
        return 'border-red-500 bg-red-50';
      case 'warning':
        return 'border-yellow-500 bg-yellow-50';
      default:
        return 'border-gray-200 bg-white';
    }
  };

  if (devicesLoading || readingsLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 flex items-center">
            <Activity className="w-7 h-7 mr-3 text-primary-600" />
            Real-Time Sensor Monitoring Status
          </h2>
          <p className="text-gray-600 mt-1">
            Live data from {devices.length} ESP32 sensor devices across campus
          </p>
        </div>
        <div className="flex items-center space-x-2">
          <div className="flex items-center text-sm text-green-600">
            <div className="w-2 h-2 bg-green-500 rounded-full mr-2 animate-pulse"></div>
            Live Data
          </div>
        </div>
      </div>

      {/* Device Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {devices.map((device) => {
          const reading = latestReadings[device.id];
          const alertLevel = getAlertLevel(reading);
          const isOnline = device.last_seen && 
            new Date(device.last_seen) > new Date(Date.now() - 5 * 60 * 1000); // Online if seen in last 5 minutes

          return (
            <div
              key={device.id}
              className={`rounded-xl border-2 p-6 transition-all duration-200 hover:shadow-lg cursor-pointer ${getAlertColor(alertLevel)} ${
                selectedDevice === device.id ? 'ring-2 ring-primary-500' : ''
              }`}
              onClick={() => setSelectedDevice(selectedDevice === device.id ? null : device.id)}
            >
              {/* Device Header */}
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center">
                  <div className={`w-3 h-3 rounded-full mr-3 ${
                    isOnline ? 'bg-green-500 animate-pulse' : 'bg-red-500'
                  }`}></div>
                  <div>
                    <h3 className="font-semibold text-gray-900">{device.name}</h3>
                    <p className="text-xs text-gray-500">{device.device_id}</p>
                  </div>
                </div>
                <div className="flex items-center space-x-2">
                  {getStatusIcon(device.status)}
                  {isOnline ? (
                    <Wifi className="w-4 h-4 text-green-600" />
                  ) : (
                    <WifiOff className="w-4 h-4 text-red-600" />
                  )}
                </div>
              </div>

              {/* Location */}
              <div className="flex items-center text-sm text-gray-600 mb-4">
                <MapPin className="w-4 h-4 mr-1" />
                <span>{device.location_description}</span>
              </div>

              {/* Status Badge */}
              <div className="flex items-center justify-between mb-4">
                <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(device.status)}`}>
                  {device.status.charAt(0).toUpperCase() + device.status.slice(1)}
                </span>
                <div className="flex items-center text-sm">
                  <Battery className={`w-4 h-4 mr-1 ${getBatteryColor(device.battery_level)}`} />
                  <span className={getBatteryColor(device.battery_level)}>
                    {device.battery_level}%
                  </span>
                </div>
              </div>

              {/* Sensor Readings */}
              {reading ? (
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    {/* Temperature */}
                    <div className="flex items-center justify-between p-2 bg-gray-50 rounded-lg">
                      <div className="flex items-center">
                        <Thermometer className="w-4 h-4 text-red-500 mr-2" />
                        <span className="text-xs text-gray-600">Temp</span>
                      </div>
                      <span className={`text-sm font-medium ${
                        reading.temperature && reading.temperature > 50 ? 'text-red-600' : 'text-gray-900'
                      }`}>
                        {reading.temperature ? `${reading.temperature.toFixed(1)}°C` : 'N/A'}
                      </span>
                    </div>

                    {/* Humidity */}
                    <div className="flex items-center justify-between p-2 bg-gray-50 rounded-lg">
                      <div className="flex items-center">
                        <Droplets className="w-4 h-4 text-blue-500 mr-2" />
                        <span className="text-xs text-gray-600">Humidity</span>
                      </div>
                      <span className="text-sm font-medium text-gray-900">
                        {reading.humidity ? `${reading.humidity.toFixed(1)}%` : 'N/A'}
                      </span>
                    </div>

                    {/* Gas Level */}
                    <div className="flex items-center justify-between p-2 bg-gray-50 rounded-lg">
                      <div className="flex items-center">
                        <Wind className="w-4 h-4 text-green-500 mr-2" />
                        <span className="text-xs text-gray-600">Gas</span>
                      </div>
                      <span className={`text-sm font-medium ${
                        reading.gas_value && reading.gas_value > 500 ? 'text-yellow-600' : 'text-gray-900'
                      }`}>
                        {reading.gas_value || 'N/A'}
                      </span>
                    </div>

                    {/* Water Level */}
                    <div className="flex items-center justify-between p-2 bg-gray-50 rounded-lg">
                      <div className="flex items-center">
                        <Waves className="w-4 h-4 text-blue-600 mr-2" />
                        <span className="text-xs text-gray-600">Water</span>
                      </div>
                      <span className={`text-sm font-medium ${
                        reading.water_level && reading.water_level > 1000 ? 'text-blue-600' : 'text-gray-900'
                      }`}>
                        {reading.water_level || 'N/A'}
                      </span>
                    </div>
                  </div>

                  {/* Alert Indicators */}
                  <div className="flex items-center justify-between pt-2 border-t border-gray-200">
                    <div className="flex items-center space-x-3">
                      <div className={`flex items-center ${reading.flame_status ? 'text-red-600' : 'text-gray-400'}`}>
                        <Flame className="w-4 h-4 mr-1" />
                        <span className="text-xs">
                          {reading.flame_status ? 'FLAME!' : 'No Flame'}
                        </span>
                      </div>
                      <div className={`flex items-center ${reading.vibration_status ? 'text-orange-600' : 'text-gray-400'}`}>
                        <Activity className="w-4 h-4 mr-1" />
                        <span className="text-xs">
                          {reading.vibration_status ? 'VIBRATION!' : 'Stable'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Last Update */}
                  <div className="flex items-center text-xs text-gray-500 pt-2">
                    <Clock className="w-3 h-3 mr-1" />
                    <span>
                      {format(new Date(reading.timestamp), 'MMM dd, HH:mm:ss')}
                    </span>
                  </div>
                </div>
              ) : (
                <div className="text-center py-4">
                  <div className="text-gray-400 mb-2">
                    <Activity className="w-8 h-8 mx-auto" />
                  </div>
                  <p className="text-sm text-gray-500">No recent data</p>
                </div>
              )}

              {/* Expanded Details */}
              {selectedDevice === device.id && reading && (
                <div className="mt-4 pt-4 border-t border-gray-200">
                  <h4 className="font-medium text-gray-900 mb-3">Detailed Readings</h4>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Device ID:</span>
                      <span className="font-mono text-gray-900">{device.device_id}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Coordinates:</span>
                      <span className="font-mono text-gray-900">
                        {device.latitude.toFixed(6)}, {device.longitude.toFixed(6)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Last Seen:</span>
                      <span className="text-gray-900">
                        {device.last_seen ? format(new Date(device.last_seen), 'PPp') : 'Never'}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Reading ID:</span>
                      <span className="font-mono text-xs text-gray-700">
                        {reading.id.slice(0, 8)}...
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {devices.length === 0 && (
        <div className="text-center py-12">
          <Activity className="w-12 h-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No Sensor Devices Found</h3>
          <p className="text-gray-500">
            No ESP32 sensor devices are currently registered in the system.
          </p>
        </div>
      )}
    </div>
  );
};

export default RealTimeSensorDashboard;