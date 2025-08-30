package handlers

import (
	"context"
	"fmt"
	"net/http"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/go-playground/validator/v10"
	"github.com/sirupsen/logrus"

	"vhdl-ai-ide-backend/pkg/ai"
	"vhdl-ai-ide-backend/pkg/validation"
)

// ProviderFactoryInterface defines the interface for provider factory
type ProviderFactoryInterface interface {
	GetProviderByModel(modelID string) (ai.AIProvider, error)
	GetProvider(providerID string) (ai.AIProvider, error)
	GetAllProviders() map[string]ai.AIProvider
	GetAvailableModels() []ai.Model
	GetProviderHealth() map[string]*ai.ProviderHealth
}

// AIHandler handles AI-related API endpoints
type AIHandler struct {
	factory         ProviderFactoryInterface
	logger          *logrus.Logger
	validator       *validator.Validate
	customValidator *validation.CustomValidator
}

// NewAIHandler creates a new AI handler
func NewAIHandler(factory ProviderFactoryInterface, logger *logrus.Logger) *AIHandler {
	return &AIHandler{
		factory:         factory,
		logger:          logger,
		validator:       validator.New(),
		customValidator: validation.NewCustomValidator(),
	}
}

// GenerateCodeRequest represents the request body for code generation
type GenerateCodeRequest struct {
	Prompt    string `json:"prompt" validate:"required,min=10,max=5000,meaningful_prompt,safe_text,no_sql_injection"`
	Model     string `json:"model" validate:"required,model_name"`
	Context   string `json:"context,omitempty" validate:"max=2000,safe_text,no_sql_injection"`
	UserID    string `json:"userId,omitempty" validate:"max=100,safe_text"`
	SessionID string `json:"sessionId,omitempty" validate:"max=100,safe_text"`
}

// GenerateCodeResponse represents the response for code generation
type GenerateCodeResponse struct {
	Success bool              `json:"success"`
	Data    *GenerateCodeData `json:"data,omitempty"`
	Error   *ErrorResponse    `json:"error,omitempty"`
}

// GenerateCodeData contains the generated code data
type GenerateCodeData struct {
	Design      string    `json:"design"`
	Testbench   string    `json:"testbench"`
	Model       string    `json:"model"`
	Provider    string    `json:"provider"`
	GeneratedAt time.Time `json:"generatedAt"`
}

// ErrorResponse represents an error response
type ErrorResponse struct {
	Code      string    `json:"code"`
	Message   string    `json:"message"`
	Details   string    `json:"details,omitempty"`
	Timestamp time.Time `json:"timestamp"`
}

// GenerateCode handles POST /api/v1/generate
func (h *AIHandler) GenerateCode(c *gin.Context) {
	var req GenerateCodeRequest

	// Bind request
	if err := c.ShouldBindJSON(&req); err != nil {
		h.logger.WithError(err).Error("Failed to bind generate code request")
		c.JSON(http.StatusBadRequest, GenerateCodeResponse{
			Success: false,
			Error: &ErrorResponse{
				Code:      "INVALID_REQUEST",
				Message:   "Invalid request format",
				Details:   err.Error(),
				Timestamp: time.Now().UTC(),
			},
		})
		return
	}

	// Sanitize and validate request using custom validator
	sanitizedReq, validationResult := h.customValidator.ValidateAndSanitize(&req)
	if !validationResult.IsValid {
		h.logger.WithField("validation_errors", validationResult.Errors).Error("Request validation failed")

		// Format validation errors for response
		var errorDetails []string
		for _, err := range validationResult.Errors {
			errorDetails = append(errorDetails, err.Message)
		}

		c.JSON(http.StatusBadRequest, GenerateCodeResponse{
			Success: false,
			Error: &ErrorResponse{
				Code:      "VALIDATION_ERROR",
				Message:   "Request validation failed",
				Details:   fmt.Sprintf("Validation errors: %v", errorDetails),
				Timestamp: time.Now().UTC(),
			},
		})
		return
	}

	// Use sanitized request
	req = *sanitizedReq.(*GenerateCodeRequest)

	// Get provider for the specified model
	provider, err := h.factory.GetProviderByModel(req.Model)
	if err != nil {
		h.logger.WithError(err).WithField("model", req.Model).Error("Provider not found for model")
		c.JSON(http.StatusBadRequest, GenerateCodeResponse{
			Success: false,
			Error: &ErrorResponse{
				Code:      "MODEL_NOT_FOUND",
				Message:   "No provider available for the specified model",
				Details:   err.Error(),
				Timestamp: time.Now().UTC(),
			},
		})
		return
	}

	// Check if provider is available
	if !provider.IsAvailable(c.Request.Context()) {
		h.logger.WithField("provider", provider.GetID()).Error("Provider is not available")
		c.JSON(http.StatusServiceUnavailable, GenerateCodeResponse{
			Success: false,
			Error: &ErrorResponse{
				Code:      "PROVIDER_UNAVAILABLE",
				Message:   "The AI provider is currently unavailable",
				Details:   "Please try again later or select a different model",
				Timestamp: time.Now().UTC(),
			},
		})
		return
	}

	// Create AI request
	aiRequest := &ai.CodeGenerationRequest{
		Prompt:    req.Prompt,
		Model:     req.Model,
		Context:   req.Context,
		UserID:    req.UserID,
		SessionID: req.SessionID,
	}

	// Create context with timeout
	ctx, cancel := context.WithTimeout(c.Request.Context(), 60*time.Second)
	defer cancel()

	// Generate code
	h.logger.WithFields(logrus.Fields{
		"model":      req.Model,
		"provider":   provider.GetID(),
		"user_id":    req.UserID,
		"session_id": req.SessionID,
	}).Info("Generating VHDL code")

	response, err := provider.GenerateCode(ctx, aiRequest)
	if err != nil {
		h.logger.WithError(err).Error("Code generation failed")

		// Handle provider-specific errors
		if providerErr, ok := err.(*ai.ProviderError); ok {
			statusCode := http.StatusInternalServerError
			switch providerErr.Code {
			case ai.ErrorCodeAPIKeyInvalid:
				statusCode = http.StatusUnauthorized
			case ai.ErrorCodeRateLimitExceeded:
				statusCode = http.StatusTooManyRequests
			case ai.ErrorCodeInvalidRequest:
				statusCode = http.StatusBadRequest
			case ai.ErrorCodeServiceUnavailable:
				statusCode = http.StatusServiceUnavailable
			case ai.ErrorCodeTimeout:
				statusCode = http.StatusRequestTimeout
			}

			c.JSON(statusCode, GenerateCodeResponse{
				Success: false,
				Error: &ErrorResponse{
					Code:      providerErr.Code,
					Message:   providerErr.Message,
					Details:   providerErr.Details,
					Timestamp: time.Now().UTC(),
				},
			})
			return
		}

		// Generic error handling
		c.JSON(http.StatusInternalServerError, GenerateCodeResponse{
			Success: false,
			Error: &ErrorResponse{
				Code:      "GENERATION_FAILED",
				Message:   "Failed to generate VHDL code",
				Details:   err.Error(),
				Timestamp: time.Now().UTC(),
			},
		})
		return
	}

	// Validate generated code (basic validation)
	if response.Design == "" && response.Testbench == "" {
		h.logger.Error("Generated code is empty")
		c.JSON(http.StatusInternalServerError, GenerateCodeResponse{
			Success: false,
			Error: &ErrorResponse{
				Code:      "EMPTY_RESPONSE",
				Message:   "Generated code is empty",
				Details:   "The AI provider returned empty code",
				Timestamp: time.Now().UTC(),
			},
		})
		return
	}

	h.logger.WithFields(logrus.Fields{
		"model":            response.Model,
		"provider":         response.Provider,
		"design_length":    len(response.Design),
		"testbench_length": len(response.Testbench),
	}).Info("Code generation completed successfully")

	// Return successful response
	c.JSON(http.StatusOK, GenerateCodeResponse{
		Success: true,
		Data: &GenerateCodeData{
			Design:      response.Design,
			Testbench:   response.Testbench,
			Model:       response.Model,
			Provider:    response.Provider,
			GeneratedAt: response.GeneratedAt,
		},
	})
}

// ExplainCodeRequest represents the request body for code explanation
type ExplainCodeRequest struct {
	Code      string `json:"code" validate:"required,min=1,max=10000,vhdl_code,balanced_delimiters,safe_text"`
	Model     string `json:"model" validate:"required,model_name"`
	Context   string `json:"context,omitempty" validate:"max=2000,safe_text,no_sql_injection"`
	Focus     string `json:"focus,omitempty" validate:"max=500,safe_text"`
	UserID    string `json:"userId,omitempty" validate:"max=100,safe_text"`
	SessionID string `json:"sessionId,omitempty" validate:"max=100,safe_text"`
}

// ExplainCodeResponse represents the response for code explanation
type ExplainCodeResponse struct {
	Success bool             `json:"success"`
	Data    *ExplainCodeData `json:"data,omitempty"`
	Error   *ErrorResponse   `json:"error,omitempty"`
}

// ExplainCodeData contains the explanation data
type ExplainCodeData struct {
	Explanation string    `json:"explanation"`
	Model       string    `json:"model"`
	Provider    string    `json:"provider"`
	GeneratedAt time.Time `json:"generatedAt"`
}

// ExplainCode handles POST /api/v1/explain
func (h *AIHandler) ExplainCode(c *gin.Context) {
	var req ExplainCodeRequest

	// Bind request
	if err := c.ShouldBindJSON(&req); err != nil {
		h.logger.WithError(err).Error("Failed to bind explain code request")
		c.JSON(http.StatusBadRequest, ExplainCodeResponse{
			Success: false,
			Error: &ErrorResponse{
				Code:      "INVALID_REQUEST",
				Message:   "Invalid request format",
				Details:   err.Error(),
				Timestamp: time.Now().UTC(),
			},
		})
		return
	}

	// Sanitize and validate request using custom validator
	sanitizedReq, validationResult := h.customValidator.ValidateAndSanitize(&req)
	if !validationResult.IsValid {
		h.logger.WithField("validation_errors", validationResult.Errors).Error("Request validation failed")

		// Format validation errors for response
		var errorDetails []string
		for _, err := range validationResult.Errors {
			errorDetails = append(errorDetails, err.Message)
		}

		c.JSON(http.StatusBadRequest, ExplainCodeResponse{
			Success: false,
			Error: &ErrorResponse{
				Code:      "VALIDATION_ERROR",
				Message:   "Request validation failed",
				Details:   fmt.Sprintf("Validation errors: %v", errorDetails),
				Timestamp: time.Now().UTC(),
			},
		})
		return
	}

	// Use sanitized request
	req = *sanitizedReq.(*ExplainCodeRequest)

	// Get provider for the specified model
	provider, err := h.factory.GetProviderByModel(req.Model)
	if err != nil {
		h.logger.WithError(err).WithField("model", req.Model).Error("Provider not found for model")
		c.JSON(http.StatusBadRequest, ExplainCodeResponse{
			Success: false,
			Error: &ErrorResponse{
				Code:      "MODEL_NOT_FOUND",
				Message:   "No provider available for the specified model",
				Details:   err.Error(),
				Timestamp: time.Now().UTC(),
			},
		})
		return
	}

	// Check if provider is available
	if !provider.IsAvailable(c.Request.Context()) {
		h.logger.WithField("provider", provider.GetID()).Error("Provider is not available")
		c.JSON(http.StatusServiceUnavailable, ExplainCodeResponse{
			Success: false,
			Error: &ErrorResponse{
				Code:      "PROVIDER_UNAVAILABLE",
				Message:   "The AI provider is currently unavailable",
				Details:   "Please try again later or select a different model",
				Timestamp: time.Now().UTC(),
			},
		})
		return
	}

	// Create AI request
	aiRequest := &ai.CodeExplanationRequest{
		Code:      req.Code,
		Model:     req.Model,
		Context:   req.Context,
		Focus:     req.Focus,
		UserID:    req.UserID,
		SessionID: req.SessionID,
	}

	// Create context with timeout
	ctx, cancel := context.WithTimeout(c.Request.Context(), 30*time.Second)
	defer cancel()

	// Explain code
	h.logger.WithFields(logrus.Fields{
		"model":       req.Model,
		"provider":    provider.GetID(),
		"code_length": len(req.Code),
		"user_id":     req.UserID,
		"session_id":  req.SessionID,
	}).Info("Explaining VHDL code")

	response, err := provider.ExplainCode(ctx, aiRequest)
	if err != nil {
		h.logger.WithError(err).Error("Code explanation failed")

		// Handle provider-specific errors
		if providerErr, ok := err.(*ai.ProviderError); ok {
			statusCode := http.StatusInternalServerError
			switch providerErr.Code {
			case ai.ErrorCodeAPIKeyInvalid:
				statusCode = http.StatusUnauthorized
			case ai.ErrorCodeRateLimitExceeded:
				statusCode = http.StatusTooManyRequests
			case ai.ErrorCodeInvalidRequest:
				statusCode = http.StatusBadRequest
			case ai.ErrorCodeServiceUnavailable:
				statusCode = http.StatusServiceUnavailable
			case ai.ErrorCodeTimeout:
				statusCode = http.StatusRequestTimeout
			}

			c.JSON(statusCode, ExplainCodeResponse{
				Success: false,
				Error: &ErrorResponse{
					Code:      providerErr.Code,
					Message:   providerErr.Message,
					Details:   providerErr.Details,
					Timestamp: time.Now().UTC(),
				},
			})
			return
		}

		// Generic error handling
		c.JSON(http.StatusInternalServerError, ExplainCodeResponse{
			Success: false,
			Error: &ErrorResponse{
				Code:      "EXPLANATION_FAILED",
				Message:   "Failed to explain VHDL code",
				Details:   err.Error(),
				Timestamp: time.Now().UTC(),
			},
		})
		return
	}

	// Validate explanation
	if response.Explanation == "" {
		h.logger.Error("Generated explanation is empty")
		c.JSON(http.StatusInternalServerError, ExplainCodeResponse{
			Success: false,
			Error: &ErrorResponse{
				Code:      "EMPTY_RESPONSE",
				Message:   "Generated explanation is empty",
				Details:   "The AI provider returned empty explanation",
				Timestamp: time.Now().UTC(),
			},
		})
		return
	}

	h.logger.WithFields(logrus.Fields{
		"model":              response.Model,
		"provider":           response.Provider,
		"explanation_length": len(response.Explanation),
	}).Info("Code explanation completed successfully")

	// Return successful response
	c.JSON(http.StatusOK, ExplainCodeResponse{
		Success: true,
		Data: &ExplainCodeData{
			Explanation: response.Explanation,
			Model:       response.Model,
			Provider:    response.Provider,
			GeneratedAt: response.GeneratedAt,
		},
	})
}

// ModifyCodeRequest represents the request body for code modification
type ModifyCodeRequest struct {
	OriginalCode       string `json:"originalCode" validate:"required,min=1,max=10000,vhdl_code,balanced_delimiters,safe_text"`
	ModificationPrompt string `json:"modificationPrompt" validate:"required,min=5,max=1000,meaningful_prompt,safe_text,no_sql_injection"`
	Model              string `json:"model" validate:"required,model_name"`
	Context            string `json:"context,omitempty" validate:"max=2000,safe_text,no_sql_injection"`
	UserID             string `json:"userId,omitempty" validate:"max=100,safe_text"`
	SessionID          string `json:"sessionId,omitempty" validate:"max=100,safe_text"`
}

// ModifyCodeResponse represents the response for code modification
type ModifyCodeResponse struct {
	Success bool            `json:"success"`
	Data    *ModifyCodeData `json:"data,omitempty"`
	Error   *ErrorResponse  `json:"error,omitempty"`
}

// ModifyCodeData contains the modified code data
type ModifyCodeData struct {
	ModifiedCode string    `json:"modifiedCode"`
	Changes      []string  `json:"changes,omitempty"`
	Model        string    `json:"model"`
	Provider     string    `json:"provider"`
	GeneratedAt  time.Time `json:"generatedAt"`
}

// ModifyCode handles POST /api/v1/modify
func (h *AIHandler) ModifyCode(c *gin.Context) {
	var req ModifyCodeRequest

	// Bind request
	if err := c.ShouldBindJSON(&req); err != nil {
		h.logger.WithError(err).Error("Failed to bind modify code request")
		c.JSON(http.StatusBadRequest, ModifyCodeResponse{
			Success: false,
			Error: &ErrorResponse{
				Code:      "INVALID_REQUEST",
				Message:   "Invalid request format",
				Details:   err.Error(),
				Timestamp: time.Now().UTC(),
			},
		})
		return
	}

	// Sanitize and validate request using custom validator
	sanitizedReq, validationResult := h.customValidator.ValidateAndSanitize(&req)
	if !validationResult.IsValid {
		h.logger.WithField("validation_errors", validationResult.Errors).Error("Request validation failed")

		// Format validation errors for response
		var errorDetails []string
		for _, err := range validationResult.Errors {
			errorDetails = append(errorDetails, err.Message)
		}

		c.JSON(http.StatusBadRequest, ModifyCodeResponse{
			Success: false,
			Error: &ErrorResponse{
				Code:      "VALIDATION_ERROR",
				Message:   "Request validation failed",
				Details:   fmt.Sprintf("Validation errors: %v", errorDetails),
				Timestamp: time.Now().UTC(),
			},
		})
		return
	}

	// Use sanitized request
	req = *sanitizedReq.(*ModifyCodeRequest)

	// Get provider for the specified model
	provider, err := h.factory.GetProviderByModel(req.Model)
	if err != nil {
		h.logger.WithError(err).WithField("model", req.Model).Error("Provider not found for model")
		c.JSON(http.StatusBadRequest, ModifyCodeResponse{
			Success: false,
			Error: &ErrorResponse{
				Code:      "MODEL_NOT_FOUND",
				Message:   "No provider available for the specified model",
				Details:   err.Error(),
				Timestamp: time.Now().UTC(),
			},
		})
		return
	}

	// Check if provider is available
	if !provider.IsAvailable(c.Request.Context()) {
		h.logger.WithField("provider", provider.GetID()).Error("Provider is not available")
		c.JSON(http.StatusServiceUnavailable, ModifyCodeResponse{
			Success: false,
			Error: &ErrorResponse{
				Code:      "PROVIDER_UNAVAILABLE",
				Message:   "The AI provider is currently unavailable",
				Details:   "Please try again later or select a different model",
				Timestamp: time.Now().UTC(),
			},
		})
		return
	}

	// Create AI request
	aiRequest := &ai.CodeModificationRequest{
		OriginalCode:       req.OriginalCode,
		ModificationPrompt: req.ModificationPrompt,
		Model:              req.Model,
		Context:            req.Context,
		UserID:             req.UserID,
		SessionID:          req.SessionID,
	}

	// Create context with timeout
	ctx, cancel := context.WithTimeout(c.Request.Context(), 45*time.Second)
	defer cancel()

	// Modify code
	h.logger.WithFields(logrus.Fields{
		"model":           req.Model,
		"provider":        provider.GetID(),
		"original_length": len(req.OriginalCode),
		"prompt_length":   len(req.ModificationPrompt),
		"user_id":         req.UserID,
		"session_id":      req.SessionID,
	}).Info("Modifying VHDL code")

	response, err := provider.ModifyCode(ctx, aiRequest)
	if err != nil {
		h.logger.WithError(err).Error("Code modification failed")

		// Handle provider-specific errors
		if providerErr, ok := err.(*ai.ProviderError); ok {
			statusCode := http.StatusInternalServerError
			switch providerErr.Code {
			case ai.ErrorCodeAPIKeyInvalid:
				statusCode = http.StatusUnauthorized
			case ai.ErrorCodeRateLimitExceeded:
				statusCode = http.StatusTooManyRequests
			case ai.ErrorCodeInvalidRequest:
				statusCode = http.StatusBadRequest
			case ai.ErrorCodeServiceUnavailable:
				statusCode = http.StatusServiceUnavailable
			case ai.ErrorCodeTimeout:
				statusCode = http.StatusRequestTimeout
			}

			c.JSON(statusCode, ModifyCodeResponse{
				Success: false,
				Error: &ErrorResponse{
					Code:      providerErr.Code,
					Message:   providerErr.Message,
					Details:   providerErr.Details,
					Timestamp: time.Now().UTC(),
				},
			})
			return
		}

		// Generic error handling
		c.JSON(http.StatusInternalServerError, ModifyCodeResponse{
			Success: false,
			Error: &ErrorResponse{
				Code:      "MODIFICATION_FAILED",
				Message:   "Failed to modify VHDL code",
				Details:   err.Error(),
				Timestamp: time.Now().UTC(),
			},
		})
		return
	}

	// Validate modified code
	if response.ModifiedCode == "" {
		h.logger.Error("Modified code is empty")
		c.JSON(http.StatusInternalServerError, ModifyCodeResponse{
			Success: false,
			Error: &ErrorResponse{
				Code:      "EMPTY_RESPONSE",
				Message:   "Modified code is empty",
				Details:   "The AI provider returned empty modified code",
				Timestamp: time.Now().UTC(),
			},
		})
		return
	}

	// Basic VHDL validation (check for common VHDL keywords)
	if !h.isValidVHDL(response.ModifiedCode) {
		h.logger.Warn("Modified code may not be valid VHDL")
		// Note: We don't fail here, just log a warning as the AI might generate valid but unconventional VHDL
	}

	h.logger.WithFields(logrus.Fields{
		"model":           response.Model,
		"provider":        response.Provider,
		"modified_length": len(response.ModifiedCode),
		"changes_count":   len(response.Changes),
	}).Info("Code modification completed successfully")

	// Return successful response
	c.JSON(http.StatusOK, ModifyCodeResponse{
		Success: true,
		Data: &ModifyCodeData{
			ModifiedCode: response.ModifiedCode,
			Changes:      response.Changes,
			Model:        response.Model,
			Provider:     response.Provider,
			GeneratedAt:  response.GeneratedAt,
		},
	})
}

// isValidVHDL performs basic VHDL validation
func (h *AIHandler) isValidVHDL(code string) bool {
	// Basic length check
	if len(code) <= 10 {
		return false
	}

	// Skip comment-only responses
	if len(code) > 0 && (code[0] == '-' || code[0] == '/') {
		return false
	}

	// For now, just return true for non-empty, non-comment code
	// More sophisticated VHDL validation could be added here
	return true
}

// ModelsResponse represents the response for available models
type ModelsResponse struct {
	Success bool           `json:"success"`
	Data    *ModelsData    `json:"data,omitempty"`
	Error   *ErrorResponse `json:"error,omitempty"`
}

// ModelsData contains the available models data
type ModelsData struct {
	Models    []ModelInfo             `json:"models"`
	Providers map[string]ProviderInfo `json:"providers"`
	UpdatedAt time.Time               `json:"updatedAt"`
}

// ModelInfo represents information about an available model
type ModelInfo struct {
	ID           string            `json:"id"`
	Name         string            `json:"name"`
	Description  string            `json:"description"`
	Provider     string            `json:"provider"`
	Capabilities []string          `json:"capabilities"`
	IsAvailable  bool              `json:"isAvailable"`
	Metadata     map[string]string `json:"metadata,omitempty"`
}

// ProviderInfo represents information about a provider
type ProviderInfo struct {
	ID          string    `json:"id"`
	Name        string    `json:"name"`
	IsHealthy   bool      `json:"isHealthy"`
	Status      string    `json:"status"`
	LastChecked time.Time `json:"lastChecked"`
	ModelCount  int       `json:"modelCount"`
}

// GetModels handles GET /api/v1/models
func (h *AIHandler) GetModels(c *gin.Context) {
	h.logger.Info("Fetching available AI models")

	// Get all available models
	models := h.factory.GetAvailableModels()

	// Get provider health information
	providerHealth := h.factory.GetProviderHealth()

	// Get all providers
	providers := h.factory.GetAllProviders()

	// Build model info list
	var modelInfos []ModelInfo
	for _, model := range models {
		// Check if the provider for this model is available
		provider, err := h.factory.GetProvider(model.Provider)
		isAvailable := err == nil && provider.IsAvailable(c.Request.Context())

		modelInfo := ModelInfo{
			ID:           model.ID,
			Name:         model.Name,
			Description:  model.Description,
			Provider:     model.Provider,
			Capabilities: model.Capabilities,
			IsAvailable:  isAvailable,
			Metadata:     model.Metadata,
		}
		modelInfos = append(modelInfos, modelInfo)
	}

	// Build provider info map
	providerInfos := make(map[string]ProviderInfo)
	for providerID, provider := range providers {
		health := providerHealth[providerID]
		if health == nil {
			health = &ai.ProviderHealth{
				IsHealthy:   false,
				Status:      "unknown",
				LastChecked: time.Now(),
			}
		}

		// Count models for this provider
		modelCount := 0
		for _, model := range models {
			if model.Provider == providerID {
				modelCount++
			}
		}

		providerInfo := ProviderInfo{
			ID:          providerID,
			Name:        provider.GetName(),
			IsHealthy:   health.IsHealthy,
			Status:      health.Status,
			LastChecked: health.LastChecked,
			ModelCount:  modelCount,
		}
		providerInfos[providerID] = providerInfo
	}

	h.logger.WithFields(logrus.Fields{
		"model_count":    len(modelInfos),
		"provider_count": len(providerInfos),
	}).Info("Successfully fetched AI models and providers")

	// Return successful response
	c.JSON(http.StatusOK, ModelsResponse{
		Success: true,
		Data: &ModelsData{
			Models:    modelInfos,
			Providers: providerInfos,
			UpdatedAt: time.Now().UTC(),
		},
	})
}

// AIHealthResponse represents the response for provider health checks
type AIHealthResponse struct {
	Success bool                          `json:"success"`
	Data    map[string]*ai.ProviderHealth `json:"data,omitempty"`
	Error   *ErrorResponse                `json:"error,omitempty"`
}

// GetProviderHealth handles GET /api/v1/health
func (h *AIHandler) GetProviderHealth(c *gin.Context) {
	h.logger.Info("Fetching provider health status")

	// Get provider health information
	health := h.factory.GetProviderHealth()

	h.logger.WithField("provider_count", len(health)).Info("Successfully fetched provider health")

	// Return successful response
	c.JSON(http.StatusOK, AIHealthResponse{
		Success: true,
		Data:    health,
	})
}

// ConfigResponse represents the response for configuration endpoints
type ConfigResponse struct {
	Success bool           `json:"success"`
	Data    interface{}    `json:"data,omitempty"`
	Error   *ErrorResponse `json:"error,omitempty"`
}

// GetConfig handles GET /api/v1/config
func (h *AIHandler) GetConfig(c *gin.Context) {
	// For security, we only return non-sensitive configuration
	config := map[string]interface{}{
		"available_providers": []string{},
		"default_timeouts": map[string]int{
			"generation":   60,
			"explanation":  30,
			"modification": 45,
		},
		"limits": map[string]interface{}{
			"prompt_min_length":       10,
			"prompt_max_length":       5000,
			"code_max_length":         10000,
			"modification_min_length": 5,
			"modification_max_length": 1000,
		},
	}

	// Add available provider IDs
	providers := h.factory.GetAllProviders()
	var providerIDs []string
	for providerID := range providers {
		providerIDs = append(providerIDs, providerID)
	}
	config["available_providers"] = providerIDs

	c.JSON(http.StatusOK, ConfigResponse{
		Success: true,
		Data:    config,
	})
}
