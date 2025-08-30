package validation

import (
	"fmt"
	"regexp"
	"strings"

	"github.com/go-playground/validator/v10"
)

// CustomValidator wraps the go-playground validator with custom validation rules
type CustomValidator struct {
	validator *validator.Validate
}

// ValidationError represents a validation error with additional context
type ValidationError struct {
	Field   string `json:"field"`
	Tag     string `json:"tag"`
	Value   string `json:"value"`
	Message string `json:"message"`
	Code    string `json:"code"`
}

// ValidationResult contains validation results
type ValidationResult struct {
	IsValid bool              `json:"isValid"`
	Errors  []ValidationError `json:"errors"`
}

// VHDL validation constants
var (
	vhdlKeywords = []string{
		"entity", "architecture", "begin", "end", "signal", "port", "map",
		"component", "library", "use", "std_logic", "std_logic_vector",
		"process", "if", "then", "else", "elsif", "case", "when", "others",
		"for", "loop", "while", "wait", "rising_edge", "falling_edge",
		"variable", "constant", "type", "subtype", "package", "function",
		"procedure", "generic", "configuration", "block", "generate",
	}

	// Dangerous patterns that should be rejected
	dangerousPatterns = []*regexp.Regexp{
		regexp.MustCompile(`(?i)<script[^>]*>.*?</script>`),
		regexp.MustCompile(`(?i)javascript:`),
		regexp.MustCompile(`(?i)on\w+\s*=`),
		regexp.MustCompile(`(?i)data:text/html`),
		regexp.MustCompile(`(?i)vbscript:`),
		regexp.MustCompile(`(?i)<iframe[^>]*>`),
		regexp.MustCompile(`(?i)<object[^>]*>`),
		regexp.MustCompile(`(?i)<embed[^>]*>`),
		regexp.MustCompile(`(?i)<link[^>]*>`),
		regexp.MustCompile(`(?i)<meta[^>]*>`),
	}

	// SQL injection patterns (more specific to avoid false positives with VHDL)
	sqlInjectionPatterns = []*regexp.Regexp{
		regexp.MustCompile(`(?i)\b(SELECT\s+\*\s+FROM|INSERT\s+INTO|UPDATE\s+SET|DELETE\s+FROM|DROP\s+TABLE|EXEC\s+|UNION\s+SELECT)\b`),
		regexp.MustCompile(`(--|/\*|\*/|;.*'|'.*OR.*'|'.*AND.*')`),
	}

	// VHDL syntax patterns
	vhdlEntityPattern       = regexp.MustCompile(`(?i)\bentity\s+\w+\s+is`)
	vhdlArchitecturePattern = regexp.MustCompile(`(?i)\barchitecture\s+\w+\s+of\s+\w+\s+is`)
	vhdlBeginEndPattern     = regexp.MustCompile(`(?i)\bbegin\b.*\bend\b`)
	vhdlSignalPortPattern   = regexp.MustCompile(`(?i)\b(signal|port)\b`)
)

// NewCustomValidator creates a new custom validator instance
func NewCustomValidator() *CustomValidator {
	v := validator.New()
	cv := &CustomValidator{validator: v}

	// Register custom validation functions
	v.RegisterValidation("vhdl_code", cv.validateVHDLCode)
	v.RegisterValidation("safe_text", cv.validateSafeText)
	v.RegisterValidation("no_sql_injection", cv.validateNoSQLInjection)
	v.RegisterValidation("meaningful_prompt", cv.validateMeaningfulPrompt)
	v.RegisterValidation("model_name", cv.validateModelName)
	v.RegisterValidation("balanced_delimiters", cv.validateBalancedDelimiters)

	return cv
}

// Validate validates a struct and returns detailed validation results
func (cv *CustomValidator) Validate(s interface{}) ValidationResult {
	err := cv.validator.Struct(s)
	if err == nil {
		return ValidationResult{IsValid: true, Errors: []ValidationError{}}
	}

	var validationErrors []ValidationError
	for _, err := range err.(validator.ValidationErrors) {
		validationError := ValidationError{
			Field:   err.Field(),
			Tag:     err.Tag(),
			Value:   fmt.Sprintf("%v", err.Value()),
			Message: cv.getErrorMessage(err),
			Code:    cv.getErrorCode(err),
		}
		validationErrors = append(validationErrors, validationError)
	}

	return ValidationResult{
		IsValid: false,
		Errors:  validationErrors,
	}
}

// SanitizeInput sanitizes input text by removing dangerous patterns
func (cv *CustomValidator) SanitizeInput(input string) string {
	if input == "" {
		return ""
	}

	sanitized := input

	// Remove dangerous HTML/JS patterns
	for _, pattern := range dangerousPatterns {
		sanitized = pattern.ReplaceAllString(sanitized, "")
	}

	// Remove potential SQL injection patterns (basic protection)
	for _, pattern := range sqlInjectionPatterns {
		sanitized = pattern.ReplaceAllString(sanitized, "")
	}

	// Normalize whitespace
	sanitized = regexp.MustCompile(`\s+`).ReplaceAllString(sanitized, " ")
	sanitized = strings.TrimSpace(sanitized)

	return sanitized
}

// ValidateAndSanitize validates and sanitizes input in one step
func (cv *CustomValidator) ValidateAndSanitize(s interface{}) (interface{}, ValidationResult) {
	// First sanitize string fields
	sanitized := cv.sanitizeStruct(s)

	// Then validate
	result := cv.Validate(sanitized)

	return sanitized, result
}

// Custom validation functions

// validateVHDLCode validates VHDL code syntax
func (cv *CustomValidator) validateVHDLCode(fl validator.FieldLevel) bool {
	code := fl.Field().String()
	if code == "" {
		return false
	}

	normalizedCode := strings.ToLower(strings.TrimSpace(code))

	// Check for at least one VHDL keyword
	hasVHDLKeyword := false
	for _, keyword := range vhdlKeywords {
		if strings.Contains(normalizedCode, strings.ToLower(keyword)) {
			hasVHDLKeyword = true
			break
		}
	}

	if !hasVHDLKeyword {
		return false
	}

	// Check for basic VHDL structure patterns
	hasEntityOrArchitecture := vhdlEntityPattern.MatchString(code) || vhdlArchitecturePattern.MatchString(code)
	hasBeginEnd := vhdlBeginEndPattern.MatchString(code)
	hasSignalOrPort := vhdlSignalPortPattern.MatchString(code)

	// Basic validation: should have VHDL keywords and some structure
	return hasEntityOrArchitecture || hasBeginEnd || hasSignalOrPort
}

// validateSafeText validates that text doesn't contain dangerous patterns
func (cv *CustomValidator) validateSafeText(fl validator.FieldLevel) bool {
	text := fl.Field().String()

	// Check for dangerous patterns
	for _, pattern := range dangerousPatterns {
		if pattern.MatchString(text) {
			return false
		}
	}

	return true
}

// validateNoSQLInjection validates that text doesn't contain SQL injection patterns
func (cv *CustomValidator) validateNoSQLInjection(fl validator.FieldLevel) bool {
	text := fl.Field().String()

	// Check for SQL injection patterns
	for _, pattern := range sqlInjectionPatterns {
		if pattern.MatchString(text) {
			return false
		}
	}

	return true
}

// validateMeaningfulPrompt validates that prompt contains meaningful content
func (cv *CustomValidator) validateMeaningfulPrompt(fl validator.FieldLevel) bool {
	prompt := strings.TrimSpace(fl.Field().String())
	if len(prompt) < 10 {
		return false
	}

	// Check for meaningful content (not just repeated characters)
	uniqueChars := make(map[rune]bool)
	for _, char := range strings.ToLower(strings.ReplaceAll(prompt, " ", "")) {
		uniqueChars[char] = true
	}

	if len(uniqueChars) < 5 {
		return false
	}

	// Check for excessive repetition
	words := strings.Fields(strings.ToLower(prompt))
	if len(words) == 0 {
		return false
	}

	wordCounts := make(map[string]int)
	for _, word := range words {
		wordCounts[word]++
	}

	maxCount := 0
	for _, count := range wordCounts {
		if count > maxCount {
			maxCount = count
		}
	}

	// If any word appears more than 30% of the time, it's excessive repetition
	return float64(maxCount) <= float64(len(words))*0.3
}

// validateModelName validates AI model name format
func (cv *CustomValidator) validateModelName(fl validator.FieldLevel) bool {
	modelName := fl.Field().String()
	if modelName == "" {
		return false
	}

	// Model name should contain only alphanumeric characters, hyphens, underscores, and dots
	matched, _ := regexp.MatchString(`^[a-zA-Z0-9._-]+$`, modelName)
	return matched
}

// validateBalancedDelimiters validates that delimiters are balanced
func (cv *CustomValidator) validateBalancedDelimiters(fl validator.FieldLevel) bool {
	code := fl.Field().String()

	// Check parentheses
	if !isBalanced(code, '(', ')') {
		return false
	}

	// Check square brackets
	if !isBalanced(code, '[', ']') {
		return false
	}

	// Check curly braces (less common in VHDL but still check)
	if !isBalanced(code, '{', '}') {
		return false
	}

	return true
}

// Helper functions

// isBalanced checks if delimiters are balanced in the text
func isBalanced(text string, open, close rune) bool {
	count := 0
	for _, char := range text {
		if char == open {
			count++
		} else if char == close {
			count--
			if count < 0 {
				return false
			}
		}
	}
	return count == 0
}

// sanitizeStruct recursively sanitizes string fields in a struct
func (cv *CustomValidator) sanitizeStruct(s interface{}) interface{} {
	// This is a simplified implementation
	// In a real implementation, you'd use reflection to handle different struct types
	// For now, we'll handle the specific request types we know about

	switch v := s.(type) {
	case *GenerateCodeRequest:
		return &GenerateCodeRequest{
			Prompt:    cv.SanitizeInput(v.Prompt),
			Model:     cv.SanitizeInput(v.Model),
			Context:   cv.SanitizeInput(v.Context),
			UserID:    cv.SanitizeInput(v.UserID),
			SessionID: cv.SanitizeInput(v.SessionID),
		}
	case *ExplainCodeRequest:
		return &ExplainCodeRequest{
			Code:      cv.SanitizeInput(v.Code),
			Model:     cv.SanitizeInput(v.Model),
			Context:   cv.SanitizeInput(v.Context),
			Focus:     cv.SanitizeInput(v.Focus),
			UserID:    cv.SanitizeInput(v.UserID),
			SessionID: cv.SanitizeInput(v.SessionID),
		}
	case *ModifyCodeRequest:
		return &ModifyCodeRequest{
			OriginalCode:       cv.SanitizeInput(v.OriginalCode),
			ModificationPrompt: cv.SanitizeInput(v.ModificationPrompt),
			Model:              cv.SanitizeInput(v.Model),
			Context:            cv.SanitizeInput(v.Context),
			UserID:             cv.SanitizeInput(v.UserID),
			SessionID:          cv.SanitizeInput(v.SessionID),
		}
	default:
		return s
	}
}

// getErrorMessage returns a user-friendly error message for validation errors
func (cv *CustomValidator) getErrorMessage(err validator.FieldError) string {
	switch err.Tag() {
	case "required":
		return fmt.Sprintf("%s is required", err.Field())
	case "min":
		return fmt.Sprintf("%s must be at least %s characters long", err.Field(), err.Param())
	case "max":
		return fmt.Sprintf("%s must be less than %s characters long", err.Field(), err.Param())
	case "vhdl_code":
		return fmt.Sprintf("%s does not contain valid VHDL syntax", err.Field())
	case "safe_text":
		return fmt.Sprintf("%s contains potentially dangerous content", err.Field())
	case "no_sql_injection":
		return fmt.Sprintf("%s contains potentially malicious patterns", err.Field())
	case "meaningful_prompt":
		return fmt.Sprintf("%s should contain meaningful description", err.Field())
	case "model_name":
		return fmt.Sprintf("%s contains invalid characters", err.Field())
	case "balanced_delimiters":
		return fmt.Sprintf("%s has unbalanced delimiters", err.Field())
	default:
		return fmt.Sprintf("%s is invalid", err.Field())
	}
}

// getErrorCode returns a machine-readable error code for validation errors
func (cv *CustomValidator) getErrorCode(err validator.FieldError) string {
	switch err.Tag() {
	case "required":
		return "REQUIRED"
	case "min":
		return "MIN_LENGTH"
	case "max":
		return "MAX_LENGTH"
	case "vhdl_code":
		return "INVALID_VHDL_SYNTAX"
	case "safe_text":
		return "UNSAFE_CONTENT"
	case "no_sql_injection":
		return "MALICIOUS_CONTENT"
	case "meaningful_prompt":
		return "INSUFFICIENT_CONTENT"
	case "model_name":
		return "INVALID_FORMAT"
	case "balanced_delimiters":
		return "UNBALANCED_DELIMITERS"
	default:
		return "INVALID"
	}
}

// Request types for validation (these should match the handler types)
type GenerateCodeRequest struct {
	Prompt    string `json:"prompt" validate:"required,min=10,max=5000,meaningful_prompt,safe_text,no_sql_injection"`
	Model     string `json:"model" validate:"required,model_name"`
	Context   string `json:"context,omitempty" validate:"max=2000,safe_text,no_sql_injection"`
	UserID    string `json:"userId,omitempty" validate:"max=100,safe_text"`
	SessionID string `json:"sessionId,omitempty" validate:"max=100,safe_text"`
}

type ExplainCodeRequest struct {
	Code      string `json:"code" validate:"required,min=1,max=10000,vhdl_code,balanced_delimiters,safe_text"`
	Model     string `json:"model" validate:"required,model_name"`
	Context   string `json:"context,omitempty" validate:"max=2000,safe_text,no_sql_injection"`
	Focus     string `json:"focus,omitempty" validate:"max=500,safe_text"`
	UserID    string `json:"userId,omitempty" validate:"max=100,safe_text"`
	SessionID string `json:"sessionId,omitempty" validate:"max=100,safe_text"`
}

type ModifyCodeRequest struct {
	OriginalCode       string `json:"originalCode" validate:"required,min=1,max=10000,vhdl_code,balanced_delimiters,safe_text"`
	ModificationPrompt string `json:"modificationPrompt" validate:"required,min=5,max=1000,meaningful_prompt,safe_text,no_sql_injection"`
	Model              string `json:"model" validate:"required,model_name"`
	Context            string `json:"context,omitempty" validate:"max=2000,safe_text,no_sql_injection"`
	UserID             string `json:"userId,omitempty" validate:"max=100,safe_text"`
	SessionID          string `json:"sessionId,omitempty" validate:"max=100,safe_text"`
}
