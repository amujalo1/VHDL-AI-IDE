package server

import (
	"context"
	"fmt"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/sirupsen/logrus"

	"vhdl-ai-ide-backend/internal/config"
	"vhdl-ai-ide-backend/internal/handlers"
	"vhdl-ai-ide-backend/internal/middleware"
	"vhdl-ai-ide-backend/pkg/ai"
)

// Server represents the HTTP server
type Server struct {
	config     *config.Config
	logger     *logrus.Logger
	httpServer *http.Server
	router     *gin.Engine
	aiFactory  *ai.ProviderFactory
}

// New creates a new server instance
func New(cfg *config.Config) *Server {
	// Initialize logger
	logger := logrus.New()

	// Configure logger based on config
	level, err := logrus.ParseLevel(cfg.Logging.Level)
	if err != nil {
		level = logrus.InfoLevel
	}
	logger.SetLevel(level)

	if cfg.Logging.Format == "json" {
		logger.SetFormatter(&logrus.JSONFormatter{
			TimestampFormat: time.RFC3339,
		})
	} else {
		logger.SetFormatter(&logrus.TextFormatter{
			FullTimestamp:   true,
			TimestampFormat: time.RFC3339,
		})
	}

	// Set Gin mode based on environment
	if cfg.Server.Environment == "production" {
		gin.SetMode(gin.ReleaseMode)
	} else {
		gin.SetMode(gin.DebugMode)
	}

	server := &Server{
		config: cfg,
		logger: logger,
	}

	// Initialize AI provider factory
	server.aiFactory = ai.NewProviderFactory(cfg, logger)

	server.setupRouter()
	server.setupHTTPServer()

	return server
}

// setupRouter configures the Gin router with middleware and routes
func (s *Server) setupRouter() {
	s.router = gin.New()

	// Add middleware
	s.router.Use(middleware.RequestID())
	s.router.Use(middleware.Logger(s.logger))
	s.router.Use(middleware.ErrorHandler(s.logger))
	s.router.Use(middleware.CORS())
	s.router.Use(middleware.Security())
	s.router.Use(middleware.RateLimit(s.config.Server.RateLimit))

	// Setup routes
	s.setupRoutes()
}

// setupRoutes configures all application routes
func (s *Server) setupRoutes() {
	// Health check handlers
	healthHandler := handlers.NewHealthHandler(s.logger)

	// AI handlers
	aiHandler := handlers.NewAIHandler(s.aiFactory, s.logger)

	// Health and status endpoints
	s.router.GET("/health", healthHandler.Health)
	s.router.GET("/status", healthHandler.Status)
	s.router.GET("/ready", healthHandler.Ready)
	s.router.GET("/live", healthHandler.Live)

	// API routes group
	api := s.router.Group("/api")
	{
		// Version endpoint
		api.GET("/version", func(c *gin.Context) {
			c.JSON(http.StatusOK, gin.H{
				"success": true,
				"data": gin.H{
					"version":     "1.0.0",
					"api_version": "v1",
					"build_time":  time.Now().Format(time.RFC3339),
				},
			})
		})

		// API v1 endpoints
		v1 := api.Group("/v1")
		{
			// AI endpoints
			v1.POST("/generate", aiHandler.GenerateCode)
			v1.POST("/explain", aiHandler.ExplainCode)
			v1.POST("/modify", aiHandler.ModifyCode)
			v1.GET("/models", aiHandler.GetModels)
			v1.GET("/health", aiHandler.GetProviderHealth)
			v1.GET("/config", aiHandler.GetConfig)
		}
	}

	// Catch-all for undefined routes
	s.router.NoRoute(func(c *gin.Context) {
		c.JSON(http.StatusNotFound, gin.H{
			"success": false,
			"error": gin.H{
				"code":      "ROUTE_NOT_FOUND",
				"message":   "The requested endpoint was not found",
				"timestamp": time.Now().UTC(),
			},
		})
	})
}

// setupHTTPServer configures the HTTP server
func (s *Server) setupHTTPServer() {
	s.httpServer = &http.Server{
		Addr:         fmt.Sprintf("%s:%s", s.config.Server.Host, s.config.Server.Port),
		Handler:      s.router,
		ReadTimeout:  time.Duration(s.config.Server.ReadTimeout) * time.Second,
		WriteTimeout: time.Duration(s.config.Server.WriteTimeout) * time.Second,
	}
}

// Start starts the HTTP server
func (s *Server) Start() error {
	s.logger.WithFields(logrus.Fields{
		"host":        s.config.Server.Host,
		"port":        s.config.Server.Port,
		"environment": s.config.Server.Environment,
	}).Info("Starting HTTP server")

	// Start server in a goroutine
	go func() {
		if err := s.httpServer.ListenAndServe(); err != nil && err != http.ErrServerClosed {
			s.logger.WithError(err).Fatal("Failed to start HTTP server")
		}
	}()

	s.logger.Info("Server started successfully")

	// Wait for interrupt signal to gracefully shutdown the server
	quit := make(chan os.Signal, 1)
	signal.Notify(quit, syscall.SIGINT, syscall.SIGTERM)
	<-quit

	s.logger.Info("Shutting down server...")

	// Graceful shutdown
	ctx, cancel := context.WithTimeout(context.Background(),
		time.Duration(s.config.Server.ShutdownTimeout)*time.Second)
	defer cancel()

	if err := s.httpServer.Shutdown(ctx); err != nil {
		s.logger.WithError(err).Error("Server forced to shutdown")
		return err
	}

	s.logger.Info("Server exited")
	return nil
}

// Stop stops the HTTP server
func (s *Server) Stop() error {
	// Stop AI factory health monitoring
	if s.aiFactory != nil {
		s.aiFactory.Stop()
	}

	if s.httpServer == nil {
		return nil
	}

	ctx, cancel := context.WithTimeout(context.Background(),
		time.Duration(s.config.Server.ShutdownTimeout)*time.Second)
	defer cancel()

	return s.httpServer.Shutdown(ctx)
}

// GetRouter returns the Gin router (useful for testing)
func (s *Server) GetRouter() *gin.Engine {
	return s.router
}
