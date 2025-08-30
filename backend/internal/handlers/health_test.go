package handlers

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/gin-gonic/gin"
	"github.com/sirupsen/logrus"
	"github.com/stretchr/testify/assert"
)

func TestHealthHandler_Health(t *testing.T) {
	// Setup
	gin.SetMode(gin.TestMode)
	logger := logrus.New()
	logger.SetLevel(logrus.ErrorLevel) // Reduce noise in tests

	handler := NewHealthHandler(logger)

	// Create test router
	router := gin.New()
	router.GET("/health", handler.Health)

	// Create test request
	req, _ := http.NewRequest("GET", "/health", nil)
	w := httptest.NewRecorder()

	// Execute request
	router.ServeHTTP(w, req)

	// Assertions
	assert.Equal(t, http.StatusOK, w.Code)

	var response HealthResponse
	err := json.Unmarshal(w.Body.Bytes(), &response)
	assert.NoError(t, err)

	assert.True(t, response.Success)
	assert.Equal(t, "healthy", response.Status)
	assert.NotEmpty(t, response.Uptime)
	assert.Equal(t, "1.0.0", response.Version)
	assert.Contains(t, response.Services, "api")
	assert.Contains(t, response.Services, "database")
}

func TestHealthHandler_Status(t *testing.T) {
	// Setup
	gin.SetMode(gin.TestMode)
	logger := logrus.New()
	logger.SetLevel(logrus.ErrorLevel)

	handler := NewHealthHandler(logger)

	// Create test router
	router := gin.New()
	router.GET("/status", handler.Status)

	// Create test request
	req, _ := http.NewRequest("GET", "/status", nil)
	w := httptest.NewRecorder()

	// Execute request
	router.ServeHTTP(w, req)

	// Assertions
	assert.Equal(t, http.StatusOK, w.Code)

	var response StatusResponse
	err := json.Unmarshal(w.Body.Bytes(), &response)
	assert.NoError(t, err)

	assert.True(t, response.Success)
	assert.Equal(t, "healthy", response.Status)
	assert.NotEmpty(t, response.Uptime)
	assert.Equal(t, "1.0.0", response.Version)
	assert.NotEmpty(t, response.System.GoVersion)
	assert.Contains(t, response.Services, "api")
	assert.Contains(t, response.Services, "database")
	assert.Contains(t, response.Services, "ai_providers")
}

func TestHealthHandler_Ready(t *testing.T) {
	// Setup
	gin.SetMode(gin.TestMode)
	logger := logrus.New()
	logger.SetLevel(logrus.ErrorLevel)

	handler := NewHealthHandler(logger)

	// Create test router
	router := gin.New()
	router.GET("/ready", handler.Ready)

	// Create test request
	req, _ := http.NewRequest("GET", "/ready", nil)
	w := httptest.NewRecorder()

	// Execute request
	router.ServeHTTP(w, req)

	// Assertions
	assert.Equal(t, http.StatusOK, w.Code)

	var response map[string]interface{}
	err := json.Unmarshal(w.Body.Bytes(), &response)
	assert.NoError(t, err)

	assert.True(t, response["success"].(bool))
	assert.Equal(t, "ready", response["status"].(string))
	assert.NotNil(t, response["timestamp"])
}

func TestHealthHandler_Live(t *testing.T) {
	// Setup
	gin.SetMode(gin.TestMode)
	logger := logrus.New()
	logger.SetLevel(logrus.ErrorLevel)

	handler := NewHealthHandler(logger)

	// Create test router
	router := gin.New()
	router.GET("/live", handler.Live)

	// Create test request
	req, _ := http.NewRequest("GET", "/live", nil)
	w := httptest.NewRecorder()

	// Execute request
	router.ServeHTTP(w, req)

	// Assertions
	assert.Equal(t, http.StatusOK, w.Code)

	var response map[string]interface{}
	err := json.Unmarshal(w.Body.Bytes(), &response)
	assert.NoError(t, err)

	assert.True(t, response["success"].(bool))
	assert.Equal(t, "alive", response["status"].(string))
	assert.NotNil(t, response["timestamp"])
}
