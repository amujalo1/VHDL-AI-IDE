package ai

import (
	"context"
	"fmt"
	"sync"
	"time"

	"vhdl-ai-ide-backend/internal/config"

	"github.com/sirupsen/logrus"
)

// ProviderFactory manages AI provider instances
type ProviderFactory struct {
	providers map[string]AIProvider
	config    *config.Config
	logger    *logrus.Logger
	mu        sync.RWMutex

	// Health monitoring
	healthCheckers map[string]*HealthChecker
	healthMu       sync.RWMutex
}

// NewProviderFactory creates a new provider factory
func NewProviderFactory(cfg *config.Config, logger *logrus.Logger) *ProviderFactory {
	factory := &ProviderFactory{
		providers:      make(map[string]AIProvider),
		config:         cfg,
		logger:         logger,
		healthCheckers: make(map[string]*HealthChecker),
	}

	// Initialize providers
	factory.initializeProviders()

	// Start health monitoring
	factory.startHealthMonitoring()

	return factory
}

// initializeProviders initializes all configured AI providers
func (f *ProviderFactory) initializeProviders() {
	f.mu.Lock()
	defer f.mu.Unlock()

	// Initialize Groq provider
	if f.config.AI.Groq.Enabled && f.config.AI.Groq.APIKey != "" {
		if provider, err := NewGroqProvider(f.config.AI.Groq, f.logger); err == nil {
			f.providers["groq"] = provider
			f.logger.Info("Groq provider initialized")
		} else {
			f.logger.WithError(err).Error("Failed to initialize Groq provider")
		}
	}

	// Initialize Claude provider
	if f.config.AI.Claude.Enabled && f.config.AI.Claude.APIKey != "" {
		if provider, err := NewClaudeProvider(f.config.AI.Claude, f.logger); err == nil {
			f.providers["claude"] = provider
			f.logger.Info("Claude provider initialized")
		} else {
			f.logger.WithError(err).Error("Failed to initialize Claude provider")
		}
	}

	// Initialize OpenAI provider
	if f.config.AI.OpenAI.Enabled && f.config.AI.OpenAI.APIKey != "" {
		if provider, err := NewOpenAIProvider(f.config.AI.OpenAI, f.logger); err == nil {
			f.providers["openai"] = provider
			f.logger.Info("OpenAI provider initialized")
		} else {
			f.logger.WithError(err).Error("Failed to initialize OpenAI provider")
		}
	}

	// Initialize Grok provider
	if f.config.AI.Grok.Enabled && f.config.AI.Grok.APIKey != "" {
		if provider, err := NewGrokProvider(f.config.AI.Grok, f.logger); err == nil {
			f.providers["grok"] = provider
			f.logger.Info("Grok provider initialized")
		} else {
			f.logger.WithError(err).Error("Failed to initialize Grok provider")
		}
	}

	f.logger.WithField("provider_count", len(f.providers)).Info("AI providers initialized")
}

// GetProvider returns a provider by ID
func (f *ProviderFactory) GetProvider(providerID string) (AIProvider, error) {
	f.mu.RLock()
	defer f.mu.RUnlock()

	provider, exists := f.providers[providerID]
	if !exists {
		return nil, fmt.Errorf("provider '%s' not found or not enabled", providerID)
	}

	return provider, nil
}

// GetProviderByModel returns a provider that supports the given model
func (f *ProviderFactory) GetProviderByModel(modelID string) (AIProvider, error) {
	f.mu.RLock()
	defer f.mu.RUnlock()

	for _, provider := range f.providers {
		models := provider.GetModels()
		for _, model := range models {
			if model.ID == modelID {
				return provider, nil
			}
		}
	}

	return nil, fmt.Errorf("no provider found for model '%s'", modelID)
}

// GetAllProviders returns all available providers
func (f *ProviderFactory) GetAllProviders() map[string]AIProvider {
	f.mu.RLock()
	defer f.mu.RUnlock()

	// Return a copy to prevent external modification
	providers := make(map[string]AIProvider)
	for id, provider := range f.providers {
		providers[id] = provider
	}

	return providers
}

// GetAvailableModels returns all available models from all providers
func (f *ProviderFactory) GetAvailableModels() []Model {
	f.mu.RLock()
	defer f.mu.RUnlock()

	var models []Model
	for _, provider := range f.providers {
		if provider.IsAvailable(context.Background()) {
			models = append(models, provider.GetModels()...)
		}
	}

	return models
}

// GetProviderHealth returns health information for all providers
func (f *ProviderFactory) GetProviderHealth() map[string]*ProviderHealth {
	f.healthMu.RLock()
	defer f.healthMu.RUnlock()

	health := make(map[string]*ProviderHealth)
	for providerID, checker := range f.healthCheckers {
		health[providerID] = checker.GetLastHealth()
	}

	return health
}

// startHealthMonitoring starts background health monitoring for all providers
func (f *ProviderFactory) startHealthMonitoring() {
	f.healthMu.Lock()
	defer f.healthMu.Unlock()

	for providerID, provider := range f.providers {
		checker := NewHealthChecker(provider, f.logger)
		f.healthCheckers[providerID] = checker

		// Start health checking in a goroutine
		go checker.Start(context.Background(), 30*time.Second)
	}
}

// Stop stops all health monitoring
func (f *ProviderFactory) Stop() {
	f.healthMu.Lock()
	defer f.healthMu.Unlock()

	for _, checker := range f.healthCheckers {
		checker.Stop()
	}
}

// HealthChecker monitors the health of an AI provider
type HealthChecker struct {
	provider   AIProvider
	logger     *logrus.Logger
	lastHealth *ProviderHealth
	stopChan   chan struct{}
	mu         sync.RWMutex
}

// NewHealthChecker creates a new health checker
func NewHealthChecker(provider AIProvider, logger *logrus.Logger) *HealthChecker {
	return &HealthChecker{
		provider: provider,
		logger:   logger,
		stopChan: make(chan struct{}),
		lastHealth: &ProviderHealth{
			IsHealthy:   false,
			Status:      "unknown",
			LastChecked: time.Now(),
		},
	}
}

// Start starts the health checking loop
func (hc *HealthChecker) Start(ctx context.Context, interval time.Duration) {
	ticker := time.NewTicker(interval)
	defer ticker.Stop()

	// Initial health check
	hc.checkHealth(ctx)

	for {
		select {
		case <-ticker.C:
			hc.checkHealth(ctx)
		case <-hc.stopChan:
			return
		case <-ctx.Done():
			return
		}
	}
}

// Stop stops the health checker
func (hc *HealthChecker) Stop() {
	close(hc.stopChan)
}

// GetLastHealth returns the last health check result
func (hc *HealthChecker) GetLastHealth() *ProviderHealth {
	hc.mu.RLock()
	defer hc.mu.RUnlock()

	// Return a copy
	health := *hc.lastHealth
	return &health
}

// checkHealth performs a health check on the provider
func (hc *HealthChecker) checkHealth(ctx context.Context) {
	start := time.Now()

	// Create a timeout context for the health check
	checkCtx, cancel := context.WithTimeout(ctx, 10*time.Second)
	defer cancel()

	health := hc.provider.GetHealth(checkCtx)
	health.ResponseTime = time.Since(start)
	health.LastChecked = time.Now()

	hc.mu.Lock()
	hc.lastHealth = health
	hc.mu.Unlock()

	// Log health status changes
	if health.IsHealthy {
		hc.logger.WithFields(logrus.Fields{
			"provider":      hc.provider.GetID(),
			"status":        health.Status,
			"response_time": health.ResponseTime,
		}).Debug("Provider health check passed")
	} else {
		hc.logger.WithFields(logrus.Fields{
			"provider":      hc.provider.GetID(),
			"status":        health.Status,
			"error":         health.ErrorMessage,
			"response_time": health.ResponseTime,
		}).Warn("Provider health check failed")
	}
}
