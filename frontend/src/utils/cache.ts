/**
 * Intelligent Caching System
 * Provides caching for AI responses, user sessions, and application data
 */

// Cache entry interface
export interface CacheEntry<T = any> {
  data: T;
  timestamp: number;
  ttl: number; // Time to live in milliseconds
  key: string;
  version?: string;
  metadata?: Record<string, any>;
}

// Cache configuration
export interface CacheConfig {
  maxSize: number;
  defaultTTL: number;
  cleanupInterval: number;
  storageKey: string;
  enablePersistence: boolean;
}

// Cache statistics
export interface CacheStats {
  hits: number;
  misses: number;
  size: number;
  hitRate: number;
  memoryUsage: number;
}

// Default cache configurations for different data types
export const CACHE_CONFIGS = {
  AI_RESPONSES: {
    maxSize: 100,
    defaultTTL: 30 * 60 * 1000, // 30 minutes
    cleanupInterval: 5 * 60 * 1000, // 5 minutes
    storageKey: 'vhdl-ai-responses',
    enablePersistence: true,
  },
  USER_SESSIONS: {
    maxSize: 10,
    defaultTTL: 24 * 60 * 60 * 1000, // 24 hours
    cleanupInterval: 60 * 60 * 1000, // 1 hour
    storageKey: 'vhdl-user-sessions',
    enablePersistence: true,
  },
  CODE_HISTORY: {
    maxSize: 50,
    defaultTTL: 7 * 24 * 60 * 60 * 1000, // 7 days
    cleanupInterval: 60 * 60 * 1000, // 1 hour
    storageKey: 'vhdl-code-history',
    enablePersistence: true,
  },
  MODELS_INFO: {
    maxSize: 20,
    defaultTTL: 60 * 60 * 1000, // 1 hour
    cleanupInterval: 30 * 60 * 1000, // 30 minutes
    storageKey: 'vhdl-models-info',
    enablePersistence: true,
  },
} as const;

export class IntelligentCache<T = any> {
  private cache = new Map<string, CacheEntry<T>>();
  private stats: CacheStats = { hits: 0, misses: 0, size: 0, hitRate: 0, memoryUsage: 0 };
  private cleanupTimer?: NodeJS.Timeout;
  private config: CacheConfig;

  constructor(config: CacheConfig) {
    this.config = config;
    this.loadFromStorage();
    this.startCleanupTimer();
  }

  // Set a cache entry
  set(key: string, data: T, ttl?: number, metadata?: Record<string, any>): void {
    const entry: CacheEntry<T> = {
      data,
      timestamp: Date.now(),
      ttl: ttl || this.config.defaultTTL,
      key,
      metadata,
    };

    // Remove oldest entries if cache is full
    if (this.cache.size >= this.config.maxSize) {
      this.evictOldest();
    }

    this.cache.set(key, entry);
    this.updateStats();
    this.saveToStorage();
  }

  // Get a cache entry
  get(key: string): T | null {
    const entry = this.cache.get(key);
    
    if (!entry) {
      this.stats.misses++;
      this.updateStats();
      return null;
    }

    // Check if entry has expired
    if (Date.now() - entry.timestamp > entry.ttl) {
      this.cache.delete(key);
      this.stats.misses++;
      this.updateStats();
      this.saveToStorage();
      return null;
    }

    this.stats.hits++;
    this.updateStats();
    return entry.data;
  }

  // Check if a key exists and is valid
  has(key: string): boolean {
    const entry = this.cache.get(key);
    if (!entry) return false;
    
    if (Date.now() - entry.timestamp > entry.ttl) {
      this.cache.delete(key);
      this.saveToStorage();
      return false;
    }
    
    return true;
  }

  // Delete a cache entry
  delete(key: string): boolean {
    const result = this.cache.delete(key);
    if (result) {
      this.updateStats();
      this.saveToStorage();
    }
    return result;
  }

  // Clear all cache entries
  clear(): void {
    this.cache.clear();
    this.stats = { hits: 0, misses: 0, size: 0, hitRate: 0, memoryUsage: 0 };
    this.saveToStorage();
  }

  // Get cache statistics
  getStats(): CacheStats {
    return { ...this.stats };
  }

  // Get all cache keys
  keys(): string[] {
    return Array.from(this.cache.keys());
  }

  // Get cache size
  size(): number {
    return this.cache.size;
  }

  // Cleanup expired entries
  cleanup(): number {
    const now = Date.now();
    let removedCount = 0;

    for (const [key, entry] of this.cache.entries()) {
      if (now - entry.timestamp > entry.ttl) {
        this.cache.delete(key);
        removedCount++;
      }
    }

    if (removedCount > 0) {
      this.updateStats();
      this.saveToStorage();
    }

    return removedCount;
  }

  // Evict oldest entries
  private evictOldest(): void {
    if (this.cache.size === 0) return;

    let oldestKey = '';
    let oldestTimestamp = Date.now();

    for (const [key, entry] of this.cache.entries()) {
      if (entry.timestamp < oldestTimestamp) {
        oldestTimestamp = entry.timestamp;
        oldestKey = key;
      }
    }

    if (oldestKey) {
      this.cache.delete(oldestKey);
    }
  }

  // Update cache statistics
  private updateStats(): void {
    this.stats.size = this.cache.size;
    this.stats.hitRate = this.stats.hits / (this.stats.hits + this.stats.misses) || 0;
    this.stats.memoryUsage = this.estimateMemoryUsage();
  }

  // Estimate memory usage
  private estimateMemoryUsage(): number {
    let size = 0;
    for (const entry of this.cache.values()) {
      size += JSON.stringify(entry).length * 2; // Rough estimate (UTF-16)
    }
    return size;
  }

  // Load cache from localStorage
  private loadFromStorage(): void {
    if (!this.config.enablePersistence || typeof window === 'undefined') return;

    try {
      const stored = localStorage.getItem(this.config.storageKey);
      if (stored) {
        const entries: Array<[string, CacheEntry<T>]> = JSON.parse(stored);
        const now = Date.now();

        for (const [key, entry] of entries) {
          // Only load non-expired entries
          if (now - entry.timestamp < entry.ttl) {
            this.cache.set(key, entry);
          }
        }

        this.updateStats();
      }
    } catch (error) {
      console.warn('Failed to load cache from storage:', error);
    }
  }

  // Save cache to localStorage
  private saveToStorage(): void {
    if (!this.config.enablePersistence || typeof window === 'undefined') return;

    try {
      const entries = Array.from(this.cache.entries());
      localStorage.setItem(this.config.storageKey, JSON.stringify(entries));
    } catch (error) {
      console.warn('Failed to save cache to storage:', error);
      // If storage is full, try to clear some space
      if (error instanceof DOMException && error.code === 22) {
        this.evictOldest();
        this.evictOldest(); // Remove two entries
        try {
          const entries = Array.from(this.cache.entries());
          localStorage.setItem(this.config.storageKey, JSON.stringify(entries));
        } catch (retryError) {
          console.error('Failed to save cache even after cleanup:', retryError);
        }
      }
    }
  }

  // Start cleanup timer
  private startCleanupTimer(): void {
    this.cleanupTimer = setInterval(() => {
      this.cleanup();
    }, this.config.cleanupInterval);
  }

  // Stop cleanup timer
  destroy(): void {
    if (this.cleanupTimer) {
      clearInterval(this.cleanupTimer);
    }
  }
}

// Cache manager for different data types
export class CacheManager {
  private caches = new Map<string, IntelligentCache>();

  constructor() {
    // Initialize caches for different data types
    this.caches.set('ai-responses', new IntelligentCache(CACHE_CONFIGS.AI_RESPONSES));
    this.caches.set('user-sessions', new IntelligentCache(CACHE_CONFIGS.USER_SESSIONS));
    this.caches.set('code-history', new IntelligentCache(CACHE_CONFIGS.CODE_HISTORY));
    this.caches.set('models-info', new IntelligentCache(CACHE_CONFIGS.MODELS_INFO));
  }

  // Get a specific cache
  getCache(type: string): IntelligentCache | null {
    return this.caches.get(type) || null;
  }

  // Get all cache statistics
  getAllStats(): Record<string, CacheStats> {
    const stats: Record<string, CacheStats> = {};
    for (const [type, cache] of this.caches.entries()) {
      stats[type] = cache.getStats();
    }
    return stats;
  }

  // Cleanup all caches
  cleanupAll(): Record<string, number> {
    const results: Record<string, number> = {};
    for (const [type, cache] of this.caches.entries()) {
      results[type] = cache.cleanup();
    }
    return results;
  }

  // Clear all caches
  clearAll(): void {
    for (const cache of this.caches.values()) {
      cache.clear();
    }
  }

  // Destroy all caches
  destroy(): void {
    for (const cache of this.caches.values()) {
      cache.destroy();
    }
    this.caches.clear();
  }
}

// Global cache manager instance
export const cacheManager = new CacheManager();

// Utility functions for common caching operations
export const aiResponseCache = {
  set: (prompt: string, model: string, response: any) => {
    const key = `${model}:${btoa(prompt).slice(0, 50)}`;
    cacheManager.getCache('ai-responses')?.set(key, response);
  },
  
  get: (prompt: string, model: string) => {
    const key = `${model}:${btoa(prompt).slice(0, 50)}`;
    return cacheManager.getCache('ai-responses')?.get(key);
  },
  
  has: (prompt: string, model: string) => {
    const key = `${model}:${btoa(prompt).slice(0, 50)}`;
    return cacheManager.getCache('ai-responses')?.has(key) || false;
  }
};

export const sessionCache = {
  set: (sessionId: string, data: any) => {
    cacheManager.getCache('user-sessions')?.set(sessionId, data);
  },
  
  get: (sessionId: string) => {
    return cacheManager.getCache('user-sessions')?.get(sessionId);
  },
  
  has: (sessionId: string) => {
    return cacheManager.getCache('user-sessions')?.has(sessionId) || false;
  }
};

export const codeHistoryCache = {
  set: (key: string, data: any) => {
    cacheManager.getCache('code-history')?.set(key, data);
  },
  
  get: (key: string) => {
    return cacheManager.getCache('code-history')?.get(key);
  },
  
  has: (key: string) => {
    return cacheManager.getCache('code-history')?.has(key) || false;
  }
};