package config

import (
	"fmt"
	"strings"

	"github.com/spf13/viper"
)

// Config holds all configuration for the application
type Config struct {
	Server   ServerConfig   `mapstructure:"server"`
	Database DatabaseConfig `mapstructure:"database"`
	AI       AIConfig       `mapstructure:"ai"`
	Logging  LoggingConfig  `mapstructure:"logging"`
}

// ServerConfig holds server-related configuration
type ServerConfig struct {
	Port            string `mapstructure:"port"`
	Host            string `mapstructure:"host"`
	ReadTimeout     int    `mapstructure:"read_timeout"`
	WriteTimeout    int    `mapstructure:"write_timeout"`
	ShutdownTimeout int    `mapstructure:"shutdown_timeout"`
	RateLimit       int    `mapstructure:"rate_limit"`
	Environment     string `mapstructure:"environment"`
}

// DatabaseConfig holds database-related configuration
type DatabaseConfig struct {
	Driver   string `mapstructure:"driver"`
	Host     string `mapstructure:"host"`
	Port     string `mapstructure:"port"`
	Database string `mapstructure:"database"`
	Username string `mapstructure:"username"`
	Password string `mapstructure:"password"`
}

// AIConfig holds AI provider configuration
type AIConfig struct {
	Groq   AIProviderConfig `mapstructure:"groq"`
	Claude AIProviderConfig `mapstructure:"claude"`
	OpenAI AIProviderConfig `mapstructure:"openai"`
	Grok   AIProviderConfig `mapstructure:"grok"`
}

// AIProviderConfig holds individual AI provider configuration
type AIProviderConfig struct {
	APIKey     string `mapstructure:"api_key"`
	BaseURL    string `mapstructure:"base_url"`
	Timeout    int    `mapstructure:"timeout"`
	MaxRetries int    `mapstructure:"max_retries"`
	Enabled    bool   `mapstructure:"enabled"`
}

// LoggingConfig holds logging configuration
type LoggingConfig struct {
	Level  string `mapstructure:"level"`
	Format string `mapstructure:"format"`
}

// Load loads configuration from environment variables and config files
func Load() (*Config, error) {
	viper.SetConfigName("config")
	viper.SetConfigType("yaml")
	viper.AddConfigPath(".")
	viper.AddConfigPath("./config")
	viper.AddConfigPath("$HOME/.vhdl-ai-ide")

	// Set default values
	setDefaults()

	// Enable environment variable support
	viper.AutomaticEnv()
	viper.SetEnvKeyReplacer(strings.NewReplacer(".", "_"))

	// Read config file (optional)
	if err := viper.ReadInConfig(); err != nil {
		if _, ok := err.(viper.ConfigFileNotFoundError); !ok {
			return nil, fmt.Errorf("error reading config file: %w", err)
		}
	}

	var config Config
	if err := viper.Unmarshal(&config); err != nil {
		return nil, fmt.Errorf("error unmarshaling config: %w", err)
	}

	return &config, nil
}

// setDefaults sets default configuration values
func setDefaults() {
	// Server defaults
	viper.SetDefault("server.port", "8080")
	viper.SetDefault("server.host", "localhost")
	viper.SetDefault("server.read_timeout", 30)
	viper.SetDefault("server.write_timeout", 30)
	viper.SetDefault("server.shutdown_timeout", 10)
	viper.SetDefault("server.rate_limit", 100)
	viper.SetDefault("server.environment", "development")

	// Database defaults
	viper.SetDefault("database.driver", "sqlite")
	viper.SetDefault("database.database", "vhdl_ai_ide.db")

	// AI provider defaults
	viper.SetDefault("ai.groq.timeout", 30)
	viper.SetDefault("ai.groq.max_retries", 3)
	viper.SetDefault("ai.groq.enabled", true)
	viper.SetDefault("ai.groq.base_url", "https://api.groq.com/openai/v1")

	viper.SetDefault("ai.claude.timeout", 30)
	viper.SetDefault("ai.claude.max_retries", 3)
	viper.SetDefault("ai.claude.enabled", true)
	viper.SetDefault("ai.claude.base_url", "https://api.anthropic.com")

	viper.SetDefault("ai.openai.timeout", 30)
	viper.SetDefault("ai.openai.max_retries", 3)
	viper.SetDefault("ai.openai.enabled", true)
	viper.SetDefault("ai.openai.base_url", "https://api.openai.com/v1")

	viper.SetDefault("ai.grok.timeout", 30)
	viper.SetDefault("ai.grok.max_retries", 3)
	viper.SetDefault("ai.grok.enabled", true)
	viper.SetDefault("ai.grok.base_url", "https://api.x.ai/v1")

	// Logging defaults
	viper.SetDefault("logging.level", "info")
	viper.SetDefault("logging.format", "json")
}
