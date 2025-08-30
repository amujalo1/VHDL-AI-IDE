package handlers

import (
	"net/http"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/sirupsen/logrus"
)

// HealthHandler handles health check endpoints
type HealthHandler struct {
	logger    *logrus.Logger
	startTime time.Time
}

// NewHealthHandler creates a new health handler
func NewHealthHandler(logger *logrus.Logger) *HealthHandler {
	return &HealthHandler{
		logger:    logger,
		startTime: time.Now(),
	}
}

// HealthResponse represents the health check response
type HealthResponse struct {
	Success   bool              `json:"success"`
	Status    string            `json:"status"`
	Timestamp time.Time         `json:"timestamp"`
	Uptime    string            `json:"uptime"`
	Version   string            `json:"version"`
	Services  map[string]string `json:"services"`
}

// StatusResponse represents the detailed status response
type StatusResponse struct {
	Success   bool                   `json:"success"`
	Status    string                 `json:"status"`
	Timestamp time.Time              `json:"timestamp"`
	Uptime    string                 `json:"uptime"`
	Version   string                 `json:"version"`
	System    SystemInfo             `json:"system"`
	Services  map[string]ServiceInfo `json:"services"`
}

// SystemInfo represents system information
type SystemInfo struct {
	GoVersion string `json:"go_version"`
	Platform  string `json:"platform"`
	CPUs      int    `json:"cpus"`
}

// ServiceInfo represents service status information
type ServiceInfo struct {
	Status       string    `json:"status"`
	LastChecked  time.Time `json:"last_checked"`
	ResponseTime string    `json:"response_time,omitempty"`
	Error        string    `json:"error,omitempty"`
}

// Health returns a simple health check
func (h *HealthHandler) Health(c *gin.Context) {
	uptime := time.Since(h.startTime)

	response := HealthResponse{
		Success:   true,
		Status:    "healthy",
		Timestamp: time.Now().UTC(),
		Uptime:    uptime.String(),
		Version:   "1.0.0", // This could be injected from build info
		Services: map[string]string{
			"api":      "healthy",
			"database": "healthy", // This would be checked in a real implementation
		},
	}

	h.logger.WithFields(logrus.Fields{
		"endpoint": "/health",
		"uptime":   uptime.String(),
	}).Debug("Health check requested")

	c.JSON(http.StatusOK, response)
}

// Status returns detailed status information
func (h *HealthHandler) Status(c *gin.Context) {
	uptime := time.Since(h.startTime)
	now := time.Now().UTC()

	response := StatusResponse{
		Success:   true,
		Status:    "healthy",
		Timestamp: now,
		Uptime:    uptime.String(),
		Version:   "1.0.0",
		System: SystemInfo{
			GoVersion: "1.21",        // This could be runtime.Version()
			Platform:  "linux/amd64", // This could be runtime.GOOS + "/" + runtime.GOARCH
			CPUs:      4,             // This could be runtime.NumCPU()
		},
		Services: map[string]ServiceInfo{
			"api": {
				Status:      "healthy",
				LastChecked: now,
			},
			"database": {
				Status:      "healthy",
				LastChecked: now,
			},
			"ai_providers": {
				Status:      "checking",
				LastChecked: now,
			},
		},
	}

	h.logger.WithFields(logrus.Fields{
		"endpoint": "/status",
		"uptime":   uptime.String(),
	}).Debug("Status check requested")

	c.JSON(http.StatusOK, response)
}

// Ready returns readiness check (for Kubernetes)
func (h *HealthHandler) Ready(c *gin.Context) {
	// In a real implementation, this would check if all dependencies are ready
	// For now, we'll just return ready
	response := gin.H{
		"success":   true,
		"status":    "ready",
		"timestamp": time.Now().UTC(),
	}

	c.JSON(http.StatusOK, response)
}

// Live returns liveness check (for Kubernetes)
func (h *HealthHandler) Live(c *gin.Context) {
	// This should always return OK unless the application is completely broken
	response := gin.H{
		"success":   true,
		"status":    "alive",
		"timestamp": time.Now().UTC(),
	}

	c.JSON(http.StatusOK, response)
}
