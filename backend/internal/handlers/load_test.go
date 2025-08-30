package handlers

import (
	"fmt"
	"math"
	"net/http"
	"net/http/httptest"
	"runtime"
	"sync"
	"testing"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/sirupsen/logrus"
	"github.com/stretchr/testify/assert"

	"vhdl-ai-ide-backend/internal/config"
	"vhdl-ai-ide-backend/internal/middleware"
	"vhdl-ai-ide-backend/pkg/ai"
)

// LoadTestSuite contains load tests for performance validation
type LoadTestSuite struct {
	router  *gin.Engine
	factory *ai.ProviderFactory
	logger  *logrus.Logger
}

// setupLoadTestRouter creates a router configured for load testing
func setupLoadTestRouter() *LoadTestSuite {
	gin.SetMode(gin.TestMode)

	// Setup logger with minimal output for performance
	logger := logrus.New()
	logger.SetLevel(logrus.ErrorLevel)

	// Setup test configuration
	cfg := &config.Config{
		AI: config.AIConfig{
			Groq: config.AIProviderConfig{
				APIKey:  "test-groq-key",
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
				RequestsPerMinute: 1000, // High limit for load testing
				BurstSize:         100,
			},
		},
	}

	// Create provider factory
	factory := ai.NewProviderFactory(cfg, logger)

	// Setup router with minimal middleware for performance testing
	router := gin.New()
	router.Use(middleware.Recovery(logger))
	router.Use(middleware.CORS())

	// Setup handlers
	healthHandler := NewHealthHandler(logger)
	aiHandler := NewAIHandler(factory, logger)

	// Health endpoints
	router.GET("/health", healthHandler.Health)
	router.GET("/health/ready", healthHandler.Ready)
	router.GET("/health/live", healthHandler.Live)

	// API v1 routes
	v1 := router.Group("/api/v1")
	{
		v1.GET("/models", aiHandler.GetModels)
		v1.GET("/health", aiHandler.GetProviderHealth)
		v1.GET("/config", aiHandler.GetConfig)
	}

	return &LoadTestSuite{
		router:  router,
		factory: factory,
		logger:  logger,
	}
}

// BenchmarkHealthEndpoint benchmarks the health endpoint
func BenchmarkHealthEndpoint(b *testing.B) {
	suite := setupLoadTestRouter()
	defer suite.factory.Stop()

	b.ResetTimer()
	b.RunParallel(func(pb *testing.PB) {
		for pb.Next() {
			req, _ := http.NewRequest("GET", "/health", nil)
			w := httptest.NewRecorder()
			suite.router.ServeHTTP(w, req)

			if w.Code != http.StatusOK {
				b.Errorf("Expected status 200, got %d", w.Code)
			}
		}
	})
}

// BenchmarkModelsEndpoint benchmarks the models endpoint
func BenchmarkModelsEndpoint(b *testing.B) {
	suite := setupLoadTestRouter()
	defer suite.factory.Stop()

	b.ResetTimer()
	b.RunParallel(func(pb *testing.PB) {
		for pb.Next() {
			req, _ := http.NewRequest("GET", "/api/v1/models", nil)
			w := httptest.NewRecorder()
			suite.router.ServeHTTP(w, req)

			if w.Code != http.StatusOK {
				b.Errorf("Expected status 200, got %d", w.Code)
			}
		}
	})
}

// BenchmarkConfigEndpoint benchmarks the config endpoint
func BenchmarkConfigEndpoint(b *testing.B) {
	suite := setupLoadTestRouter()
	defer suite.factory.Stop()

	b.ResetTimer()
	b.RunParallel(func(pb *testing.PB) {
		for pb.Next() {
			req, _ := http.NewRequest("GET", "/api/v1/config", nil)
			w := httptest.NewRecorder()
			suite.router.ServeHTTP(w, req)

			if w.Code != http.StatusOK {
				b.Errorf("Expected status 200, got %d", w.Code)
			}
		}
	})
}

// TestConcurrentHealthRequests tests concurrent health check requests
func TestConcurrentHealthRequests(t *testing.T) {
	suite := setupLoadTestRouter()
	defer suite.factory.Stop()

	const numGoroutines = 100
	const requestsPerGoroutine = 10

	var wg sync.WaitGroup
	results := make(chan int, numGoroutines*requestsPerGoroutine)
	errors := make(chan error, numGoroutines*requestsPerGoroutine)

	start := time.Now()

	// Launch concurrent goroutines
	for i := 0; i < numGoroutines; i++ {
		wg.Add(1)
		go func(goroutineID int) {
			defer wg.Done()

			for j := 0; j < requestsPerGoroutine; j++ {
				req, _ := http.NewRequest("GET", "/health", nil)
				w := httptest.NewRecorder()
				suite.router.ServeHTTP(w, req)

				results <- w.Code

				if w.Code != http.StatusOK {
					errors <- fmt.Errorf("goroutine %d, request %d: expected status 200, got %d", goroutineID, j, w.Code)
				}
			}
		}(i)
	}

	// Wait for all goroutines to complete
	wg.Wait()
	close(results)
	close(errors)

	duration := time.Since(start)

	// Collect results
	statusCodes := make(map[int]int)
	for code := range results {
		statusCodes[code]++
	}

	// Collect errors
	var errorList []error
	for err := range errors {
		errorList = append(errorList, err)
	}

	// Assertions
	totalRequests := numGoroutines * requestsPerGoroutine
	assert.Equal(t, totalRequests, statusCodes[http.StatusOK], "All requests should return 200")
	assert.Empty(t, errorList, "No errors should occur")

	// Performance assertions
	requestsPerSecond := float64(totalRequests) / duration.Seconds()
	t.Logf("Processed %d requests in %v (%.2f req/sec)", totalRequests, duration, requestsPerSecond)

	// Should handle at least 100 requests per second
	assert.Greater(t, requestsPerSecond, 100.0, "Should handle at least 100 requests per second")

	// Average response time should be reasonable
	avgResponseTime := duration / time.Duration(totalRequests)
	assert.Less(t, avgResponseTime, 10*time.Millisecond, "Average response time should be less than 10ms")
}

// TestConcurrentModelRequests tests concurrent model requests
func TestConcurrentModelRequests(t *testing.T) {
	suite := setupLoadTestRouter()
	defer suite.factory.Stop()

	const numGoroutines = 50
	const requestsPerGoroutine = 5

	var wg sync.WaitGroup
	results := make(chan int, numGoroutines*requestsPerGoroutine)
	responseTimes := make(chan time.Duration, numGoroutines*requestsPerGoroutine)

	start := time.Now()

	// Launch concurrent goroutines
	for i := 0; i < numGoroutines; i++ {
		wg.Add(1)
		go func() {
			defer wg.Done()

			for j := 0; j < requestsPerGoroutine; j++ {
				requestStart := time.Now()

				req, _ := http.NewRequest("GET", "/api/v1/models", nil)
				w := httptest.NewRecorder()
				suite.router.ServeHTTP(w, req)

				responseTime := time.Since(requestStart)

				results <- w.Code
				responseTimes <- responseTime
			}
		}()
	}

	// Wait for all goroutines to complete
	wg.Wait()
	close(results)
	close(responseTimes)

	duration := time.Since(start)

	// Collect results
	statusCodes := make(map[int]int)
	for code := range results {
		statusCodes[code]++
	}

	// Collect response times
	var totalResponseTime time.Duration
	var maxResponseTime time.Duration
	responseCount := 0

	for responseTime := range responseTimes {
		totalResponseTime += responseTime
		if responseTime > maxResponseTime {
			maxResponseTime = responseTime
		}
		responseCount++
	}

	// Assertions
	totalRequests := numGoroutines * requestsPerGoroutine
	assert.Equal(t, totalRequests, statusCodes[http.StatusOK], "All requests should return 200")

	// Performance assertions
	requestsPerSecond := float64(totalRequests) / duration.Seconds()
	avgResponseTime := totalResponseTime / time.Duration(responseCount)

	t.Logf("Processed %d model requests in %v (%.2f req/sec)", totalRequests, duration, requestsPerSecond)
	t.Logf("Average response time: %v, Max response time: %v", avgResponseTime, maxResponseTime)

	// Should handle reasonable throughput
	assert.Greater(t, requestsPerSecond, 50.0, "Should handle at least 50 model requests per second")

	// Response times should be reasonable
	assert.Less(t, avgResponseTime, 50*time.Millisecond, "Average response time should be less than 50ms")
	assert.Less(t, maxResponseTime, 200*time.Millisecond, "Max response time should be less than 200ms")
}

// TestMemoryUsage tests memory usage under load
func TestMemoryUsage(t *testing.T) {
	suite := setupLoadTestRouter()
	defer suite.factory.Stop()

	// Get initial memory stats
	var initialMemStats, finalMemStats runtime.MemStats
	runtime.GC()
	runtime.ReadMemStats(&initialMemStats)

	const numRequests = 1000
	var wg sync.WaitGroup

	// Make many requests to test memory usage
	for i := 0; i < numRequests; i++ {
		wg.Add(1)
		go func() {
			defer wg.Done()

			// Mix different endpoints
			endpoints := []string{"/health", "/api/v1/models", "/api/v1/config", "/api/v1/health"}
			endpoint := endpoints[i%len(endpoints)]

			req, _ := http.NewRequest("GET", endpoint, nil)
			w := httptest.NewRecorder()
			suite.router.ServeHTTP(w, req)
		}()
	}

	wg.Wait()

	// Force garbage collection and get final memory stats
	runtime.GC()
	runtime.ReadMemStats(&finalMemStats)

	// Calculate memory usage
	memoryIncrease := finalMemStats.Alloc - initialMemStats.Alloc
	memoryIncreaseKB := float64(memoryIncrease) / 1024

	t.Logf("Memory usage increased by %.2f KB after %d requests", memoryIncreaseKB, numRequests)

	// Memory increase should be reasonable (less than 1MB for 1000 requests)
	assert.Less(t, memoryIncreaseKB, 1024.0, "Memory increase should be less than 1MB")
}

// TestResponseTimeConsistency tests that response times are consistent under load
func TestResponseTimeConsistency(t *testing.T) {
	suite := setupLoadTestRouter()
	defer suite.factory.Stop()

	const numRequests = 200
	responseTimes := make([]time.Duration, numRequests)

	// Make sequential requests to measure consistency
	for i := 0; i < numRequests; i++ {
		start := time.Now()

		req, _ := http.NewRequest("GET", "/health", nil)
		w := httptest.NewRecorder()
		suite.router.ServeHTTP(w, req)

		responseTimes[i] = time.Since(start)

		assert.Equal(t, http.StatusOK, w.Code)
	}

	// Calculate statistics
	var total time.Duration
	var min, max time.Duration = responseTimes[0], responseTimes[0]

	for _, rt := range responseTimes {
		total += rt
		if rt < min {
			min = rt
		}
		if rt > max {
			max = rt
		}
	}

	avg := total / time.Duration(numRequests)

	// Calculate standard deviation
	var variance time.Duration
	for _, rt := range responseTimes {
		diff := rt - avg
		variance += diff * diff / time.Duration(numRequests)
	}
	stdDev := time.Duration(math.Sqrt(float64(variance)))

	t.Logf("Response time stats - Min: %v, Max: %v, Avg: %v, StdDev: %v", min, max, avg, stdDev)

	// Assertions for consistency
	assert.Less(t, avg, 5*time.Millisecond, "Average response time should be less than 5ms")
	assert.Less(t, max, 20*time.Millisecond, "Max response time should be less than 20ms")
	assert.Less(t, stdDev, 5*time.Millisecond, "Standard deviation should be less than 5ms")

	// The ratio of max to min shouldn't be too high (indicates consistency)
	ratio := float64(max) / float64(min)
	assert.Less(t, ratio, 10.0, "Response time ratio (max/min) should be less than 10")
}

// TestErrorHandlingUnderLoad tests error handling under high load
func TestErrorHandlingUnderLoad(t *testing.T) {
	suite := setupLoadTestRouter()
	defer suite.factory.Stop()

	const numGoroutines = 50
	const requestsPerGoroutine = 10

	var wg sync.WaitGroup
	results := make(chan int, numGoroutines*requestsPerGoroutine)

	// Launch concurrent requests to non-existent endpoints
	for i := 0; i < numGoroutines; i++ {
		wg.Add(1)
		go func() {
			defer wg.Done()

			for j := 0; j < requestsPerGoroutine; j++ {
				req, _ := http.NewRequest("GET", "/api/v1/nonexistent", nil)
				w := httptest.NewRecorder()
				suite.router.ServeHTTP(w, req)

				results <- w.Code
			}
		}()
	}

	wg.Wait()
	close(results)

	// Collect results
	statusCodes := make(map[int]int)
	for code := range results {
		statusCodes[code]++
	}

	// All requests should return 404
	totalRequests := numGoroutines * requestsPerGoroutine
	assert.Equal(t, totalRequests, statusCodes[http.StatusNotFound], "All requests should return 404")

	// No requests should cause server errors
	assert.Equal(t, 0, statusCodes[http.StatusInternalServerError], "No requests should cause 500 errors")
}

// TestGracefulDegradation tests that the system degrades gracefully under extreme load
func TestGracefulDegradation(t *testing.T) {
	suite := setupLoadTestRouter()
	defer suite.factory.Stop()

	// Add rate limiting middleware for this test
	rateLimitConfig := config.RateLimitConfig{
		RequestsPerMinute: 100, // Lower limit to test degradation
		BurstSize:         20,
	}

	router := gin.New()
	router.Use(middleware.Recovery(suite.logger))
	router.Use(middleware.RateLimit(rateLimitConfig))

	healthHandler := NewHealthHandler(suite.logger)
	router.GET("/health", healthHandler.Health)

	const numGoroutines = 100
	const requestsPerGoroutine = 5

	var wg sync.WaitGroup
	results := make(chan int, numGoroutines*requestsPerGoroutine)

	// Launch high load
	for i := 0; i < numGoroutines; i++ {
		wg.Add(1)
		go func() {
			defer wg.Done()

			for j := 0; j < requestsPerGoroutine; j++ {
				req, _ := http.NewRequest("GET", "/health", nil)
				req.RemoteAddr = fmt.Sprintf("127.0.0.%d:12345", i) // Different IPs
				w := httptest.NewRecorder()
				router.ServeHTTP(w, req)

				results <- w.Code
			}
		}()
	}

	wg.Wait()
	close(results)

	// Collect results
	statusCodes := make(map[int]int)
	for code := range results {
		statusCodes[code]++
	}

	// Should have a mix of successful and rate-limited requests
	successfulRequests := statusCodes[http.StatusOK]
	rateLimitedRequests := statusCodes[http.StatusTooManyRequests]
	totalRequests := numGoroutines * requestsPerGoroutine

	t.Logf("Successful: %d, Rate limited: %d, Total: %d", successfulRequests, rateLimitedRequests, totalRequests)

	// Should have some successful requests
	assert.Greater(t, successfulRequests, 0, "Should have some successful requests")

	// Should have some rate limited requests due to high load
	assert.Greater(t, rateLimitedRequests, 0, "Should have some rate limited requests")

	// Total should match
	assert.Equal(t, totalRequests, successfulRequests+rateLimitedRequests, "All requests should be accounted for")

	// No server errors should occur
	assert.Equal(t, 0, statusCodes[http.StatusInternalServerError], "No server errors should occur")
}
