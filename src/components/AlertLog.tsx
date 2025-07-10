import React, { useState } from 'react';
import { AlertTriangle, Flame, Droplets, Zap, ThermometerIcon, Clock } from 'lucide-react';
import { Alert } from '../contexts/AlertContext';

interface AlertLogProps {
  alerts: Alert[];
  title?: string;
}

const AlertLog: React.FC<AlertLogProps> = ({ alerts, title = "Alert Log" }) => {
  const [filter, setFilter] = useState<string>('all');

  // Get icon based on alert type
  const getIcon = (type: string) => {
    switch (type) {
      case 'temperature':
        return <ThermometerIcon className="h-5 w-5" />;
      case 'gas':
        return <AlertTriangle className="h-5 w-5" />;
      case 'flame':
        return <Flame className="h-5 w-5" />;
      case 'water':
        return <Droplets className="h-5 w-5" />;
      case 'vibration':
        return <Zap className="h-5 w-5" />;
      default:
        return <AlertTriangle className="h-5 w-5" />;
    }
  };

  // Filter alerts based on selected filter
  const filteredAlerts = filter === 'all' 
    ? alerts 
    : alerts.filter(alert => alert.type === filter);

  return (
    <div className="bg-white rounded-lg shadow-md p-4">
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-lg font-semibold flex items-center">
          <Clock className="mr-2 h-5 w-5 text-primary-600" />
          {title}
        </h3>
        <div className="flex space-x-2">
          <select 
            className="text-sm border rounded-md px-2 py-1"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          >
            <option value="all">All Alerts</option>
            <option value="temperature">Temperature</option>
            <option value="gas">Gas</option>
            <option value="flame">Fire</option>
            <option value="water">Flood</option>
            <option value="vibration">Earthquake</option>
          </select>
        </div>
      </div>
      
      <div className="max-h-96 overflow-y-auto">
        {filteredAlerts.length > 0 ? (
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th scope="col" className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Type</th>
                <th scope="col" className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Message</th>
                <th scope="col" className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Time</th>
                <th scope="col" className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredAlerts.map(alert => (
                <tr key={alert.id}>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <div className="flex items-center">
                      <div className={`mr-2 ${alert.severity === 'danger' ? 'text-red-500' : 'text-yellow-500'}`}>
                        {getIcon(alert.type)}
                      </div>
                      <div className="text-sm font-medium text-gray-900 capitalize">
                        {alert.type}
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="text-sm text-gray-900">{alert.message}</div>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <div className="text-sm text-gray-500">
                      {new Date(alert.timestamp).toLocaleString()}
                    </div>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${alert.isActive 
                      ? 'bg-red-100 text-red-800' 
                      : 'bg-gray-100 text-gray-800'}`}>
                      {alert.isActive ? 'Active' : 'Resolved'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <div className="text-center py-6 text-gray-500">
            No alerts to display
          </div>
        )}
      </div>
    </div>
  );
};

export default AlertLog;
