import React from 'react';
import { AlertTriangle, Flame, Droplets, Zap, ThermometerIcon, X } from 'lucide-react';
import { Alert } from '../contexts/AlertContext';

interface AlertNotificationProps {
  alert: Alert;
  onClose: (id: string) => void;
}

const AlertNotification: React.FC<AlertNotificationProps> = ({ alert, onClose }) => {
  // Define icon based on alert type
  const getIcon = () => {
    switch (alert.type) {
      case 'temperature':
        return <ThermometerIcon className="h-6 w-6" />;
      case 'gas':
        return <AlertTriangle className="h-6 w-6" />;
      case 'flame':
        return <Flame className="h-6 w-6" />;
      case 'water':
        return <Droplets className="h-6 w-6" />;
      case 'vibration':
        return <Zap className="h-6 w-6" />;
      default:
        return <AlertTriangle className="h-6 w-6" />;
    }
  };

  // Define background color based on severity
  const getBgColor = () => {
    switch (alert.severity) {
      case 'danger':
        return 'bg-red-500';
      case 'warning':
        return 'bg-yellow-500';
      default:
        return 'bg-blue-500';
    }
  };

  return (
    <div className={`rounded-lg shadow-lg p-4 mb-3 text-white flex items-start ${getBgColor()}`}>
      <div className="mr-3">
        {getIcon()}
      </div>
      <div className="flex-1">
        <h4 className="font-semibold">
          {alert.type.charAt(0).toUpperCase() + alert.type.slice(1)} Alert
        </h4>
        <p>{alert.message}</p>
        <div className="text-xs mt-1 opacity-80">
          {alert.timestamp.toLocaleString()}
        </div>
      </div>
      <button
        onClick={() => onClose(alert.id)}
        className="text-white hover:text-gray-200"
      >
        <X className="h-5 w-5" />
      </button>
    </div>
  );
};

export default AlertNotification;
