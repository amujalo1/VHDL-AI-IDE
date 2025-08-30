package ai

import (
	"context"
	"time"
)

// AIProvider defines the interface that all AI providers must implement
type AIProvider interface {
	// GetID returns the unique identifier for this provider
	GetID() string

	// GetName returns the human-readable name for this provider
	GetName() string

	// GetModels returns the list of available models for this provider
	GetModels() []Model

	// GenerateCode generates VHDL code from a natural language prompt
	GenerateCode(ctx context.Context, request *CodeGenerationRequest) (*CodeGenerationResponse, error)

	// ExplainCode provides an explanation for the given VHDL code
	ExplainCode(ctx context.Context, request *CodeExplanationRequest) (*CodeExplanationResponse, error)

	// ModifyCode modifies existing VHDL code based on instructions
	ModifyCode(ctx context.Context, request *CodeModificationRequest) (*CodeModificationResponse, error)

	// IsAvailable checks if the provider is currently available
	IsAvailable(ctx context.Context) bool

	// GetHealth returns the current health status of the provider
	GetHealth(ctx context.Context) *ProviderHealth
}

// Model represents an AI model available from a provider
type Model struct {
	ID           string            `json:"id"`
	Name         string            `json:"name"`
	Description  string            `json:"description"`
	Provider     string            `json:"provider"`
	Capabilities []string          `json:"capabilities"`
	Metadata     map[string]string `json:"metadata,omitempty"`
}

// CodeGenerationRequest represents a request to generate VHDL code
type CodeGenerationRequest struct {
	Prompt     string                 `json:"prompt" validate:"required,min=10,max=5000"`
	Model      string                 `json:"model" validate:"required"`
	Context    string                 `json:"context,omitempty"`
	Parameters map[string]interface{} `json:"parameters,omitempty"`
	UserID     string                 `json:"user_id,omitempty"`
	SessionID  string                 `json:"session_id,omitempty"`
}

// CodeGenerationResponse represents the response from code generation
type CodeGenerationResponse struct {
	Design      string                 `json:"design"`
	Testbench   string                 `json:"testbench"`
	Model       string                 `json:"model"`
	Provider    string                 `json:"provider"`
	Metadata    map[string]interface{} `json:"metadata,omitempty"`
	GeneratedAt time.Time              `json:"generated_at"`
}

// CodeExplanationRequest represents a request to explain VHDL code
type CodeExplanationRequest struct {
	Code       string                 `json:"code" validate:"required,min=1,max=10000"`
	Model      string                 `json:"model" validate:"required"`
	Context    string                 `json:"context,omitempty"`
	Focus      string                 `json:"focus,omitempty"` // What aspect to focus on
	Parameters map[string]interface{} `json:"parameters,omitempty"`
	UserID     string                 `json:"user_id,omitempty"`
	SessionID  string                 `json:"session_id,omitempty"`
}

// CodeExplanationResponse represents the response from code explanation
type CodeExplanationResponse struct {
	Explanation string                 `json:"explanation"`
	Model       string                 `json:"model"`
	Provider    string                 `json:"provider"`
	Metadata    map[string]interface{} `json:"metadata,omitempty"`
	GeneratedAt time.Time              `json:"generated_at"`
}

// CodeModificationRequest represents a request to modify VHDL code
type CodeModificationRequest struct {
	OriginalCode       string                 `json:"original_code" validate:"required,min=1,max=10000"`
	ModificationPrompt string                 `json:"modification_prompt" validate:"required,min=5,max=1000"`
	Model              string                 `json:"model" validate:"required"`
	Context            string                 `json:"context,omitempty"`
	Parameters         map[string]interface{} `json:"parameters,omitempty"`
	UserID             string                 `json:"user_id,omitempty"`
	SessionID          string                 `json:"session_id,omitempty"`
}

// CodeModificationResponse represents the response from code modification
type CodeModificationResponse struct {
	ModifiedCode string                 `json:"modified_code"`
	Changes      []string               `json:"changes,omitempty"` // List of changes made
	Model        string                 `json:"model"`
	Provider     string                 `json:"provider"`
	Metadata     map[string]interface{} `json:"metadata,omitempty"`
	GeneratedAt  time.Time              `json:"generated_at"`
}

// ProviderHealth represents the health status of an AI provider
type ProviderHealth struct {
	IsHealthy    bool                   `json:"is_healthy"`
	Status       string                 `json:"status"`
	ResponseTime time.Duration          `json:"response_time"`
	LastChecked  time.Time              `json:"last_checked"`
	ErrorMessage string                 `json:"error_message,omitempty"`
	Metadata     map[string]interface{} `json:"metadata,omitempty"`
}

// ProviderConfig represents configuration for an AI provider
type ProviderConfig struct {
	APIKey     string `mapstructure:"api_key"`
	BaseURL    string `mapstructure:"base_url"`
	Timeout    int    `mapstructure:"timeout"`
	MaxRetries int    `mapstructure:"max_retries"`
	Enabled    bool   `mapstructure:"enabled"`
}

// ProviderError represents an error from an AI provider
type ProviderError struct {
	Provider  string `json:"provider"`
	Code      string `json:"code"`
	Message   string `json:"message"`
	Details   string `json:"details,omitempty"`
	Retryable bool   `json:"retryable"`
}

func (e *ProviderError) Error() string {
	return e.Message
}

// Common error codes
const (
	ErrorCodeAPIKeyInvalid      = "API_KEY_INVALID"
	ErrorCodeRateLimitExceeded  = "RATE_LIMIT_EXCEEDED"
	ErrorCodeModelNotFound      = "MODEL_NOT_FOUND"
	ErrorCodeInvalidRequest     = "INVALID_REQUEST"
	ErrorCodeServiceUnavailable = "SERVICE_UNAVAILABLE"
	ErrorCodeTimeout            = "TIMEOUT"
	ErrorCodeUnknown            = "UNKNOWN"
)

// Common capabilities
const (
	CapabilityCodeGeneration   = "code_generation"
	CapabilityCodeExplanation  = "code_explanation"
	CapabilityCodeModification = "code_modification"
	CapabilityVHDLSupport      = "vhdl_support"
)
