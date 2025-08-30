/**
 * Lazy Routes Configuration
 * Route-based code splitting for better performance
 */

import React from 'react';
import { Routes, Route } from 'react-router-dom';
import { MainLayout } from '@/components';
import { LazyIDEView } from '@/components/lazy';
import LoadingSuspense from '@/components/common/LoadingSuspense';

// Lazy load future route components
const LazyAboutPage = React.lazy(() => import('../pages/AboutPage'));
const LazySettingsPage = React.lazy(() => import('../pages/SettingsPage'));
const LazyHelpPage = React.lazy(() => import('../pages/HelpPage'));

const LazyRoutes: React.FC = () => {
  return (
    <Routes>
      {/* Main IDE Route */}
      <Route 
        path="/" 
        element={
          <MainLayout>
            <LazyIDEView />
          </MainLayout>
        } 
      />
      
      {/* Future routes with lazy loading */}
      <Route 
        path="/about" 
        element={
          <MainLayout>
            <LoadingSuspense>
              <LazyAboutPage />
            </LoadingSuspense>
          </MainLayout>
        } 
      />
      
      <Route 
        path="/settings" 
        element={
          <MainLayout>
            <LoadingSuspense>
              <LazySettingsPage />
            </LoadingSuspense>
          </MainLayout>
        } 
      />
      
      <Route 
        path="/help" 
        element={
          <MainLayout>
            <LoadingSuspense>
              <LazyHelpPage />
            </LoadingSuspense>
          </MainLayout>
        } 
      />
      
      {/* Catch-all route */}
      <Route 
        path="*" 
        element={
          <MainLayout>
            <div className="flex items-center justify-center h-full">
              <div className="text-center">
                <h1 className="text-2xl font-bold text-gray-800 mb-4">Page Not Found</h1>
                <p className="text-gray-600 mb-4">The page you're looking for doesn't exist.</p>
                <a 
                  href="/" 
                  className="inline-block px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors"
                >
                  Go to IDE
                </a>
              </div>
            </div>
          </MainLayout>
        } 
      />
    </Routes>
  );
};

export default LazyRoutes;