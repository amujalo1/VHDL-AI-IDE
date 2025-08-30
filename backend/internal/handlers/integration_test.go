package handlers

import (
	"bytes"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/sirupsen/logrus"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/suite"

	"vhdl-ai-ide-backend/internal/config"
	"vhdl-ai-ide-backend/internal/middleware"
	"vhdl-ai-ide-backend/pkg/ai"
)

// IntegrationTestSuite contains integration tests for the API
type IntegrationTestSuite struct {
	suite.Suite
	router  *gin.Engine
	factory *ai.ProviderFactory
	logger  *logrus.Logger
}

// SetupSuite runs once before all tests in the suite
func (suite *IntegrationTestSuite) SetupSuite() {
	gin.SetMode(gin.TestMode)

	// Setup logger
	suite.logger = logrus.New()
	suite.logger.SetLevel(logrus.ErrorLevel)

	// Setup test configuration
	cfg := &config.Config{
		AI: config.AIConfig{
			Groq: config.AIProviderConfig{
				APIKey:  "test-groq-key",
				Enabled: true,
			},
			Claude: config.AIProviderConfig{
				APIKey:  "test-claude-key",
				Enabled: true,
			},
			OpenAI: config.AIProviderConfig{
				APIKey:  "test-openai-key",
				Enabled: true,
			},
			Grok: config.AIProviderConfig{
				APIKey:  "test-grok-key",
				Enabled: true,
			},
		},
		Server: config.ServerConfig{
			Port:         8080,
			ReadTimeout:  30 * time.Second,
			WriteTimeout: 30 * time.Second,
		},
		Security: config.SecurityConfig{
			RateLimit: config.RateLimitConfig{
				RequestsPerMinute: 60,
				BurstSize:         10,
			},
		},
	}

	// Create provider factory
	suite.factory = ai.NewProviderFactory(cfg, suite.logger)

	// Setup router with middleware
	suite.router = gin.New()

	// Add middleware
	suite.router.Use(middleware.Logger(suite.logger))
	suite.router.Use(middleware.Recovery(suite.logger))
	suite.router.Use(middleware.CORS())
	suite.router.Use(middleware.Security())
	suite.router.Use(middleware.RateLimit(cfg.Security.RateLimit))

	// Setup handlers
	healthHandler := NewHealthHandler(suite.logger)
	aiHandler := NewAIHandler(suite.factory, suite.logger)

	// Health endpoints
	suite.router.GET("/health", healthHandler.Health)
	suite.router.GET("/health/ready", healthHandler.Ready)
	suite.router.GET("/health/live", healthHandler.Live)
	suite.router.GET("/status", healthHandler.Status)

	// API v1 routes
	v1 := suite.router.Group("/api/v1")
	{
		v1.POST("/generate", aiHandler.GenerateCode)
		v1.POST("/explain", aiHandler.ExplainCode)
		v1.POST("/modify", aiHandler.ModifyCode)
		v1.GET("/models", aiHandler.GetModels)
		v1.GET("/health", aiHandler.GetProviderHealth)
		v1.GET("/config", aiHandler.GetConfig)
	}
}

// TearDownSuite runs once after all tests in the suite
func (suite *IntegrationTestSuite) TearDownSuite() {
	if suite.factory != nil {
		suite.factory.Stop()
	}
}

// TestHealthEndpoints tests all health-related endpoints
func (suite *IntegrationTestSuite) TestHealthEndpoints() {
	tests := []struct {
		name           string
		endpoint       string
		expectedStatus int
		checkFields    []string
	}{
		{
			name:           "Health endpoint",
			endpoint:       "/health",
			expectedStatus: http.StatusOK,
			checkFields:    []string{"success", "status", "uptime", "version"},
		},
		{
			name:           "Ready endpoint",
			endpoint:       "/health/ready",
			expectedStatus: http.StatusOK,
			checkFields:    []string{"success", "status", "timestamp"},
		},
		{
			name:           "Live endpoint",
			endpoint:       "/health/live",
			expectedStatus: http.StatusOK,
			checkFields:    []string{"success", "status", "timestamp"},
		},
		{
			name:           "Status endpoint",
			endpoint:       "/status",
			expectedStatus: http.StatusOK,
			checkFields:    []string{"success", "status", "uptime", "version", "system"},
		},
	}

	for _, tt := range tests {
		suite.Run(tt.name, func() {
			req, _ := http.NewRequest("GET", tt.endpoint, nil)
			w := httptest.NewRecorder()

			suite.router.ServeHTTP(w, req)

			assert.Equal(suite.T(), tt.expectedStatus, w.Code)

			var response map[string]interface{}
			err := json.Unmarshal(w.Body.Bytes(), &response)
			assert.NoError(suite.T(), err)

			// Check required fields
			for _, field := range tt.checkFields {
				assert.Contains(suite.T(), response, field, "Response should contain field: %s", field)
			}

			// Check success field
			if success, ok := response["success"]; ok {
				assert.True(suite.T(), success.(bool), "Success should be true")
			}
		})
	}
}

// TestAPIEndpoints tests all API v1 endpoints
func (suite *IntegrationTestSuite) TestAPIEndpoints() {
	// Test GET endpoints first
	suite.Run("Get Models", func() {
		req, _ := http.NewRequest("GET", "/api/v1/models", nil)
		w := httptest.NewRecorder()

		suite.router.ServeHTTP(w, req)

		assert.Equal(suite.T(), http.StatusOK, w.Code)

		var response ModelsResponse
		err := json.Unmarshal(w.Body.Bytes(), &response)
		assert.NoError(suite.T(), err)
		assert.True(suite.T(), response.Success)
		assert.NotNil(suite.T(), response.Data)
		assert.Greater(suite.T(), len(response.Data.Models), 0)
	})

	suite.Run("Get Provider Health", func() {
		req, _ := http.NewRequest("GET", "/api/v1/health", nil)
		w := httptest.NewRecorder()

		suite.router.ServeHTTP(w, req)

		assert.Equal(suite.T(), http.StatusOK, w.Code)

		var response AIHealthResponse
		err := json.Unmarshal(w.Body.Bytes(), &response)
		assert.NoError(suite.T(), err)
		assert.True(suite.T(), response.Success)
		assert.NotNil(suite.T(), response.Data)
	})

	suite.Run("Get Config", func() {
		req, _ := http.NewRequest("GET", "/api/v1/config", nil)
		w := httptest.NewRecorder()

		suite.router.ServeHTTP(w, req)

		assert.Equal(suite.T(), http.StatusOK, w.Code)

		var response ConfigResponse
		err := json.Unmarshal(w.Body.Bytes(), &response)
		assert.NoError(suite.T(), err)
		assert.True(suite.T(), response.Success)
		assert.NotNil(suite.T(), response.Data)
	})
}

// TestCodeGenerationWorkflow tests the complete code generation workflow
func (suite *IntegrationTestSuite) TestCodeGenerationWorkflow() {
	// Note: This test will fail with real API calls since we're using test keys
	// In a real integration test, you'd use actual API keys or mock the HTTP calls

	suite.Run("Generate Code - Invalid Request", func() {
		// Test with invalid request body
		reqBody := map[string]interface{}{
			"prompt": "short", // Too short
			"model":  "invalid-model",
		}
		jsonBody, _ := json.Marshal(reqBody)

		req, _ := http.NewRequest("POST", "/api/v1/generate", bytes.NewBuffer(jsonBody))
		req.Header.Set("Content-Type", "application/json")
		w := httptest.NewRecorder()

		suite.router.ServeHTTP(w, req)

		assert.Equal(suite.T(), http.StatusBadRequest, w.Code)

		var response GenerateCodeResponse
		err := json.Unmarshal(w.Body.Bytes(), &response)
		assert.NoError(suite.T(), err)
		assert.False(suite.T(), response.Success)
		assert.NotNil(suite.T(), response.Error)
	})

	suite.Run("Generate Code - Model Not Found", func() {
		reqBody := GenerateCodeRequest{
			Prompt: "Create a simple VHDL counter with clock and reset signals",
			Model:  "non-existent-model",
		}
		jsonBody, _ := json.Marshal(reqBody)

		req, _ := http.NewRequest("POST", "/api/v1/generate", bytes.NewBuffer(jsonBody))
		req.Header.Set("Content-Type", "application/json")
		w := httptest.NewRecorder()

		suite.router.ServeHTTP(w, req)

		assert.Equal(suite.T(), http.StatusBadRequest, w.Code)

		var response GenerateCodeResponse
		err := json.Unmarshal(w.Body.Bytes(), &response)
		assert.NoError(suite.T(), err)
		assert.False(suite.T(), response.Success)
		assert.NotNil(suite.T(), response.Error)
		assert.Equal(suite.T(), "MODEL_NOT_FOUND", response.Error.Code)
	})
}

// TestCodeExplanationWorkflow tests the complete code explanation workflow
func (suite *IntegrationTestSuite) TestCodeExplanationWorkflow() {
	suite.Run("Explain Code - Invalid VHDL", func() {
		reqBody := ExplainCodeRequest{
			Code:  "console.log('not vhdl');", // Not VHDL code
			Model: "gpt-4",
		}
		jsonBody, _ := json.Marshal(reqBody)

		req, _ := http.NewRequest("POST", "/api/v1/explain", bytes.NewBuffer(jsonBody))
		req.Header.Set("Content-Type", "application/json")
		w := httptest.NewRecorder()

		suite.router.ServeHTTP(w, req)

		assert.Equal(suite.T(), http.StatusBadRequest, w.Code)

		var response ExplainCodeResponse
		err := json.Unmarshal(w.Body.Bytes(), &response)
		assert.NoError(suite.T(), err)
		assert.False(suite.T(), response.Success)
		assert.NotNil(suite.T(), response.Error)
		assert.Equal(suite.T(), "VALIDATION_ERROR", response.Error.Code)
	})

	suite.Run("Explain Code - Empty Code", func() {
		reqBody := ExplainCodeRequest{
			Code:  "", // Empty code
			Model: "gpt-4",
		}
		jsonBody, _ := json.Marshal(reqBody)

		req, _ := http.NewRequest("POST", "/api/v1/explain", bytes.NewBuffer(jsonBody))
		req.Header.Set("Content-Type", "application/json")
		w := httptest.NewRecorder()

		suite.router.ServeHTTP(w, req)

		assert.Equal(suite.T(), http.StatusBadRequest, w.Code)

		var response ExplainCodeResponse
		err := json.Unmarshal(w.Body.Bytes(), &response)
		assert.NoError(suite.T(), err)
		assert.False(suite.T(), response.Success)
		assert.NotNil(suite.T(), response.Error)
	})
}

// TestCodeModificationWorkflow tests the complete code modification workflow
func (suite *IntegrationTestSuite) TestCodeModificationWorkflow() {
	suite.Run("Modify Code - Invalid Original Code", func() {
		reqBody := ModifyCodeRequest{
			OriginalCode:       "invalid code",
			ModificationPrompt: "Add a reset signal",
			Model:              "gpt-4",
		}
		jsonBody, _ := json.Marshal(reqBody)

		req, _ := http.NewRequest("POST", "/api/v1/modify", bytes.NewBuffer(jsonBody))
		req.Header.Set("Content-Type", "application/json")
		w := httptest.NewRecorder()

		suite.router.ServeHTTP(w, req)

		assert.Equal(suite.T(), http.StatusBadRequest, w.Code)

		var response ModifyCodeResponse
		err := json.Unmarshal(w.Body.Bytes(), &response)
		assert.NoError(suite.T(), err)
		assert.False(suite.T(), response.Success)
		assert.NotNil(suite.T(), response.Error)
		assert.Equal(suite.T(), "VALIDATION_ERROR", response.Error.Code)
	})

	suite.Run("Modify Code - Short Modification Prompt", func() {
		reqBody := ModifyCodeRequest{
			OriginalCode:       "entity test is port(clk : in std_logic); end entity;",
			ModificationPrompt: "add", // Too short
			Model:              "gpt-4",
		}
		jsonBody, _ := json.Marshal(reqBody)

		req, _ := http.NewRequest("POST", "/api/v1/modify", bytes.NewBuffer(jsonBody))
		req.Header.Set("Content-Type", "application/json")
		w := httptest.NewRecorder()

		suite.router.ServeHTTP(w, req)

		assert.Equal(suite.T(), http.StatusBadRequest, w.Code)

		var response ModifyCodeResponse
		err := json.Unmarshal(w.Body.Bytes(), &response)
		assert.NoError(suite.T(), err)
		assert.False(suite.T(), response.Success)
		assert.NotNil(suite.T(), response.Error)
		assert.Equal(suite.T(), "VALIDATION_ERROR", response.Error.Code)
	})
}

// TestMiddleware tests that middleware is working correctly
func (suite *IntegrationTestSuite) TestMiddleware() {
	suite.Run("CORS Headers", func() {
		req, _ := http.NewRequest("OPTIONS", "/api/v1/models", nil)
		req.Header.Set("Origin", "http://localhost:3000")
		w := httptest.NewRecorder()

		suite.router.ServeHTTP(w, req)

		// Check CORS headers
		assert.Contains(suite.T(), w.Header().Get("Access-Control-Allow-Origin"), "*")
		assert.Contains(suite.T(), w.Header().Get("Access-Control-Allow-Methods"), "GET")
		assert.Contains(suite.T(), w.Header().Get("Access-Control-Allow-Methods"), "POST")
	})

	suite.Run("Security Headers", func() {
		req, _ := http.NewRequest("GET", "/health", nil)
		w := httptest.NewRecorder()

		suite.router.ServeHTTP(w, req)

		// Check security headers
		assert.NotEmpty(suite.T(), w.Header().Get("X-Content-Type-Options"))
		assert.NotEmpty(suite.T(), w.Header().Get("X-Frame-Options"))
		assert.NotEmpty(suite.T(), w.Header().Get("X-XSS-Protection"))
	})

	suite.Run("Rate Limiting", func() {
		// Make multiple requests quickly to test rate limiting
		endpoint := "/health"

		// Make requests up to the limit
		for i := 0; i < 10; i++ {
			req, _ := http.NewRequest("GET", endpoint, nil)
			w := httptest.NewRecorder()
			suite.router.ServeHTTP(w, req)

			// First requests should succeed
			assert.Equal(suite.T(), http.StatusOK, w.Code)
		}

		// Additional requests might be rate limited depending on the configuration
		// This is a basic test - in practice you'd need to configure lower limits for testing
	})
}

// TestErrorHandling tests error handling across the API
func (suite *IntegrationTestSuite) TestErrorHandling() {
	suite.Run("Invalid JSON", func() {
		req, _ := http.NewRequest("POST", "/api/v1/generate", bytes.NewBuffer([]byte("invalid json")))
		req.Header.Set("Content-Type", "application/json")
		w := httptest.NewRecorder()

		suite.router.ServeHTTP(w, req)

		assert.Equal(suite.T(), http.StatusBadRequest, w.Code)

		var response GenerateCodeResponse
		err := json.Unmarshal(w.Body.Bytes(), &response)
		assert.NoError(suite.T(), err)
		assert.False(suite.T(), response.Success)
		assert.NotNil(suite.T(), response.Error)
		assert.Equal(suite.T(), "INVALID_REQUEST", response.Error.Code)
	})

	suite.Run("Missing Content-Type", func() {
		reqBody := GenerateCodeRequest{
			Prompt: "Create a simple VHDL counter",
			Model:  "gpt-4",
		}
		jsonBody, _ := json.Marshal(reqBody)

		req, _ := http.NewRequest("POST", "/api/v1/generate", bytes.NewBuffer(jsonBody))
		// Don't set Content-Type header
		w := httptest.NewRecorder()

		suite.router.ServeHTTP(w, req)

		// Should still work as Gin is flexible with content type detection
		// But the response might be different
		assert.NotEqual(suite.T(), http.StatusInternalServerError, w.Code)
	})

	suite.Run("Method Not Allowed", func() {
		req, _ := http.NewRequest("DELETE", "/api/v1/models", nil)
		w := httptest.NewRecorder()

		suite.router.ServeHTTP(w, req)

		assert.Equal(suite.T(), http.StatusMethodNotAllowed, w.Code)
	})

	suite.Run("Not Found", func() {
		req, _ := http.NewRequest("GET", "/api/v1/nonexistent", nil)
		w := httptest.NewRecorder()

		suite.router.ServeHTTP(w, req)

		assert.Equal(suite.T(), http.StatusNotFound, w.Code)
	})
}

// TestConcurrentRequests tests handling of concurrent requests
func (suite *IntegrationTestSuite) TestConcurrentRequests() {
	suite.Run("Concurrent Health Checks", func() {
		const numRequests = 10
		results := make(chan int, numRequests)

		// Launch concurrent requests
		for i := 0; i < numRequests; i++ {
			go func() {
				req, _ := http.NewRequest("GET", "/health", nil)
				w := httptest.NewRecorder()
				suite.router.ServeHTTP(w, req)
				results <- w.Code
			}()
		}

		// Collect results
		for i := 0; i < numRequests; i++ {
			statusCode := <-results
			assert.Equal(suite.T(), http.StatusOK, statusCode)
		}
	})

	suite.Run("Concurrent Model Requests", func() {
		const numRequests = 5
		results := make(chan int, numRequests)

		// Launch concurrent requests
		for i := 0; i < numRequests; i++ {
			go func() {
				req, _ := http.NewRequest("GET", "/api/v1/models", nil)
				w := httptest.NewRecorder()
				suite.router.ServeHTTP(w, req)
				results <- w.Code
			}()
		}

		// Collect results
		for i := 0; i < numRequests; i++ {
			statusCode := <-results
			assert.Equal(suite.T(), http.StatusOK, statusCode)
		}
	})
}

// TestRequestValidation tests comprehensive request validation
func (suite *IntegrationTestSuite) TestRequestValidation() {
	suite.Run("XSS Prevention", func() {
		reqBody := GenerateCodeRequest{
			Prompt: "Create a counter <script>alert('xss')</script>",
			Model:  "gpt-4",
		}
		jsonBody, _ := json.Marshal(reqBody)

		req, _ := http.NewRequest("POST", "/api/v1/generate", bytes.NewBuffer(jsonBody))
		req.Header.Set("Content-Type", "application/json")
		w := httptest.NewRecorder()

		suite.router.ServeHTTP(w, req)

		// Should be sanitized and processed or rejected
		assert.NotEqual(suite.T(), http.StatusInternalServerError, w.Code)
	})

	suite.Run("SQL Injection Prevention", func() {
		reqBody := GenerateCodeRequest{
			Prompt: "Create a counter'; DROP TABLE users; --",
			Model:  "gpt-4",
		}
		jsonBody, _ := json.Marshal(reqBody)

		req, _ := http.NewRequest("POST", "/api/v1/generate", bytes.NewBuffer(jsonBody))
		req.Header.Set("Content-Type", "application/json")
		w := httptest.NewRecorder()

		suite.router.ServeHTTP(w, req)

		// Should be rejected due to SQL injection patterns
		assert.Equal(suite.T(), http.StatusBadRequest, w.Code)

		var response GenerateCodeResponse
		err := json.Unmarshal(w.Body.Bytes(), &response)
		assert.NoError(suite.T(), err)
		assert.False(suite.T(), response.Success)
		assert.Equal(suite.T(), "VALIDATION_ERROR", response.Error.Code)
	})

	suite.Run("Large Request Handling", func() {
		// Create a very large prompt
		largePrompt := string(make([]byte, 10000)) // 10KB of data
		for i := range largePrompt {
			largePrompt = largePrompt[:i] + "a" + largePrompt[i+1:]
		}

		reqBody := GenerateCodeRequest{
			Prompt: largePrompt,
			Model:  "gpt-4",
		}
		jsonBody, _ := json.Marshal(reqBody)

		req, _ := http.NewRequest("POST", "/api/v1/generate", bytes.NewBuffer(jsonBody))
		req.Header.Set("Content-Type", "application/json")
		w := httptest.NewRecorder()

		suite.router.ServeHTTP(w, req)

		// Should be rejected due to size limits
		assert.Equal(suite.T(), http.StatusBadRequest, w.Code)

		var response GenerateCodeResponse
		err := json.Unmarshal(w.Body.Bytes(), &response)
		assert.NoError(suite.T(), err)
		assert.False(suite.T(), response.Success)
		assert.Equal(suite.T(), "VALIDATION_ERROR", response.Error.Code)
	})
}

// Run the integration test suite
func TestIntegrationSuite(t *testing.T) {
	suite.Run(t, new(IntegrationTestSuite))
}
