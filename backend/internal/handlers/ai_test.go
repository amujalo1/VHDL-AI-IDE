package handlers

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"net/http"
	"net/http/httptest"
	"testing"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/sirupsen/logrus"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/mock"

	"vhdl-ai-ide-backend/pkg/ai"
)

// MockProviderFactory implements ProviderFactoryInterface for testing
type MockProviderFactory struct {
	mock.Mock
}

func (m *MockProviderFactory) GetProviderByModel(modelID string) (ai.AIProvider, error) {
	args := m.Called(modelID)
	if args.Get(0) == nil {
		return nil, args.Error(1)
	}
	return args.Get(0).(ai.AIProvider), args.Error(1)
}

func (m *MockProviderFactory) GetProvider(providerID string) (ai.AIProvider, error) {
	args := m.Called(providerID)
	if args.Get(0) == nil {
		return nil, args.Error(1)
	}
	return args.Get(0).(ai.AIProvider), args.Error(1)
}

func (m *MockProviderFactory) GetAllProviders() map[string]ai.AIProvider {
	args := m.Called()
	return args.Get(0).(map[string]ai.AIProvider)
}

func (m *MockProviderFactory) GetAvailableModels() []ai.Model {
	args := m.Called()
	return args.Get(0).([]ai.Model)
}

func (m *MockProviderFactory) GetProviderHealth() map[string]*ai.ProviderHealth {
	args := m.Called()
	return args.Get(0).(map[string]*ai.ProviderHealth)
}

// MockAIProvider implements AIProvider for testing
type MockAIProvider struct {
	mock.Mock
}

func (m *MockAIProvider) GetID() string {
	args := m.Called()
	return args.String(0)
}

func (m *MockAIProvider) GetName() string {
	args := m.Called()
	return args.String(0)
}

func (m *MockAIProvider) IsAvailable(ctx context.Context) bool {
	args := m.Called(ctx)
	return args.Bool(0)
}

func (m *MockAIProvider) GenerateCode(ctx context.Context, req *ai.CodeGenerationRequest) (*ai.CodeGenerationResponse, error) {
	args := m.Called(ctx, req)
	if args.Get(0) == nil {
		return nil, args.Error(1)
	}
	return args.Get(0).(*ai.CodeGenerationResponse), args.Error(1)
}

func (m *MockAIProvider) ExplainCode(ctx context.Context, req *ai.CodeExplanationRequest) (*ai.CodeExplanationResponse, error) {
	args := m.Called(ctx, req)
	if args.Get(0) == nil {
		return nil, args.Error(1)
	}
	return args.Get(0).(*ai.CodeExplanationResponse), args.Error(1)
}

func (m *MockAIProvider) ModifyCode(ctx context.Context, req *ai.CodeModificationRequest) (*ai.CodeModificationResponse, error) {
	args := m.Called(ctx, req)
	if args.Get(0) == nil {
		return nil, args.Error(1)
	}
	return args.Get(0).(*ai.CodeModificationResponse), args.Error(1)
}

func (m *MockAIProvider) GetSupportedModels() []ai.Model {
	args := m.Called()
	return args.Get(0).([]ai.Model)
}

func (m *MockAIProvider) GetHealth() *ai.ProviderHealth {
	args := m.Called()
	if args.Get(0) == nil {
		return nil
	}
	return args.Get(0).(*ai.ProviderHealth)
}

func setupTestHandler() (*AIHandler, *MockProviderFactory) {
	gin.SetMode(gin.TestMode)
	logger := logrus.New()
	logger.SetLevel(logrus.ErrorLevel) // Reduce noise in tests

	mockFactory := &MockProviderFactory{}
	handler := NewAIHandler(mockFactory, logger)

	return handler, mockFactory
}

func TestAIHandler_GenerateCode_Success(t *testing.T) {
	handler, mockFactory := setupTestHandler()

	// Setup mock provider
	mockProvider := &MockAIProvider{}
	mockProvider.On("GetID").Return("test-provider")
	mockProvider.On("IsAvailable", mock.Anything).Return(true)
	mockProvider.On("GenerateCode", mock.Anything, mock.Anything).Return(&ai.CodeGenerationResponse{
		Design:      "entity test is end test;",
		Testbench:   "entity test_tb is end test_tb;",
		Model:       "test-model",
		Provider:    "test-provider",
		GeneratedAt: time.Now(),
	}, nil)

	mockFactory.On("GetProviderByModel", "test-model").Return(mockProvider, nil)

	// Create test request
	reqBody := GenerateCodeRequest{
		Prompt: "Create a simple VHDL entity for testing purposes",
		Model:  "test-model",
	}
	jsonBody, _ := json.Marshal(reqBody)

	// Create test router and request
	router := gin.New()
	router.POST("/generate", handler.GenerateCode)

	req, _ := http.NewRequest("POST", "/generate", bytes.NewBuffer(jsonBody))
	req.Header.Set("Content-Type", "application/json")
	w := httptest.NewRecorder()

	// Execute request
	router.ServeHTTP(w, req)

	// Assertions
	assert.Equal(t, http.StatusOK, w.Code)

	var response GenerateCodeResponse
	err := json.Unmarshal(w.Body.Bytes(), &response)
	assert.NoError(t, err)

	assert.True(t, response.Success)
	assert.NotNil(t, response.Data)
	assert.Equal(t, "entity test is end test;", response.Data.Design)
	assert.Equal(t, "entity test_tb is end test_tb;", response.Data.Testbench)
	assert.Equal(t, "test-model", response.Data.Model)
	assert.Equal(t, "test-provider", response.Data.Provider)

	mockFactory.AssertExpectations(t)
	mockProvider.AssertExpectations(t)
}

func TestAIHandler_GenerateCode_InvalidRequest(t *testing.T) {
	handler, _ := setupTestHandler()

	// Create test router
	router := gin.New()
	router.POST("/generate", handler.GenerateCode)

	// Test with invalid JSON
	req, _ := http.NewRequest("POST", "/generate", bytes.NewBuffer([]byte("invalid json")))
	req.Header.Set("Content-Type", "application/json")
	w := httptest.NewRecorder()

	router.ServeHTTP(w, req)

	assert.Equal(t, http.StatusBadRequest, w.Code)

	var response GenerateCodeResponse
	err := json.Unmarshal(w.Body.Bytes(), &response)
	assert.NoError(t, err)

	assert.False(t, response.Success)
	assert.NotNil(t, response.Error)
	assert.Equal(t, "INVALID_REQUEST", response.Error.Code)
}

func TestAIHandler_GenerateCode_ValidationError(t *testing.T) {
	handler, _ := setupTestHandler()

	// Create test request with invalid data
	reqBody := GenerateCodeRequest{
		Prompt: "short", // Too short
		Model:  "test-model",
	}
	jsonBody, _ := json.Marshal(reqBody)

	// Create test router and request
	router := gin.New()
	router.POST("/generate", handler.GenerateCode)

	req, _ := http.NewRequest("POST", "/generate", bytes.NewBuffer(jsonBody))
	req.Header.Set("Content-Type", "application/json")
	w := httptest.NewRecorder()

	// Execute request
	router.ServeHTTP(w, req)

	// Assertions
	assert.Equal(t, http.StatusBadRequest, w.Code)

	var response GenerateCodeResponse
	err := json.Unmarshal(w.Body.Bytes(), &response)
	assert.NoError(t, err)

	assert.False(t, response.Success)
	assert.NotNil(t, response.Error)
	assert.Equal(t, "VALIDATION_ERROR", response.Error.Code)
}

func TestAIHandler_GenerateCode_ModelNotFound(t *testing.T) {
	handler, mockFactory := setupTestHandler()

	mockFactory.On("GetProviderByModel", "unknown-model").Return(nil, errors.New("model not found"))

	// Create test request
	reqBody := GenerateCodeRequest{
		Prompt: "Create a simple VHDL entity for testing purposes",
		Model:  "unknown-model",
	}
	jsonBody, _ := json.Marshal(reqBody)

	// Create test router and request
	router := gin.New()
	router.POST("/generate", handler.GenerateCode)

	req, _ := http.NewRequest("POST", "/generate", bytes.NewBuffer(jsonBody))
	req.Header.Set("Content-Type", "application/json")
	w := httptest.NewRecorder()

	// Execute request
	router.ServeHTTP(w, req)

	// Assertions
	assert.Equal(t, http.StatusBadRequest, w.Code)

	var response GenerateCodeResponse
	err := json.Unmarshal(w.Body.Bytes(), &response)
	assert.NoError(t, err)

	assert.False(t, response.Success)
	assert.NotNil(t, response.Error)
	assert.Equal(t, "MODEL_NOT_FOUND", response.Error.Code)

	mockFactory.AssertExpectations(t)
}

func TestAIHandler_GenerateCode_ProviderUnavailable(t *testing.T) {
	handler, mockFactory := setupTestHandler()

	// Setup mock provider that's unavailable
	mockProvider := &MockAIProvider{}
	mockProvider.On("GetID").Return("test-provider")
	mockProvider.On("IsAvailable", mock.Anything).Return(false)

	mockFactory.On("GetProviderByModel", "test-model").Return(mockProvider, nil)

	// Create test request
	reqBody := GenerateCodeRequest{
		Prompt: "Create a simple VHDL entity for testing purposes",
		Model:  "test-model",
	}
	jsonBody, _ := json.Marshal(reqBody)

	// Create test router and request
	router := gin.New()
	router.POST("/generate", handler.GenerateCode)

	req, _ := http.NewRequest("POST", "/generate", bytes.NewBuffer(jsonBody))
	req.Header.Set("Content-Type", "application/json")
	w := httptest.NewRecorder()

	// Execute request
	router.ServeHTTP(w, req)

	// Assertions
	assert.Equal(t, http.StatusServiceUnavailable, w.Code)

	var response GenerateCodeResponse
	err := json.Unmarshal(w.Body.Bytes(), &response)
	assert.NoError(t, err)

	assert.False(t, response.Success)
	assert.NotNil(t, response.Error)
	assert.Equal(t, "PROVIDER_UNAVAILABLE", response.Error.Code)

	mockFactory.AssertExpectations(t)
	mockProvider.AssertExpectations(t)
}

func TestAIHandler_GenerateCode_ProviderError(t *testing.T) {
	handler, mockFactory := setupTestHandler()

	// Setup mock provider that returns an error
	mockProvider := &MockAIProvider{}
	mockProvider.On("GetID").Return("test-provider")
	mockProvider.On("IsAvailable", mock.Anything).Return(true)
	mockProvider.On("GenerateCode", mock.Anything, mock.Anything).Return(nil, &ai.ProviderError{
		Code:    ai.ErrorCodeRateLimitExceeded,
		Message: "Rate limit exceeded",
		Details: "Please try again later",
	})

	mockFactory.On("GetProviderByModel", "test-model").Return(mockProvider, nil)

	// Create test request
	reqBody := GenerateCodeRequest{
		Prompt: "Create a simple VHDL entity for testing purposes",
		Model:  "test-model",
	}
	jsonBody, _ := json.Marshal(reqBody)

	// Create test router and request
	router := gin.New()
	router.POST("/generate", handler.GenerateCode)

	req, _ := http.NewRequest("POST", "/generate", bytes.NewBuffer(jsonBody))
	req.Header.Set("Content-Type", "application/json")
	w := httptest.NewRecorder()

	// Execute request
	router.ServeHTTP(w, req)

	// Assertions
	assert.Equal(t, http.StatusTooManyRequests, w.Code)

	var response GenerateCodeResponse
	err := json.Unmarshal(w.Body.Bytes(), &response)
	assert.NoError(t, err)

	assert.False(t, response.Success)
	assert.NotNil(t, response.Error)
	assert.Equal(t, ai.ErrorCodeRateLimitExceeded, response.Error.Code)

	mockFactory.AssertExpectations(t)
	mockProvider.AssertExpectations(t)
}

func TestAIHandler_ExplainCode_Success(t *testing.T) {
	handler, mockFactory := setupTestHandler()

	// Setup mock provider
	mockProvider := &MockAIProvider{}
	mockProvider.On("GetID").Return("test-provider")
	mockProvider.On("IsAvailable", mock.Anything).Return(true)
	mockProvider.On("ExplainCode", mock.Anything, mock.Anything).Return(&ai.CodeExplanationResponse{
		Explanation: "This is a VHDL entity declaration",
		Model:       "test-model",
		Provider:    "test-provider",
		GeneratedAt: time.Now(),
	}, nil)

	mockFactory.On("GetProviderByModel", "test-model").Return(mockProvider, nil)

	// Create test request
	reqBody := ExplainCodeRequest{
		Code:  "entity test is port(clk : in std_logic); end entity;",
		Model: "test-model",
	}
	jsonBody, _ := json.Marshal(reqBody)

	// Create test router and request
	router := gin.New()
	router.POST("/explain", handler.ExplainCode)

	req, _ := http.NewRequest("POST", "/explain", bytes.NewBuffer(jsonBody))
	req.Header.Set("Content-Type", "application/json")
	w := httptest.NewRecorder()

	// Execute request
	router.ServeHTTP(w, req)

	// Assertions
	assert.Equal(t, http.StatusOK, w.Code)

	var response ExplainCodeResponse
	err := json.Unmarshal(w.Body.Bytes(), &response)
	assert.NoError(t, err)

	assert.True(t, response.Success)
	assert.NotNil(t, response.Data)
	assert.Equal(t, "This is a VHDL entity declaration", response.Data.Explanation)
	assert.Equal(t, "test-model", response.Data.Model)
	assert.Equal(t, "test-provider", response.Data.Provider)

	mockFactory.AssertExpectations(t)
	mockProvider.AssertExpectations(t)
}

func TestAIHandler_ModifyCode_Success(t *testing.T) {
	handler, mockFactory := setupTestHandler()

	// Setup mock provider
	mockProvider := &MockAIProvider{}
	mockProvider.On("GetID").Return("test-provider")
	mockProvider.On("IsAvailable", mock.Anything).Return(true)
	mockProvider.On("ModifyCode", mock.Anything, mock.Anything).Return(&ai.CodeModificationResponse{
		ModifiedCode: "entity test is port(clk : in std_logic; reset : in std_logic); end entity;",
		Changes:      []string{"Added reset signal"},
		Model:        "test-model",
		Provider:     "test-provider",
		GeneratedAt:  time.Now(),
	}, nil)

	mockFactory.On("GetProviderByModel", "test-model").Return(mockProvider, nil)

	// Create test request
	reqBody := ModifyCodeRequest{
		OriginalCode:       "entity test is port(clk : in std_logic); end entity;",
		ModificationPrompt: "Add a reset signal",
		Model:              "test-model",
	}
	jsonBody, _ := json.Marshal(reqBody)

	// Create test router and request
	router := gin.New()
	router.POST("/modify", handler.ModifyCode)

	req, _ := http.NewRequest("POST", "/modify", bytes.NewBuffer(jsonBody))
	req.Header.Set("Content-Type", "application/json")
	w := httptest.NewRecorder()

	// Execute request
	router.ServeHTTP(w, req)

	// Assertions
	assert.Equal(t, http.StatusOK, w.Code)

	var response ModifyCodeResponse
	err := json.Unmarshal(w.Body.Bytes(), &response)
	assert.NoError(t, err)

	assert.True(t, response.Success)
	assert.NotNil(t, response.Data)
	assert.Contains(t, response.Data.ModifiedCode, "reset")
	assert.Equal(t, []string{"Added reset signal"}, response.Data.Changes)
	assert.Equal(t, "test-model", response.Data.Model)
	assert.Equal(t, "test-provider", response.Data.Provider)

	mockFactory.AssertExpectations(t)
	mockProvider.AssertExpectations(t)
}

func TestAIHandler_GetModels_Success(t *testing.T) {
	handler, mockFactory := setupTestHandler()

	// Setup mock data
	mockModels := []ai.Model{
		{
			ID:           "test-model-1",
			Name:         "Test Model 1",
			Description:  "A test model",
			Provider:     "test-provider",
			Capabilities: []string{"generation", "explanation"},
		},
		{
			ID:           "test-model-2",
			Name:         "Test Model 2",
			Description:  "Another test model",
			Provider:     "test-provider",
			Capabilities: []string{"generation", "modification"},
		},
	}

	mockProvider := &MockAIProvider{}
	mockProvider.On("GetName").Return("Test Provider")
	mockProvider.On("IsAvailable", mock.Anything).Return(true)

	mockProviders := map[string]ai.AIProvider{
		"test-provider": mockProvider,
	}

	mockHealth := map[string]*ai.ProviderHealth{
		"test-provider": {
			IsHealthy:   true,
			Status:      "healthy",
			LastChecked: time.Now(),
		},
	}

	mockFactory.On("GetAvailableModels").Return(mockModels)
	mockFactory.On("GetProviderHealth").Return(mockHealth)
	mockFactory.On("GetAllProviders").Return(mockProviders)
	mockFactory.On("GetProvider", "test-provider").Return(mockProvider, nil)

	// Create test router and request
	router := gin.New()
	router.GET("/models", handler.GetModels)

	req, _ := http.NewRequest("GET", "/models", nil)
	w := httptest.NewRecorder()

	// Execute request
	router.ServeHTTP(w, req)

	// Assertions
	assert.Equal(t, http.StatusOK, w.Code)

	var response ModelsResponse
	err := json.Unmarshal(w.Body.Bytes(), &response)
	assert.NoError(t, err)

	assert.True(t, response.Success)
	assert.NotNil(t, response.Data)
	assert.Equal(t, 2, len(response.Data.Models))
	assert.Equal(t, 1, len(response.Data.Providers))

	// Check model data
	assert.Equal(t, "test-model-1", response.Data.Models[0].ID)
	assert.Equal(t, "Test Model 1", response.Data.Models[0].Name)
	assert.True(t, response.Data.Models[0].IsAvailable)

	// Check provider data
	providerInfo := response.Data.Providers["test-provider"]
	assert.Equal(t, "test-provider", providerInfo.ID)
	assert.Equal(t, "Test Provider", providerInfo.Name)
	assert.True(t, providerInfo.IsHealthy)
	assert.Equal(t, 2, providerInfo.ModelCount)

	mockFactory.AssertExpectations(t)
	mockProvider.AssertExpectations(t)
}

func TestAIHandler_GetProviderHealth_Success(t *testing.T) {
	handler, mockFactory := setupTestHandler()

	mockHealth := map[string]*ai.ProviderHealth{
		"test-provider": {
			IsHealthy:   true,
			Status:      "healthy",
			LastChecked: time.Now(),
		},
	}

	mockFactory.On("GetProviderHealth").Return(mockHealth)

	// Create test router and request
	router := gin.New()
	router.GET("/health", handler.GetProviderHealth)

	req, _ := http.NewRequest("GET", "/health", nil)
	w := httptest.NewRecorder()

	// Execute request
	router.ServeHTTP(w, req)

	// Assertions
	assert.Equal(t, http.StatusOK, w.Code)

	var response AIHealthResponse
	err := json.Unmarshal(w.Body.Bytes(), &response)
	assert.NoError(t, err)

	assert.True(t, response.Success)
	assert.NotNil(t, response.Data)
	assert.Equal(t, 1, len(response.Data))

	health := response.Data["test-provider"]
	assert.True(t, health.IsHealthy)
	assert.Equal(t, "healthy", health.Status)

	mockFactory.AssertExpectations(t)
}

func TestAIHandler_GetConfig_Success(t *testing.T) {
	handler, mockFactory := setupTestHandler()

	mockProvider := &MockAIProvider{}
	mockProviders := map[string]ai.AIProvider{
		"test-provider": mockProvider,
	}

	mockFactory.On("GetAllProviders").Return(mockProviders)

	// Create test router and request
	router := gin.New()
	router.GET("/config", handler.GetConfig)

	req, _ := http.NewRequest("GET", "/config", nil)
	w := httptest.NewRecorder()

	// Execute request
	router.ServeHTTP(w, req)

	// Assertions
	assert.Equal(t, http.StatusOK, w.Code)

	var response ConfigResponse
	err := json.Unmarshal(w.Body.Bytes(), &response)
	assert.NoError(t, err)

	assert.True(t, response.Success)
	assert.NotNil(t, response.Data)

	// Check config structure
	config := response.Data.(map[string]interface{})
	assert.Contains(t, config, "available_providers")
	assert.Contains(t, config, "default_timeouts")
	assert.Contains(t, config, "limits")

	providers := config["available_providers"].([]interface{})
	assert.Equal(t, 1, len(providers))
	assert.Equal(t, "test-provider", providers[0])

	mockFactory.AssertExpectations(t)
}

func TestAIHandler_isValidVHDL(t *testing.T) {
	handler, _ := setupTestHandler()

	tests := []struct {
		name     string
		code     string
		expected bool
	}{
		{
			name:     "Valid VHDL entity",
			code:     "entity test is port(clk : in std_logic); end entity;",
			expected: true,
		},
		{
			name:     "Empty code",
			code:     "",
			expected: false,
		},
		{
			name:     "Too short",
			code:     "short",
			expected: false,
		},
		{
			name:     "Comment only",
			code:     "-- This is a comment",
			expected: false,
		},
		{
			name:     "Valid architecture",
			code:     "architecture behavioral of test is begin end architecture;",
			expected: true,
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			result := handler.isValidVHDL(tt.code)
			assert.Equal(t, tt.expected, result)
		})
	}
}
