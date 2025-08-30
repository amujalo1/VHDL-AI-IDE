package validation

import (
	"reflect"
	"testing"

	"github.com/stretchr/testify/assert"
)

func TestCustomValidator_SanitizeInput(t *testing.T) {
	validator := NewCustomValidator()

	tests := []struct {
		name     string
		input    string
		expected string
	}{
		{
			name:     "Remove script tags",
			input:    `<script>alert("xss")</script>Hello World`,
			expected: "Hello World",
		},
		{
			name:     "Remove javascript URLs",
			input:    "javascript:alert('xss')",
			expected: "alert('xss')",
		},
		{
			name:     "Remove SQL injection patterns",
			input:    "SELECT * FROM users; DROP TABLE users;",
			expected: "users; users;",
		},
		{
			name:     "Normalize whitespace",
			input:    "  Hello    World  \n\n  ",
			expected: "Hello World",
		},
		{
			name:     "Handle empty input",
			input:    "",
			expected: "",
		},
		{
			name:     "Preserve valid VHDL code",
			input:    "entity test is port(clk : in std_logic); end entity;",
			expected: "entity test is port(clk : in std_logic); end entity;",
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			result := validator.SanitizeInput(tt.input)
			assert.Equal(t, tt.expected, result)
		})
	}
}

func TestCustomValidator_ValidateVHDLCode(t *testing.T) {
	validator := NewCustomValidator()

	tests := []struct {
		name       string
		code       string
		shouldPass bool
	}{
		{
			name: "Valid VHDL entity",
			code: `entity test_entity is
				port (
					clk : in std_logic;
					data : out std_logic_vector(7 downto 0)
				);
			end entity;`,
			shouldPass: true,
		},
		{
			name: "Valid VHDL architecture",
			code: `architecture behavioral of test_entity is
			begin
				process(clk)
				begin
					if rising_edge(clk) then
						data <= "00000000";
					end if;
				end process;
			end architecture;`,
			shouldPass: true,
		},
		{
			name:       "Valid signal declaration",
			code:       `signal test : std_logic := '0';`,
			shouldPass: true,
		},
		{
			name:       "Invalid non-VHDL code",
			code:       `console.log("Hello World");`,
			shouldPass: false,
		},
		{
			name:       "Empty code",
			code:       "",
			shouldPass: false,
		},
		{
			name:       "Only whitespace",
			code:       "   \n\t  ",
			shouldPass: false,
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			// Create a mock field level for testing
			mockField := &mockFieldLevel{value: tt.code}
			result := validator.validateVHDLCode(mockField)
			assert.Equal(t, tt.shouldPass, result)
		})
	}
}

func TestCustomValidator_ValidateSafeText(t *testing.T) {
	validator := NewCustomValidator()

	tests := []struct {
		name       string
		text       string
		shouldPass bool
	}{
		{
			name:       "Safe text",
			text:       "This is safe text",
			shouldPass: true,
		},
		{
			name:       "VHDL code",
			text:       "entity test is port(clk : in std_logic); end entity;",
			shouldPass: true,
		},
		{
			name:       "Script tag",
			text:       `<script>alert("xss")</script>`,
			shouldPass: false,
		},
		{
			name:       "JavaScript URL",
			text:       "javascript:alert('xss')",
			shouldPass: false,
		},
		{
			name:       "Event handler",
			text:       `<div onclick="alert('xss')">`,
			shouldPass: false,
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			mockField := &mockFieldLevel{value: tt.text}
			result := validator.validateSafeText(mockField)
			assert.Equal(t, tt.shouldPass, result)
		})
	}
}

func TestCustomValidator_ValidateNoSQLInjection(t *testing.T) {
	validator := NewCustomValidator()

	tests := []struct {
		name       string
		text       string
		shouldPass bool
	}{
		{
			name:       "Safe text",
			text:       "This is safe text",
			shouldPass: true,
		},
		{
			name:       "VHDL code",
			text:       "entity test is port(clk : in std_logic); end entity;",
			shouldPass: true,
		},
		{
			name:       "SQL SELECT",
			text:       "SELECT * FROM users",
			shouldPass: false,
		},
		{
			name:       "SQL injection attempt",
			text:       "'; DROP TABLE users; --",
			shouldPass: false,
		},
		{
			name:       "SQL comment injection",
			text:       "input'; DROP TABLE users; --",
			shouldPass: false,
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			mockField := &mockFieldLevel{value: tt.text}
			result := validator.validateNoSQLInjection(mockField)
			assert.Equal(t, tt.shouldPass, result)
		})
	}
}

func TestCustomValidator_ValidateMeaningfulPrompt(t *testing.T) {
	validator := NewCustomValidator()

	tests := []struct {
		name       string
		prompt     string
		shouldPass bool
	}{
		{
			name:       "Good prompt",
			prompt:     "Create a 4-bit counter with synchronous reset and enable signal",
			shouldPass: true,
		},
		{
			name:       "Short prompt",
			prompt:     "short",
			shouldPass: false,
		},
		{
			name:       "Repetitive prompt",
			prompt:     "test test test test test test test test test test",
			shouldPass: false,
		},
		{
			name:       "Low diversity prompt",
			prompt:     "aaaaaaaaaa",
			shouldPass: false,
		},
		{
			name:       "Empty prompt",
			prompt:     "",
			shouldPass: false,
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			mockField := &mockFieldLevel{value: tt.prompt}
			result := validator.validateMeaningfulPrompt(mockField)
			assert.Equal(t, tt.shouldPass, result)
		})
	}
}

func TestCustomValidator_ValidateModelName(t *testing.T) {
	validator := NewCustomValidator()

	tests := []struct {
		name       string
		modelName  string
		shouldPass bool
	}{
		{
			name:       "Valid model name",
			modelName:  "gpt-4",
			shouldPass: true,
		},
		{
			name:       "Valid model with underscore",
			modelName:  "claude_3",
			shouldPass: true,
		},
		{
			name:       "Valid model with dots",
			modelName:  "model.v1.0",
			shouldPass: true,
		},
		{
			name:       "Invalid model with spaces",
			modelName:  "model with spaces",
			shouldPass: false,
		},
		{
			name:       "Invalid model with special chars",
			modelName:  "model@invalid",
			shouldPass: false,
		},
		{
			name:       "Empty model name",
			modelName:  "",
			shouldPass: false,
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			mockField := &mockFieldLevel{value: tt.modelName}
			result := validator.validateModelName(mockField)
			assert.Equal(t, tt.shouldPass, result)
		})
	}
}

func TestCustomValidator_ValidateBalancedDelimiters(t *testing.T) {
	validator := NewCustomValidator()

	tests := []struct {
		name       string
		code       string
		shouldPass bool
	}{
		{
			name: "Balanced parentheses",
			code: `entity test is
				port (
					clk : in std_logic
				);
			end entity;`,
			shouldPass: true,
		},
		{
			name:       "Balanced brackets",
			code:       `signal data : std_logic_vector[7:0];`,
			shouldPass: true,
		},
		{
			name: "Unbalanced parentheses",
			code: `entity test is
				port (
					clk : in std_logic
				;
			end entity;`,
			shouldPass: false,
		},
		{
			name:       "Unbalanced brackets",
			code:       `signal data : std_logic_vector[7:0;`,
			shouldPass: false,
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			mockField := &mockFieldLevel{value: tt.code}
			result := validator.validateBalancedDelimiters(mockField)
			assert.Equal(t, tt.shouldPass, result)
		})
	}
}

func TestCustomValidator_Validate(t *testing.T) {
	validator := NewCustomValidator()

	t.Run("Valid GenerateCodeRequest", func(t *testing.T) {
		req := &GenerateCodeRequest{
			Prompt:    "Create a simple AND gate with two inputs",
			Model:     "gpt-4",
			Context:   "Educational example",
			UserID:    "user123",
			SessionID: "session456",
		}

		result := validator.Validate(req)
		assert.True(t, result.IsValid)
		assert.Empty(t, result.Errors)
	})

	t.Run("Invalid GenerateCodeRequest - short prompt", func(t *testing.T) {
		req := &GenerateCodeRequest{
			Prompt: "short",
			Model:  "gpt-4",
		}

		result := validator.Validate(req)
		assert.False(t, result.IsValid)
		assert.NotEmpty(t, result.Errors)

		// Check for specific validation errors
		hasMinLengthError := false
		for _, err := range result.Errors {
			if err.Tag == "min" {
				hasMinLengthError = true
				break
			}
		}
		assert.True(t, hasMinLengthError)
	})

	t.Run("Valid ExplainCodeRequest", func(t *testing.T) {
		req := &ExplainCodeRequest{
			Code:  "entity test is port(clk : in std_logic); end entity;",
			Model: "claude-3",
		}

		result := validator.Validate(req)
		assert.True(t, result.IsValid)
		assert.Empty(t, result.Errors)
	})

	t.Run("Invalid ExplainCodeRequest - non-VHDL code", func(t *testing.T) {
		req := &ExplainCodeRequest{
			Code:  "console.log('not vhdl');",
			Model: "gpt-4",
		}

		result := validator.Validate(req)
		assert.False(t, result.IsValid)
		assert.NotEmpty(t, result.Errors)
	})

	t.Run("Valid ModifyCodeRequest", func(t *testing.T) {
		req := &ModifyCodeRequest{
			OriginalCode:       "entity test is port(clk : in std_logic); end entity;",
			ModificationPrompt: "Add a reset signal",
			Model:              "gpt-4",
		}

		result := validator.Validate(req)
		assert.True(t, result.IsValid)
		assert.Empty(t, result.Errors)
	})
}

func TestCustomValidator_ValidateAndSanitize(t *testing.T) {
	validator := NewCustomValidator()

	t.Run("Sanitize and validate request", func(t *testing.T) {
		req := &GenerateCodeRequest{
			Prompt: "  Create a 4-bit counter with reset <script>alert('xss')</script>  ",
			Model:  "gpt-4",
		}

		sanitized, result := validator.ValidateAndSanitize(req)

		// Check sanitization
		sanitizedReq := sanitized.(*GenerateCodeRequest)
		assert.Equal(t, "Create a 4-bit counter with reset", sanitizedReq.Prompt)

		// Check validation
		assert.True(t, result.IsValid)
		assert.Empty(t, result.Errors)
	})
}

// Helper functions and mocks

// mockFieldLevel implements validator.FieldLevel for testing
type mockFieldLevel struct {
	value string
}

func (m *mockFieldLevel) Top() reflect.Value {
	return reflect.Value{}
}

func (m *mockFieldLevel) Parent() reflect.Value {
	return reflect.Value{}
}

func (m *mockFieldLevel) Field() reflect.Value {
	return reflect.ValueOf(m.value)
}

func (m *mockFieldLevel) FieldName() string {
	return "test_field"
}

func (m *mockFieldLevel) StructFieldName() string {
	return "TestField"
}

func (m *mockFieldLevel) Param() string {
	return ""
}

func (m *mockFieldLevel) GetTag() string {
	return ""
}

func (m *mockFieldLevel) ExtractType(field reflect.Value) (reflect.Value, reflect.Kind, bool) {
	return reflect.Value{}, reflect.String, false
}

func (m *mockFieldLevel) GetStructFieldOK() (reflect.Value, reflect.Kind, bool) {
	return reflect.Value{}, reflect.String, false
}

func (m *mockFieldLevel) GetStructFieldOKAdvanced(val reflect.Value, namespace string) (reflect.Value, reflect.Kind, bool) {
	return reflect.Value{}, reflect.String, false
}

func (m *mockFieldLevel) GetStructFieldOK2() (reflect.Value, reflect.Kind, bool, bool) {
	return reflect.Value{}, reflect.String, false, false
}

func (m *mockFieldLevel) GetStructFieldOKAdvanced2(val reflect.Value, namespace string) (reflect.Value, reflect.Kind, bool, bool) {
	return reflect.Value{}, reflect.String, false, false
}
