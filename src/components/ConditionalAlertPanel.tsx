import React from 'react';
import { useLocation } from 'react-router-dom';
import AlertPanel from './AlertPanel';
import { useAlerts } from '../contexts/AlertContext';
import AlertNotification from './AlertNotification';

const ConditionalAlertPanel: React.FC = () => {
  const location = useLocation();
  const { activeAlerts } = useAlerts();
  
  // On the landing page, only show active alerts without the log panel
  const isLandingPage = location.pathname === '/';
  
  if (isLandingPage) {
    // On landing page, only render active alerts without the full panel
    return (
      <div className="fixed bottom-4 right-4 z-50 max-w-md">
        {activeAlerts.length > 0 && (
          <div className="space-y-2">
            {activeAlerts.map(alert => (
              <AlertNotification 
                key={alert.id} 
                alert={alert} 
                onClose={() => {/* Alert will be closed via the AlertContext */}} 
              />
            ))}
          </div>
        )}
      </div>
    );
  }
  
  // On other pages, render the full AlertPanel
  return <AlertPanel />;
};

export default ConditionalAlertPanel;
