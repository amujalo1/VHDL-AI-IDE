/**
 * Help Page Component
 * Placeholder for future help page
 */

import React from 'react';

const HelpPage: React.FC = () => {
  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold text-gray-800 mb-4">Help & Documentation</h1>
      <p className="text-gray-600 mb-4">
        This is a placeholder for the help page. This component is lazy-loaded to improve initial bundle size.
      </p>
      <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
        <p className="text-yellow-800">
          Future help documentation, tutorials, and FAQ will be available here.
        </p>
      </div>
    </div>
  );
};

export default HelpPage;