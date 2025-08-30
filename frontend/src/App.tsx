import React, { useState, useEffect } from 'react'
import { BrowserRouter as Router } from 'react-router-dom'
import LazyRoutes from '@/routes/LazyRoutes'
import { sessionManager } from '@/utils/sessionManager'
import { storageUtils } from '@/utils/storageManager'

// Development-only performance dashboard
const PerformanceDashboard = React.lazy(() => import('@/components/dev/PerformanceDashboard'));

const App: React.FC = () => {
  const [showPerformanceDashboard, setShowPerformanceDashboard] = useState(false);

  // Initialize session management and storage monitoring
  useEffect(() => {
    // Initialize session
    sessionManager.initializeSession();

    // Set up automatic storage cleanup
    const cleanupInterval = setInterval(async () => {
      await storageUtils.autoCleanup();
    }, 60 * 60 * 1000); // Every hour

    // Initial cleanup check
    storageUtils.autoCleanup();

    return () => {
      clearInterval(cleanupInterval);
      sessionManager.destroy();
    };
  }, []);

  return (
    <Router
      future={{
        v7_startTransition: true,
        v7_relativeSplatPath: true,
      }}
    >
      <div className="min-h-screen bg-gray-50">
        <LazyRoutes />
        
        {/* Development-only performance dashboard */}
        {process.env.NODE_ENV === 'development' && (
          <React.Suspense fallback={null}>
            <PerformanceDashboard
              isVisible={showPerformanceDashboard}
              onToggle={() => setShowPerformanceDashboard(!showPerformanceDashboard)}
            />
          </React.Suspense>
        )}
      </div>
    </Router>
  )
}

export default App