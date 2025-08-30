/**
 * Browser Storage Management
 * Handles localStorage, sessionStorage, and IndexedDB operations with cleanup
 */

// Storage quota information
export interface StorageQuota {
  quota: number;
  usage: number;
  available: number;
  percentage: number;
}

// Storage item metadata
export interface StorageItem {
  key: string;
  size: number;
  lastAccessed: number;
  type: 'localStorage' | 'sessionStorage' | 'indexedDB';
  category: string;
}

// Storage cleanup configuration
export interface CleanupConfig {
  maxAge: number; // milliseconds
  maxSize: number; // bytes
  keepRecentCount: number;
  categories: string[];
}

export class StorageManager {
  private readonly STORAGE_PREFIX = 'vhdl-ai-ide-';
  private readonly METADATA_KEY = 'storage-metadata';

  // Get storage quota information
  async getStorageQuota(): Promise<StorageQuota> {
    if ('storage' in navigator && 'estimate' in navigator.storage) {
      try {
        const estimate = await navigator.storage.estimate();
        const quota = estimate.quota || 0;
        const usage = estimate.usage || 0;
        
        return {
          quota,
          usage,
          available: quota - usage,
          percentage: quota > 0 ? (usage / quota) * 100 : 0,
        };
      } catch (error) {
        console.warn('Failed to get storage estimate:', error);
      }
    }

    // Fallback estimation
    return this.estimateStorageUsage();
  }

  // Estimate storage usage (fallback method)
  private estimateStorageUsage(): StorageQuota {
    let totalSize = 0;
    
    // Estimate localStorage usage
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key) {
        const value = localStorage.getItem(key);
        totalSize += (key.length + (value?.length || 0)) * 2; // UTF-16
      }
    }

    // Estimate sessionStorage usage
    for (let i = 0; i < sessionStorage.length; i++) {
      const key = sessionStorage.key(i);
      if (key) {
        const value = sessionStorage.getItem(key);
        totalSize += (key.length + (value?.length || 0)) * 2; // UTF-16
      }
    }

    // Rough quota estimation (usually 5-10MB for localStorage)
    const estimatedQuota = 10 * 1024 * 1024; // 10MB

    return {
      quota: estimatedQuota,
      usage: totalSize,
      available: estimatedQuota - totalSize,
      percentage: (totalSize / estimatedQuota) * 100,
    };
  }

  // Get all storage items with metadata
  getAllStorageItems(): StorageItem[] {
    const items: StorageItem[] = [];

    // Get localStorage items
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key) {
        const value = localStorage.getItem(key);
        const size = (key.length + (value?.length || 0)) * 2;
        
        items.push({
          key,
          size,
          lastAccessed: this.getLastAccessTime(key, 'localStorage'),
          type: 'localStorage',
          category: this.categorizeKey(key),
        });
      }
    }

    // Get sessionStorage items
    for (let i = 0; i < sessionStorage.length; i++) {
      const key = sessionStorage.key(i);
      if (key) {
        const value = sessionStorage.getItem(key);
        const size = (key.length + (value?.length || 0)) * 2;
        
        items.push({
          key,
          size,
          lastAccessed: this.getLastAccessTime(key, 'sessionStorage'),
          type: 'sessionStorage',
          category: this.categorizeKey(key),
        });
      }
    }

    return items.sort((a, b) => b.size - a.size);
  }

  // Categorize storage keys
  private categorizeKey(key: string): string {
    if (key.includes('cache')) return 'cache';
    if (key.includes('session')) return 'session';
    if (key.includes('user') || key.includes('preferences')) return 'user';
    if (key.includes('ai') || key.includes('model')) return 'ai';
    if (key.includes('code') || key.includes('history')) return 'code';
    if (key.includes('output')) return 'output';
    return 'other';
  }

  // Get last access time for a key
  private getLastAccessTime(key: string, storageType: 'localStorage' | 'sessionStorage'): number {
    const metadata = this.getStorageMetadata();
    const metadataKey = `${storageType}:${key}`;
    return metadata[metadataKey]?.lastAccessed || Date.now();
  }

  // Update last access time for a key
  updateLastAccessTime(key: string, storageType: 'localStorage' | 'sessionStorage'): void {
    const metadata = this.getStorageMetadata();
    const metadataKey = `${storageType}:${key}`;
    
    metadata[metadataKey] = {
      ...metadata[metadataKey],
      lastAccessed: Date.now(),
    };

    this.saveStorageMetadata(metadata);
  }

  // Get storage metadata
  private getStorageMetadata(): Record<string, any> {
    try {
      const metadata = localStorage.getItem(this.METADATA_KEY);
      return metadata ? JSON.parse(metadata) : {};
    } catch (error) {
      return {};
    }
  }

  // Save storage metadata
  private saveStorageMetadata(metadata: Record<string, any>): void {
    try {
      localStorage.setItem(this.METADATA_KEY, JSON.stringify(metadata));
    } catch (error) {
      console.warn('Failed to save storage metadata:', error);
    }
  }

  // Clean up old storage items
  async cleanupStorage(config: CleanupConfig): Promise<{
    removedItems: number;
    freedSpace: number;
    errors: string[];
  }> {
    const items = this.getAllStorageItems();
    const now = Date.now();
    let removedItems = 0;
    let freedSpace = 0;
    const errors: string[] = [];

    // Sort by last accessed time (oldest first)
    const sortedItems = items.sort((a, b) => a.lastAccessed - b.lastAccessed);

    for (const item of sortedItems) {
      let shouldRemove = false;

      // Check age
      if (now - item.lastAccessed > config.maxAge) {
        shouldRemove = true;
      }

      // Check if we need to free space
      const currentUsage = await this.getStorageQuota();
      if (currentUsage.usage > config.maxSize) {
        shouldRemove = true;
      }

      // Check category
      if (config.categories.length > 0 && !config.categories.includes(item.category)) {
        continue; // Skip items not in specified categories
      }

      // Keep recent items
      if (removedItems >= items.length - config.keepRecentCount) {
        break;
      }

      if (shouldRemove) {
        try {
          if (item.type === 'localStorage') {
            localStorage.removeItem(item.key);
          } else if (item.type === 'sessionStorage') {
            sessionStorage.removeItem(item.key);
          }
          
          removedItems++;
          freedSpace += item.size;
        } catch (error) {
          errors.push(`Failed to remove ${item.key}: ${error}`);
        }
      }
    }

    return { removedItems, freedSpace, errors };
  }

  // Get storage usage by category
  getUsageByCategory(): Record<string, { count: number; size: number }> {
    const items = this.getAllStorageItems();
    const usage: Record<string, { count: number; size: number }> = {};

    for (const item of items) {
      if (!usage[item.category]) {
        usage[item.category] = { count: 0, size: 0 };
      }
      usage[item.category].count++;
      usage[item.category].size += item.size;
    }

    return usage;
  }

  // Clear all application storage
  clearAllStorage(): void {
    // Clear localStorage items with our prefix
    const keysToRemove: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && (key.startsWith(this.STORAGE_PREFIX) || key.includes('vhdl'))) {
        keysToRemove.push(key);
      }
    }
    keysToRemove.forEach(key => localStorage.removeItem(key));

    // Clear sessionStorage items with our prefix
    const sessionKeysToRemove: string[] = [];
    for (let i = 0; i < sessionStorage.length; i++) {
      const key = sessionStorage.key(i);
      if (key && (key.startsWith(this.STORAGE_PREFIX) || key.includes('vhdl'))) {
        sessionKeysToRemove.push(key);
      }
    }
    sessionKeysToRemove.forEach(key => sessionStorage.removeItem(key));
  }

  // Export storage data
  exportStorageData(): string {
    const data = {
      localStorage: {} as Record<string, string>,
      sessionStorage: {} as Record<string, string>,
      timestamp: new Date().toISOString(),
    };

    // Export localStorage
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && (key.startsWith(this.STORAGE_PREFIX) || key.includes('vhdl'))) {
        const value = localStorage.getItem(key);
        if (value) {
          data.localStorage[key] = value;
        }
      }
    }

    // Export sessionStorage
    for (let i = 0; i < sessionStorage.length; i++) {
      const key = sessionStorage.key(i);
      if (key && (key.startsWith(this.STORAGE_PREFIX) || key.includes('vhdl'))) {
        const value = sessionStorage.getItem(key);
        if (value) {
          data.sessionStorage[key] = value;
        }
      }
    }

    return JSON.stringify(data, null, 2);
  }

  // Import storage data
  importStorageData(jsonData: string): boolean {
    try {
      const data = JSON.parse(jsonData);
      
      // Import localStorage
      if (data.localStorage) {
        for (const [key, value] of Object.entries(data.localStorage)) {
          localStorage.setItem(key, value as string);
        }
      }

      // Import sessionStorage
      if (data.sessionStorage) {
        for (const [key, value] of Object.entries(data.sessionStorage)) {
          sessionStorage.setItem(key, value as string);
        }
      }

      return true;
    } catch (error) {
      console.error('Failed to import storage data:', error);
      return false;
    }
  }

  // Monitor storage usage
  startStorageMonitoring(callback: (quota: StorageQuota) => void, interval: number = 60000): () => void {
    const monitor = async () => {
      const quota = await this.getStorageQuota();
      callback(quota);
    };

    monitor(); // Initial check
    const intervalId = setInterval(monitor, interval);

    return () => clearInterval(intervalId);
  }
}

// Global storage manager instance
export const storageManager = new StorageManager();

// Utility functions
export const storageUtils = {
  // Format bytes to human readable
  formatBytes: (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  },

  // Check if storage is nearly full
  isStorageNearlyFull: async (threshold: number = 80): Promise<boolean> => {
    const quota = await storageManager.getStorageQuota();
    return quota.percentage > threshold;
  },

  // Auto cleanup when storage is full
  autoCleanup: async (): Promise<void> => {
    const isNearlyFull = await storageUtils.isStorageNearlyFull(85);
    
    if (isNearlyFull) {
      await storageManager.cleanupStorage({
        maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
        maxSize: 8 * 1024 * 1024, // 8MB
        keepRecentCount: 10,
        categories: ['cache', 'output'], // Clean these categories first
      });
    }
  },
};