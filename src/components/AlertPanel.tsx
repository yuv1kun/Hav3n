import React, { useState } from 'react';
import { Bell, ChevronUp, ChevronDown } from 'lucide-react';
import { useAlerts } from '../contexts/AlertContext';
import AlertNotification from './AlertNotification';
import AlertLog from './AlertLog';

const AlertPanel: React.FC = () => {
  const { activeAlerts, alertHistory, clearAlert, clearAllAlerts } = useAlerts();
  const [showLog, setShowLog] = useState(false);

  return (
    <div className="fixed bottom-8 right-8 z-40 w-full max-w-lg">
      {/* Active Alerts */}
      <div className="mb-2">
        {activeAlerts.length > 0 && (
          <div className="bg-black bg-opacity-70 p-3 rounded-lg shadow-lg mb-2">
            <div className="flex justify-between items-center mb-2">
              <div className="flex items-center text-white">
                <Bell className="h-5 w-5 mr-2 text-red-500" />
                <h3 className="font-semibold">Active Alerts ({activeAlerts.length})</h3>
              </div>
              {activeAlerts.length > 1 && (
                <button 
                  onClick={clearAllAlerts}
                  className="text-xs text-white bg-red-600 hover:bg-red-700 px-2 py-1 rounded"
                >
                  Clear All
                </button>
              )}
            </div>
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {activeAlerts.map(alert => (
                <AlertNotification 
                  key={alert.id} 
                  alert={alert} 
                  onClose={clearAlert} 
                />
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Alert Log Toggle Button */}
      <button
        onClick={() => setShowLog(!showLog)}
        className={`flex items-center justify-between w-full p-3 text-white rounded-t-lg shadow-lg transition-colors ${
          showLog ? 'bg-primary-700' : 'bg-primary-600 hover:bg-primary-700'
        }`}
      >
        <div className="flex items-center">
          <Bell className="h-5 w-5 mr-2" />
          <span className="font-medium">Alert Log</span>
          {alertHistory.length > 0 && (
            <span className="ml-2 bg-white text-primary-700 text-xs px-1.5 py-0.5 rounded-full">
              {alertHistory.length}
            </span>
          )}
        </div>
        {showLog ? (
          <ChevronDown className="h-5 w-5" />
        ) : (
          <ChevronUp className="h-5 w-5" />
        )}
      </button>

      {/* Alert Log Panel */}
      {showLog && (
        <div className="transition-all duration-300">
          <AlertLog alerts={alertHistory} />
        </div>
      )}
    </div>
  );
};

export default AlertPanel;
