package ai

import (
	"context"
	"fmt"
	"time"

	"vhdl-ai-ide-backend/internal/config"

	"github.com/sirupsen/logrus"
)

// BaseProvider provides common functionality for AI providers
type BaseProvider struct {
	id     string
	name   string
	config config.AIProviderConfig
	logger *logrus.Logger
	models []Model
}

// NewBaseProvider creates a new base provider
func NewBaseProvider(id, name string, cfg config.AIProviderConfig, logger *logrus.Logger) *BaseProvider {
	return &BaseProvider{
		id:     id,
		name:   name,
		config: cfg,
		logger: logger,
		models: []Model{}, // Will be populated by specific providers
	}
}

// GetID returns the provider ID
func (bp *BaseProvider) GetID() string {
	return bp.id
}

// GetName returns the provider name
func (bp *BaseProvider) GetName() string {
	return bp.name
}

// GetModels returns the available models
func (bp *BaseProvider) GetModels() []Model {
	return bp.models
}

// SetModels sets the available models
func (bp *BaseProvider) SetModels(models []Model) {
	bp.models = models
}

// IsAvailable checks if the provider is available
func (bp *BaseProvider) IsAvailable(ctx context.Context) bool {
	if !bp.config.Enabled {
		return false
	}

	if bp.config.APIKey == "" {
		return false
	}

	// Perform a simple health check
	health := bp.GetHealth(ctx)
	return health.IsHealthy
}

// GetHealth returns the health status (default implementation)
func (bp *BaseProvider) GetHealth(ctx context.Context) *ProviderHealth {
	start := time.Now()

	// Basic health check - just verify configuration
	isHealthy := bp.config.Enabled && bp.config.APIKey != ""
	status := "healthy"
	errorMessage := ""

	if !bp.config.Enabled {
		isHealthy = false
		status = "disabled"
		errorMessage = "Provider is disabled in configuration"
	} else if bp.config.APIKey == "" {
		isHealthy = false
		status = "misconfigured"
		errorMessage = "API key is not configured"
	}

	return &ProviderHealth{
		IsHealthy:    isHealthy,
		Status:       status,
		ResponseTime: time.Since(start),
		LastChecked:  time.Now(),
		ErrorMessage: errorMessage,
		Metadata: map[string]interface{}{
			"provider": bp.id,
			"base_url": bp.config.BaseURL,
		},
	}
}

// CreateProviderError creates a standardized provider error
func (bp *BaseProvider) CreateProviderError(code, message, details string, retryable bool) *ProviderError {
	return &ProviderError{
		Provider:  bp.id,
		Code:      code,
		Message:   message,
		Details:   details,
		Retryable: retryable,
	}
}

// LogRequest logs an API request
func (bp *BaseProvider) LogRequest(operation string, model string, startTime time.Time) {
	bp.logger.WithFields(logrus.Fields{
		"provider":  bp.id,
		"operation": operation,
		"model":     model,
		"duration":  time.Since(startTime),
	}).Debug("AI provider request completed")
}

// LogError logs an error
func (bp *BaseProvider) LogError(operation string, err error) {
	bp.logger.WithFields(logrus.Fields{
		"provider":  bp.id,
		"operation": operation,
		"error":     err.Error(),
	}).Error("AI provider request failed")
}

// ValidateRequest performs basic request validation
func (bp *BaseProvider) ValidateRequest(model string) error {
	if model == "" {
		return bp.CreateProviderError(ErrorCodeInvalidRequest, "Model is required", "", false)
	}

	// Check if model is supported
	supported := false
	for _, m := range bp.models {
		if m.ID == model {
			supported = true
			break
		}
	}

	if !supported {
		return bp.CreateProviderError(ErrorCodeModelNotFound,
			fmt.Sprintf("Model '%s' is not supported by provider '%s'", model, bp.id), "", false)
	}

	return nil
}

// GetTimeout returns the configured timeout duration
func (bp *BaseProvider) GetTimeout() time.Duration {
	if bp.config.Timeout <= 0 {
		return 30 * time.Second // Default timeout
	}
	return time.Duration(bp.config.Timeout) * time.Second
}

// GetMaxRetries returns the configured maximum retries
func (bp *BaseProvider) GetMaxRetries() int {
	if bp.config.MaxRetries <= 0 {
		return 3 // Default retries
	}
	return bp.config.MaxRetries
}
