/**
 * About Page Component
 * Placeholder for future about page
 */

import React from 'react';

const AboutPage: React.FC = () => {
  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold text-gray-800 mb-4">About VHDL AI IDE</h1>
      <p className="text-gray-600 mb-4">
        This is a placeholder for the about page. This component is lazy-loaded to improve initial bundle size.
      </p>
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <p className="text-blue-800">
          This page demonstrates route-based code splitting in action.
        </p>
      </div>
    </div>
  );
};

export default AboutPage;