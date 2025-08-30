/**
 * Storage Settings Component
 * Provides storage management and cleanup options
 */

import React, { useState, useEffect } from 'react';
import { storageManager, storageUtils, StorageQuota, StorageItem } from '../../utils/storageManager';
import { cacheManager } from '../../utils/cache';
import { sessionManager, sessionUtils } from '../../utils/sessionManager';

const StorageSettings: React.FC = () => {
  const [storageQuota, setStorageQuota] = useState<StorageQuota | null>(null);
  const [storageItems, setStorageItems] = useState<StorageItem[]>([]);
  const [usageByCategory, setUsageByCategory] = useState<Record<string, { count: number; size: number }>>({});
  const [isLoading, setIsLoading] = useState(false);
  const [cleanupResults, setCleanupResults] = useState<string | null>(null);

  // Load storage information
  const loadStorageInfo = async () => {
    setIsLoading(true);
    try {
      const quota = await storageManager.getStorageQuota();
      const items = storageManager.getAllStorageItems();
      const usage = storageManager.getUsageByCategory();
      
      setStorageQuota(quota);
      setStorageItems(items);
      setUsageByCategory(usage);
    } catch (error) {
      console.error('Failed to load storage info:', error);
    } finally {
      setIsLoading(false);
    }
  };

  // Load storage info on mount
  useEffect(() => {
    loadStorageInfo();
  }, []);

  // Handle cleanup
  const handleCleanup = async (category?: string) => {
    setIsLoading(true);
    try {
      const config = {
        maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
        maxSize: 8 * 1024 * 1024, // 8MB
        keepRecentCount: 10,
        categories: category ? [category] : ['cache', 'output'],
      };

      const results = await storageManager.cleanupStorage(config);
      setCleanupResults(
        `Cleaned up ${results.removedItems} items, freed ${storageUtils.formatBytes(results.freedSpace)}`
      );
      
      // Reload storage info
      await loadStorageInfo();
      
      // Clear results after 5 seconds
      setTimeout(() => setCleanupResults(null), 5000);
    } catch (error) {
      setCleanupResults(`Cleanup failed: ${error}`);
    } finally {
      setIsLoading(false);
    }
  };

  // Handle cache cleanup
  const handleCacheCleanup = () => {
    const results = cacheManager.cleanupAll();
    const totalCleaned = Object.values(results).reduce((sum, count) => sum + count, 0);
    setCleanupResults(`Cleaned up ${totalCleaned} cached items`);
    setTimeout(() => setCleanupResults(null), 5000);
  };

  // Handle session cleanup
  const handleSessionCleanup = () => {
    const removedCount = sessionUtils.clearOldSessions();
    setCleanupResults(`Cleaned up ${removedCount} old sessions`);
    setTimeout(() => setCleanupResults(null), 5000);
  };

  // Export data
  const handleExport = () => {
    const data = storageManager.exportStorageData();
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `vhdl-ide-backup-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  // Import data
  const handleImport = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        const data = e.target?.result as string;
        if (storageManager.importStorageData(data)) {
          setCleanupResults('Data imported successfully');
          loadStorageInfo();
        } else {
          setCleanupResults('Failed to import data');
        }
        setTimeout(() => setCleanupResults(null), 5000);
      };
      reader.readAsText(file);
    }
  };

  if (isLoading && !storageQuota) {
    return (
      <div className="p-6">
        <div className="animate-pulse">
          <div className="h-4 bg-gray-200 rounded w-1/4 mb-4"></div>
          <div className="h-32 bg-gray-200 rounded mb-4"></div>
          <div className="h-4 bg-gray-200 rounded w-1/3"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-gray-800 mb-4">Storage Management</h2>
        
        {/* Cleanup results */}
        {cleanupResults && (
          <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
            <p className="text-blue-800">{cleanupResults}</p>
          </div>
        )}
      </div>

      {/* Storage quota */}
      {storageQuota && (
        <div className="bg-white border border-gray-200 rounded-lg p-4">
          <h3 className="text-lg font-medium text-gray-800 mb-3">Storage Usage</h3>
          
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-gray-600">Used:</span>
              <span className="font-mono text-sm">{storageUtils.formatBytes(storageQuota.usage)}</span>
            </div>
            
            <div className="flex justify-between items-center">
              <span className="text-gray-600">Available:</span>
              <span className="font-mono text-sm">{storageUtils.formatBytes(storageQuota.available)}</span>
            </div>
            
            <div className="flex justify-between items-center">
              <span className="text-gray-600">Total:</span>
              <span className="font-mono text-sm">{storageUtils.formatBytes(storageQuota.quota)}</span>
            </div>
            
            {/* Progress bar */}
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div 
                className={`h-2 rounded-full ${
                  storageQuota.percentage > 80 ? 'bg-red-500' :
                  storageQuota.percentage > 60 ? 'bg-yellow-500' : 'bg-green-500'
                }`}
                style={{ width: `${Math.min(storageQuota.percentage, 100)}%` }}
              ></div>
            </div>
            
            <div className="text-center text-sm text-gray-500">
              {storageQuota.percentage.toFixed(1)}% used
            </div>
          </div>
        </div>
      )}

      {/* Usage by category */}
      <div className="bg-white border border-gray-200 rounded-lg p-4">
        <h3 className="text-lg font-medium text-gray-800 mb-3">Usage by Category</h3>
        
        <div className="space-y-2">
          {Object.entries(usageByCategory).map(([category, usage]) => (
            <div key={category} className="flex justify-between items-center">
              <div className="flex items-center space-x-2">
                <span className="capitalize text-gray-700">{category}</span>
                <span className="text-sm text-gray-500">({usage.count} items)</span>
              </div>
              <div className="flex items-center space-x-2">
                <span className="font-mono text-sm">{storageUtils.formatBytes(usage.size)}</span>
                <button
                  onClick={() => handleCleanup(category)}
                  className="text-xs px-2 py-1 bg-red-100 text-red-700 rounded hover:bg-red-200 transition-colors"
                  disabled={isLoading}
                >
                  Clean
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Cleanup actions */}
      <div className="bg-white border border-gray-200 rounded-lg p-4">
        <h3 className="text-lg font-medium text-gray-800 mb-3">Cleanup Actions</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <button
            onClick={() => handleCleanup()}
            disabled={isLoading}
            className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50 transition-colors"
          >
            {isLoading ? 'Cleaning...' : 'Clean Old Data'}
          </button>
          
          <button
            onClick={handleCacheCleanup}
            disabled={isLoading}
            className="px-4 py-2 bg-yellow-600 text-white rounded hover:bg-yellow-700 disabled:opacity-50 transition-colors"
          >
            Clear Cache
          </button>
          
          <button
            onClick={handleSessionCleanup}
            disabled={isLoading}
            className="px-4 py-2 bg-purple-600 text-white rounded hover:bg-purple-700 disabled:opacity-50 transition-colors"
          >
            Clean Sessions
          </button>
        </div>
      </div>

      {/* Data management */}
      <div className="bg-white border border-gray-200 rounded-lg p-4">
        <h3 className="text-lg font-medium text-gray-800 mb-3">Data Management</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <button
            onClick={handleExport}
            className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700 transition-colors"
          >
            Export Data
          </button>
          
          <label className="px-4 py-2 bg-gray-600 text-white rounded hover:bg-gray-700 transition-colors cursor-pointer text-center">
            Import Data
            <input
              type="file"
              accept=".json"
              onChange={handleImport}
              className="hidden"
            />
          </label>
        </div>
        
        <p className="text-sm text-gray-500 mt-2">
          Export your data for backup or import previously exported data.
        </p>
      </div>

      {/* Storage items (for debugging) */}
      {process.env.NODE_ENV === 'development' && storageItems.length > 0 && (
        <div className="bg-white border border-gray-200 rounded-lg p-4">
          <h3 className="text-lg font-medium text-gray-800 mb-3">Storage Items (Debug)</h3>
          
          <div className="max-h-64 overflow-y-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b">
                  <th className="text-left py-2">Key</th>
                  <th className="text-left py-2">Size</th>
                  <th className="text-left py-2">Type</th>
                  <th className="text-left py-2">Category</th>
                </tr>
              </thead>
              <tbody>
                {storageItems.slice(0, 20).map((item, index) => (
                  <tr key={index} className="border-b">
                    <td className="py-1 truncate max-w-xs" title={item.key}>
                      {item.key.length > 30 ? `${item.key.slice(0, 30)}...` : item.key}
                    </td>
                    <td className="py-1 font-mono">{storageUtils.formatBytes(item.size)}</td>
                    <td className="py-1">{item.type}</td>
                    <td className="py-1 capitalize">{item.category}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            
            {storageItems.length > 20 && (
              <p className="text-center text-gray-500 mt-2">
                ... and {storageItems.length - 20} more items
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default StorageSettings;