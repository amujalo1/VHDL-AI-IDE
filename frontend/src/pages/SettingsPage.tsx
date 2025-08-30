/**
 * Settings Page Component
 * Placeholder for future settings page
 */

import React from 'react';

const SettingsPage: React.FC = () => {
  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold text-gray-800 mb-4">Settings</h1>
      <p className="text-gray-600 mb-4">
        This is a placeholder for the settings page. This component is lazy-loaded to improve initial bundle size.
      </p>
      <div className="bg-green-50 border border-green-200 rounded-lg p-4">
        <p className="text-green-800">
          Future settings for editor preferences, AI model configurations, and more will be here.
        </p>
      </div>
    </div>
  );
};

export default SettingsPage;