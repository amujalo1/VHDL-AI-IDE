package middleware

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

	"vhdl-ai-ide-backend/internal/config"
)

func TestLogger(t *testing.T) {
	gin.SetMode(gin.TestMode)

	// Create a buffer to capture log output
	var buf bytes.Buffer
	logger := logrus.New()
	logger.SetOutput(&buf)
	logger.SetLevel(logrus.InfoLevel)

	// Create router with logger middleware
	router := gin.New()
	router.Use(Logger(logger))
	router.GET("/test", func(c *gin.Context) {
		c.JSON(http.StatusOK, gin.H{"message": "test"})
	})

	// Make request
	req, _ := http.NewRequest("GET", "/test", nil)
	w := httptest.NewRecorder()
	router.ServeHTTP(w, req)

	// Assertions
	assert.Equal(t, http.StatusOK, w.Code)

	// Check that log was written
	logOutput := buf.String()
	assert.Contains(t, logOutput, "GET")
	assert.Contains(t, logOutput, "/test")
	assert.Contains(t, logOutput, "200")
}

func TestRecovery(t *testing.T) {
	gin.SetMode(gin.TestMode)

	logger := logrus.New()
	logger.SetLevel(logrus.ErrorLevel)

	// Create router with recovery middleware
	router := gin.New()
	router.Use(Recovery(logger))
	router.GET("/panic", func(c *gin.Context) {
		panic("test panic")
	})

	// Make request that will panic
	req, _ := http.NewRequest("GET", "/panic", nil)
	w := httptest.NewRecorder()
	router.ServeHTTP(w, req)

	// Should recover and return 500
	assert.Equal(t, http.StatusInternalServerError, w.Code)

	var response map[string]interface{}
	err := json.Unmarshal(w.Body.Bytes(), &response)
	assert.NoError(t, err)
	assert.False(t, response["success"].(bool))
	assert.Equal(t, "INTERNAL_ERROR", response["error"].(map[string]interface{})["code"])
}

func TestCORS(t *testing.T) {
	gin.SetMode(gin.TestMode)

	// Create router with CORS middleware
	router := gin.New()
	router.Use(CORS())
	router.GET("/test", func(c *gin.Context) {
		c.JSON(http.StatusOK, gin.H{"message": "test"})
	})
	router.OPTIONS("/test", func(c *gin.Context) {
		c.Status(http.StatusOK)
	})

	t.Run("GET request with CORS headers", func(t *testing.T) {
		req, _ := http.NewRequest("GET", "/test", nil)
		req.Header.Set("Origin", "http://localhost:3000")
		w := httptest.NewRecorder()
		router.ServeHTTP(w, req)

		assert.Equal(t, http.StatusOK, w.Code)
		assert.Equal(t, "*", w.Header().Get("Access-Control-Allow-Origin"))
		assert.Contains(t, w.Header().Get("Access-Control-Allow-Methods"), "GET")
		assert.Contains(t, w.Header().Get("Access-Control-Allow-Headers"), "Content-Type")
	})

	t.Run("OPTIONS preflight request", func(t *testing.T) {
		req, _ := http.NewRequest("OPTIONS", "/test", nil)
		req.Header.Set("Origin", "http://localhost:3000")
		req.Header.Set("Access-Control-Request-Method", "POST")
		req.Header.Set("Access-Control-Request-Headers", "Content-Type")
		w := httptest.NewRecorder()
		router.ServeHTTP(w, req)

		assert.Equal(t, http.StatusOK, w.Code)
		assert.Equal(t, "*", w.Header().Get("Access-Control-Allow-Origin"))
		assert.Contains(t, w.Header().Get("Access-Control-Allow-Methods"), "POST")
		assert.Contains(t, w.Header().Get("Access-Control-Allow-Headers"), "Content-Type")
	})
}

func TestSecurity(t *testing.T) {
	gin.SetMode(gin.TestMode)

	// Create router with security middleware
	router := gin.New()
	router.Use(Security())
	router.GET("/test", func(c *gin.Context) {
		c.JSON(http.StatusOK, gin.H{"message": "test"})
	})

	// Make request
	req, _ := http.NewRequest("GET", "/test", nil)
	w := httptest.NewRecorder()
	router.ServeHTTP(w, req)

	// Check security headers
	assert.Equal(t, http.StatusOK, w.Code)
	assert.Equal(t, "nosniff", w.Header().Get("X-Content-Type-Options"))
	assert.Equal(t, "DENY", w.Header().Get("X-Frame-Options"))
	assert.Equal(t, "1; mode=block", w.Header().Get("X-XSS-Protection"))
	assert.Equal(t, "no-referrer", w.Header().Get("Referrer-Policy"))
	assert.Contains(t, w.Header().Get("Content-Security-Policy"), "default-src 'self'")
}

func TestRateLimit(t *testing.T) {
	gin.SetMode(gin.TestMode)

	// Create rate limit config for testing
	rateLimitConfig := config.RateLimitConfig{
		RequestsPerMinute: 2, // Very low limit for testing
		BurstSize:         1,
	}

	// Create router with rate limit middleware
	router := gin.New()
	router.Use(RateLimit(rateLimitConfig))
	router.GET("/test", func(c *gin.Context) {
		c.JSON(http.StatusOK, gin.H{"message": "test"})
	})

	t.Run("Requests within limit", func(t *testing.T) {
		// First request should succeed
		req, _ := http.NewRequest("GET", "/test", nil)
		req.RemoteAddr = "127.0.0.1:12345"
		w := httptest.NewRecorder()
		router.ServeHTTP(w, req)

		assert.Equal(t, http.StatusOK, w.Code)
	})

	t.Run("Requests exceeding limit", func(t *testing.T) {
		// Make multiple requests quickly from same IP
		for i := 0; i < 5; i++ {
			req, _ := http.NewRequest("GET", "/test", nil)
			req.RemoteAddr = "127.0.0.2:12345" // Different IP for this test
			w := httptest.NewRecorder()
			router.ServeHTTP(w, req)

			if i < 2 {
				// First few requests should succeed
				assert.Equal(t, http.StatusOK, w.Code)
			} else {
				// Later requests should be rate limited
				assert.Equal(t, http.StatusTooManyRequests, w.Code)

				var response map[string]interface{}
				err := json.Unmarshal(w.Body.Bytes(), &response)
				assert.NoError(t, err)
				assert.False(t, response["success"].(bool))
				assert.Equal(t, "RATE_LIMIT_EXCEEDED", response["error"].(map[string]interface{})["code"])
				break // Exit early once we hit rate limit
			}
		}
	})
}

func TestRequestID(t *testing.T) {
	gin.SetMode(gin.TestMode)

	// Create router with request ID middleware
	router := gin.New()
	router.Use(RequestID())
	router.GET("/test", func(c *gin.Context) {
		requestID := c.GetString("request_id")
		c.JSON(http.StatusOK, gin.H{"request_id": requestID})
	})

	// Make request
	req, _ := http.NewRequest("GET", "/test", nil)
	w := httptest.NewRecorder()
	router.ServeHTTP(w, req)

	// Check that request ID was set
	assert.Equal(t, http.StatusOK, w.Code)
	assert.NotEmpty(t, w.Header().Get("X-Request-ID"))

	var response map[string]interface{}
	err := json.Unmarshal(w.Body.Bytes(), &response)
	assert.NoError(t, err)
	assert.NotEmpty(t, response["request_id"])

	// Request ID in header should match the one in context
	assert.Equal(t, w.Header().Get("X-Request-ID"), response["request_id"])
}

func TestRequestID_ExistingHeader(t *testing.T) {
	gin.SetMode(gin.TestMode)

	// Create router with request ID middleware
	router := gin.New()
	router.Use(RequestID())
	router.GET("/test", func(c *gin.Context) {
		requestID := c.GetString("request_id")
		c.JSON(http.StatusOK, gin.H{"request_id": requestID})
	})

	// Make request with existing X-Request-ID header
	req, _ := http.NewRequest("GET", "/test", nil)
	req.Header.Set("X-Request-ID", "existing-request-id")
	w := httptest.NewRecorder()
	router.ServeHTTP(w, req)

	// Should use existing request ID
	assert.Equal(t, http.StatusOK, w.Code)
	assert.Equal(t, "existing-request-id", w.Header().Get("X-Request-ID"))

	var response map[string]interface{}
	err := json.Unmarshal(w.Body.Bytes(), &response)
	assert.NoError(t, err)
	assert.Equal(t, "existing-request-id", response["request_id"])
}

func TestTimeout(t *testing.T) {
	gin.SetMode(gin.TestMode)

	// Create router with timeout middleware
	router := gin.New()
	router.Use(Timeout(100 * time.Millisecond)) // Very short timeout for testing
	router.GET("/slow", func(c *gin.Context) {
		time.Sleep(200 * time.Millisecond) // Longer than timeout
		c.JSON(http.StatusOK, gin.H{"message": "slow response"})
	})
	router.GET("/fast", func(c *gin.Context) {
		c.JSON(http.StatusOK, gin.H{"message": "fast response"})
	})

	t.Run("Request within timeout", func(t *testing.T) {
		req, _ := http.NewRequest("GET", "/fast", nil)
		w := httptest.NewRecorder()
		router.ServeHTTP(w, req)

		assert.Equal(t, http.StatusOK, w.Code)

		var response map[string]interface{}
		err := json.Unmarshal(w.Body.Bytes(), &response)
		assert.NoError(t, err)
		assert.Equal(t, "fast response", response["message"])
	})

	t.Run("Request exceeding timeout", func(t *testing.T) {
		req, _ := http.NewRequest("GET", "/slow", nil)
		w := httptest.NewRecorder()
		router.ServeHTTP(w, req)

		assert.Equal(t, http.StatusRequestTimeout, w.Code)

		var response map[string]interface{}
		err := json.Unmarshal(w.Body.Bytes(), &response)
		assert.NoError(t, err)
		assert.False(t, response["success"].(bool))
		assert.Equal(t, "REQUEST_TIMEOUT", response["error"].(map[string]interface{})["code"])
	})
}

func TestValidation(t *testing.T) {
	gin.SetMode(gin.TestMode)

	// Create router with validation middleware
	router := gin.New()
	router.Use(Validation())
	router.POST("/test", func(c *gin.Context) {
		c.JSON(http.StatusOK, gin.H{"message": "valid request"})
	})

	t.Run("Valid JSON request", func(t *testing.T) {
		reqBody := map[string]string{"key": "value"}
		jsonBody, _ := json.Marshal(reqBody)

		req, _ := http.NewRequest("POST", "/test", bytes.NewBuffer(jsonBody))
		req.Header.Set("Content-Type", "application/json")
		w := httptest.NewRecorder()
		router.ServeHTTP(w, req)

		assert.Equal(t, http.StatusOK, w.Code)
	})

	t.Run("Invalid JSON request", func(t *testing.T) {
		req, _ := http.NewRequest("POST", "/test", bytes.NewBuffer([]byte("invalid json")))
		req.Header.Set("Content-Type", "application/json")
		w := httptest.NewRecorder()
		router.ServeHTTP(w, req)

		// Middleware should detect invalid JSON and return error
		assert.Equal(t, http.StatusBadRequest, w.Code)

		var response map[string]interface{}
		err := json.Unmarshal(w.Body.Bytes(), &response)
		assert.NoError(t, err)
		assert.False(t, response["success"].(bool))
		assert.Equal(t, "INVALID_JSON", response["error"].(map[string]interface{})["code"])
	})

	t.Run("Large request body", func(t *testing.T) {
		// Create a large request body (over 1MB)
		largeData := make([]byte, 2*1024*1024) // 2MB
		for i := range largeData {
			largeData[i] = 'a'
		}

		req, _ := http.NewRequest("POST", "/test", bytes.NewBuffer(largeData))
		req.Header.Set("Content-Type", "application/json")
		w := httptest.NewRecorder()
		router.ServeHTTP(w, req)

		// Should reject large requests
		assert.Equal(t, http.StatusRequestEntityTooLarge, w.Code)

		var response map[string]interface{}
		err := json.Unmarshal(w.Body.Bytes(), &response)
		assert.NoError(t, err)
		assert.False(t, response["success"].(bool))
		assert.Equal(t, "REQUEST_TOO_LARGE", response["error"].(map[string]interface{})["code"])
	})
}

func TestMiddlewareChain(t *testing.T) {
	gin.SetMode(gin.TestMode)

	logger := logrus.New()
	logger.SetLevel(logrus.ErrorLevel)

	rateLimitConfig := config.RateLimitConfig{
		RequestsPerMinute: 60,
		BurstSize:         10,
	}

	// Create router with full middleware chain
	router := gin.New()
	router.Use(Logger(logger))
	router.Use(Recovery(logger))
	router.Use(RequestID())
	router.Use(CORS())
	router.Use(Security())
	router.Use(RateLimit(rateLimitConfig))
	router.Use(Validation())
	router.Use(Timeout(5 * time.Second))

	router.GET("/test", func(c *gin.Context) {
		c.JSON(http.StatusOK, gin.H{
			"message":    "success",
			"request_id": c.GetString("request_id"),
		})
	})

	// Make request through full middleware chain
	req, _ := http.NewRequest("GET", "/test", nil)
	req.Header.Set("Origin", "http://localhost:3000")
	w := httptest.NewRecorder()
	router.ServeHTTP(w, req)

	// Check that all middleware worked
	assert.Equal(t, http.StatusOK, w.Code)

	// Check CORS headers
	assert.Equal(t, "*", w.Header().Get("Access-Control-Allow-Origin"))

	// Check security headers
	assert.Equal(t, "nosniff", w.Header().Get("X-Content-Type-Options"))
	assert.Equal(t, "DENY", w.Header().Get("X-Frame-Options"))

	// Check request ID
	assert.NotEmpty(t, w.Header().Get("X-Request-ID"))

	// Check response
	var response map[string]interface{}
	err := json.Unmarshal(w.Body.Bytes(), &response)
	assert.NoError(t, err)
	assert.Equal(t, "success", response["message"])
	assert.NotEmpty(t, response["request_id"])
}
