package ai

import (
	"context"
	"testing"

	"vhdl-ai-ide-backend/internal/config"

	"github.com/sirupsen/logrus"
	"github.com/stretchr/testify/assert"
)

func TestProviderFactory_NewProviderFactory(t *testing.T) {
	// Setup
	cfg := &config.Config{
		AI: config.AIConfig{
			Groq: config.AIProviderConfig{
				APIKey:  "test-key",
				Enabled: true,
			},
			Claude: config.AIProviderConfig{
				APIKey:  "test-key",
				Enabled: true,
			},
			OpenAI: config.AIProviderConfig{
				APIKey:  "test-key",
				Enabled: true,
			},
			Grok: config.AIProviderConfig{
				APIKey:  "test-key",
				Enabled: true,
			},
		},
	}

	logger := logrus.New()
	logger.SetLevel(logrus.ErrorLevel) // Reduce noise in tests

	// Create factory
	factory := NewProviderFactory(cfg, logger)
	defer factory.Stop()

	// Assertions
	assert.NotNil(t, factory)

	providers := factory.GetAllProviders()
	assert.Equal(t, 4, len(providers))

	// Test individual providers
	groqProvider, err := factory.GetProvider("groq")
	assert.NoError(t, err)
	assert.NotNil(t, groqProvider)
	assert.Equal(t, "groq", groqProvider.GetID())

	claudeProvider, err := factory.GetProvider("claude")
	assert.NoError(t, err)
	assert.NotNil(t, claudeProvider)
	assert.Equal(t, "claude", claudeProvider.GetID())

	openaiProvider, err := factory.GetProvider("openai")
	assert.NoError(t, err)
	assert.NotNil(t, openaiProvider)
	assert.Equal(t, "openai", openaiProvider.GetID())

	grokProvider, err := factory.GetProvider("grok")
	assert.NoError(t, err)
	assert.NotNil(t, grokProvider)
	assert.Equal(t, "grok", grokProvider.GetID())
}

func TestProviderFactory_GetProviderByModel(t *testing.T) {
	// Setup
	cfg := &config.Config{
		AI: config.AIConfig{
			Groq: config.AIProviderConfig{
				APIKey:  "test-key",
				Enabled: true,
			},
		},
	}

	logger := logrus.New()
	logger.SetLevel(logrus.ErrorLevel)

	factory := NewProviderFactory(cfg, logger)
	defer factory.Stop()

	// Test finding provider by model
	provider, err := factory.GetProviderByModel("llama-3.1-70b-versatile")
	assert.NoError(t, err)
	assert.NotNil(t, provider)
	assert.Equal(t, "groq", provider.GetID())

	// Test non-existent model
	_, err = factory.GetProviderByModel("non-existent-model")
	assert.Error(t, err)
}

func TestProviderFactory_GetAvailableModels(t *testing.T) {
	// Setup
	cfg := &config.Config{
		AI: config.AIConfig{
			Groq: config.AIProviderConfig{
				APIKey:  "test-key",
				Enabled: true,
			},
			Claude: config.AIProviderConfig{
				APIKey:  "test-key",
				Enabled: true,
			},
		},
	}

	logger := logrus.New()
	logger.SetLevel(logrus.ErrorLevel)

	factory := NewProviderFactory(cfg, logger)
	defer factory.Stop()

	// Get available models
	models := factory.GetAvailableModels()
	assert.Greater(t, len(models), 0)

	// Check that models have required fields
	for _, model := range models {
		assert.NotEmpty(t, model.ID)
		assert.NotEmpty(t, model.Name)
		assert.NotEmpty(t, model.Provider)
		assert.NotEmpty(t, model.Capabilities)
	}
}

func TestGroqProvider_GenerateCode(t *testing.T) {
	// Setup
	cfg := config.AIProviderConfig{
		APIKey:  "test-key",
		Enabled: true,
	}

	logger := logrus.New()
	logger.SetLevel(logrus.ErrorLevel)

	provider, err := NewGroqProvider(cfg, logger)
	assert.NoError(t, err)
	assert.NotNil(t, provider)

	// Test code generation
	request := &CodeGenerationRequest{
		Prompt: "Create a simple VHDL counter",
		Model:  "llama-3.1-70b-versatile",
	}

	ctx := context.Background()
	response, err := provider.GenerateCode(ctx, request)

	assert.NoError(t, err)
	assert.NotNil(t, response)
	assert.NotEmpty(t, response.Design)
	assert.NotEmpty(t, response.Testbench)
	assert.Equal(t, request.Model, response.Model)
	assert.Equal(t, "groq", response.Provider)
}

func TestGroqProvider_ExplainCode(t *testing.T) {
	// Setup
	cfg := config.AIProviderConfig{
		APIKey:  "test-key",
		Enabled: true,
	}

	logger := logrus.New()
	logger.SetLevel(logrus.ErrorLevel)

	provider, err := NewGroqProvider(cfg, logger)
	assert.NoError(t, err)

	// Test code explanation
	request := &CodeExplanationRequest{
		Code:  "signal clk : std_logic;",
		Model: "llama-3.1-70b-versatile",
	}

	ctx := context.Background()
	response, err := provider.ExplainCode(ctx, request)

	assert.NoError(t, err)
	assert.NotNil(t, response)
	assert.NotEmpty(t, response.Explanation)
	assert.Equal(t, request.Model, response.Model)
	assert.Equal(t, "groq", response.Provider)
}

func TestHealthChecker(t *testing.T) {
	// Setup
	cfg := config.AIProviderConfig{
		APIKey:  "test-key",
		Enabled: true,
	}

	logger := logrus.New()
	logger.SetLevel(logrus.ErrorLevel)

	provider, err := NewGroqProvider(cfg, logger)
	assert.NoError(t, err)

	checker := NewHealthChecker(provider, logger)

	// Test initial health
	health := checker.GetLastHealth()
	assert.NotNil(t, health)

	// Test health check
	ctx := context.Background()
	checker.checkHealth(ctx)

	health = checker.GetLastHealth()
	assert.NotNil(t, health)
	assert.NotZero(t, health.LastChecked)

	checker.Stop()
}
