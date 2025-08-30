# VHDL AI IDE API Documentation

This document describes the REST API endpoints for the VHDL AI IDE backend service.

## Table of Contents

- [Base URL](#base-url)
- [Authentication](#authentication)
- [Response Format](#response-format)
- [Error Handling](#error-handling)
- [Endpoints](#endpoints)
  - [Health Check](#health-check)
  - [AI Models](#ai-models)
  - [Code Generation](#code-generation)
  - [Code Explanation](#code-explanation)
  - [Code Modification](#code-modification)
- [Rate Limiting](#rate-limiting)
- [Examples](#examples)

## Base URL

```
http://localhost:8081/api
```

For production deployments, replace `localhost:8081` with your server's domain and port.

## Authentication

Currently, the API does not require authentication. All endpoints are publicly accessible.

**Note**: In production deployments, consider implementing authentication and authorization mechanisms.

## Response Format

All API responses follow a consistent JSON format:

### Success Response

```json
{
  "success": true,
  "data": {
    // Response data here
  }
}
```

### Error Response

```json
{
  "success": false,
  "error": {
    "code": "ERROR_CODE",
    "message": "Human-readable error message",
    "details": "Additional error details (optional)"
  }
}
```

## Error Handling

### HTTP Status Codes

- `200 OK` - Request successful
- `400 Bad Request` - Invalid request data
- `404 Not Found` - Endpoint not found
- `429 Too Many Requests` - Rate limit exceeded
- `500 Internal Server Error` - Server error
- `503 Service Unavailable` - AI provider unavailable

### Error Codes

- `VALIDATION_ERROR` - Request validation failed
- `AI_PROVIDER_ERROR` - AI service error
- `RATE_LIMIT_EXCEEDED` - Too many requests
- `INTERNAL_ERROR` - Server internal error
- `SERVICE_UNAVAILABLE` - Service temporarily unavailable

## Endpoints

### Health Check

Check if the API service is running and healthy.

**Endpoint**: `GET /health`

**Response**:
```json
{
  "success": true,
  "data": {
    "status": "healthy",
    "timestamp": "2024-01-15T10:30:00Z",
    "version": "1.0.0",
    "uptime": "2h30m15s"
  }
}
```

### AI Models

Get list of available AI models and their status.

**Endpoint**: `GET /v1/models`

**Response**:
```json
{
  "success": true,
  "data": {
    "models": [
      {
        "id": "groq",
        "name": "Groq",
        "provider": "groq",
        "isAvailable": true,
        "description": "Fast inference AI model"
      },
      {
        "id": "claude",
        "name": "Claude",
        "provider": "anthropic",
        "isAvailable": true,
        "description": "Anthropic's Claude AI model"
      },
      {
        "id": "gpt-4",
        "name": "GPT-4",
        "provider": "openai",
        "isAvailable": true,
        "description": "OpenAI's GPT-4 model"
      },
      {
        "id": "grok",
        "name": "Grok",
        "provider": "x.ai",
        "isAvailable": false,
        "description": "X.AI's Grok model"
      }
    ]
  }
}
```

### Code Generation

Generate VHDL design and testbench code from a natural language description.

**Endpoint**: `POST /v1/generate`

**Request Body**:
```json
{
  "prompt": "Create a 4-bit counter with enable and reset signals",
  "model": "groq"
}
```

**Request Parameters**:
- `prompt` (string, required): Natural language description of the VHDL logic (10-5000 characters)
- `model` (string, required): AI model ID to use for generation

**Response**:
```json
{
  "success": true,
  "data": {
    "design": "-- 4-bit Counter Design\nlibrary IEEE;\nuse IEEE.STD_LOGIC_1164.ALL;\nuse IEEE.NUMERIC_STD.ALL;\n\nentity counter_4bit is\n    Port (\n        clk : in STD_LOGIC;\n        reset : in STD_LOGIC;\n        enable : in STD_LOGIC;\n        count : out STD_LOGIC_VECTOR(3 downto 0)\n    );\nend counter_4bit;\n\narchitecture Behavioral of counter_4bit is\n    signal count_reg : unsigned(3 downto 0) := (others => '0');\nbegin\n    process(clk, reset)\n    begin\n        if reset = '1' then\n            count_reg <= (others => '0');\n        elsif rising_edge(clk) then\n            if enable = '1' then\n                count_reg <= count_reg + 1;\n            end if;\n        end if;\n    end process;\n    \n    count <= std_logic_vector(count_reg);\nend Behavioral;",
    "testbench": "-- 4-bit Counter Testbench\nlibrary IEEE;\nuse IEEE.STD_LOGIC_1164.ALL;\nuse IEEE.NUMERIC_STD.ALL;\n\nentity tb_counter_4bit is\nend tb_counter_4bit;\n\narchitecture Behavioral of tb_counter_4bit is\n    component counter_4bit\n        Port (\n            clk : in STD_LOGIC;\n            reset : in STD_LOGIC;\n            enable : in STD_LOGIC;\n            count : out STD_LOGIC_VECTOR(3 downto 0)\n        );\n    end component;\n    \n    signal clk : STD_LOGIC := '0';\n    signal reset : STD_LOGIC := '0';\n    signal enable : STD_LOGIC := '0';\n    signal count : STD_LOGIC_VECTOR(3 downto 0);\n    \n    constant clk_period : time := 10 ns;\n    \nbegin\n    uut: counter_4bit port map (\n        clk => clk,\n        reset => reset,\n        enable => enable,\n        count => count\n    );\n    \n    clk_process: process\n    begin\n        clk <= '0';\n        wait for clk_period/2;\n        clk <= '1';\n        wait for clk_period/2;\n    end process;\n    \n    stim_proc: process\n    begin\n        reset <= '1';\n        wait for 20 ns;\n        reset <= '0';\n        enable <= '1';\n        wait for 200 ns;\n        enable <= '0';\n        wait for 50 ns;\n        enable <= '1';\n        wait for 100 ns;\n        wait;\n    end process;\nend Behavioral;",
    "model": "groq"
  }
}
```

### Code Explanation

Get a detailed explanation of a VHDL code section.

**Endpoint**: `POST /v1/explain`

**Request Body**:
```json
{
  "code": "signal count_reg : unsigned(3 downto 0) := (others => '0');",
  "model": "groq",
  "context": "This is part of a 4-bit counter implementation"
}
```

**Request Parameters**:
- `code` (string, required): VHDL code to explain (1-10000 characters)
- `model` (string, required): AI model ID to use for explanation
- `context` (string, optional): Additional context about the code

**Response**:
```json
{
  "success": true,
  "data": {
    "explanation": "This line declares a signal named 'count_reg' of type 'unsigned' with a width of 4 bits (3 downto 0). The signal is initialized to all zeros using the 'others' keyword. In VHDL:\n\n- 'signal' declares a signal that can carry values between processes\n- 'unsigned' is a type from IEEE.NUMERIC_STD that represents unsigned binary numbers\n- '(3 downto 0)' specifies a 4-bit vector with bit 3 as MSB and bit 0 as LSB\n- ':= (others => '0')' initializes all bits to '0'\n\nThis signal is typically used as an internal register to store the current count value in a counter implementation.",
    "model": "groq"
  }
}
```

### Code Modification

Modify a section of VHDL code based on natural language instructions.

**Endpoint**: `POST /v1/modify`

**Request Body**:
```json
{
  "originalCode": "signal count_reg : unsigned(3 downto 0) := (others => '0');",
  "modificationPrompt": "Change this to an 8-bit counter",
  "model": "groq",
  "context": "This is part of a counter implementation"
}
```

**Request Parameters**:
- `originalCode` (string, required): Original VHDL code to modify (1-10000 characters)
- `modificationPrompt` (string, required): Instructions for modification (5-1000 characters)
- `model` (string, required): AI model ID to use for modification
- `context` (string, optional): Additional context about the code

**Response**:
```json
{
  "success": true,
  "data": {
    "modifiedCode": "signal count_reg : unsigned(7 downto 0) := (others => '0');",
    "model": "groq"
  }
}
```

## Rate Limiting

The API implements rate limiting to prevent abuse:

- **Default limit**: 60 requests per minute per IP address
- **Burst limit**: Up to 20 requests in a short burst
- **Headers**: Rate limit information is included in response headers:
  - `X-RateLimit-Limit`: Maximum requests per window
  - `X-RateLimit-Remaining`: Remaining requests in current window
  - `X-RateLimit-Reset`: Time when the rate limit resets

When rate limit is exceeded, the API returns:

```json
{
  "success": false,
  "error": {
    "code": "RATE_LIMIT_EXCEEDED",
    "message": "Rate limit exceeded. Please try again later.",
    "details": "Maximum 60 requests per minute allowed"
  }
}
```

## Examples

### Complete Code Generation Workflow

```bash
# 1. Check API health
curl -X GET http://localhost:8081/api/health

# 2. Get available models
curl -X GET http://localhost:8081/api/v1/models

# 3. Generate code
curl -X POST http://localhost:8081/api/v1/generate \
  -H "Content-Type: application/json" \
  -d '{
    "prompt": "Create a simple AND gate with two inputs",
    "model": "groq"
  }'

# 4. Explain generated code
curl -X POST http://localhost:8081/api/v1/explain \
  -H "Content-Type: application/json" \
  -d '{
    "code": "entity and_gate is\n    Port (\n        a : in STD_LOGIC;\n        b : in STD_LOGIC;\n        y : out STD_LOGIC\n    );\nend and_gate;",
    "model": "groq"
  }'

# 5. Modify code
curl -X POST http://localhost:8081/api/v1/modify \
  -H "Content-Type: application/json" \
  -d '{
    "originalCode": "y <= a and b;",
    "modificationPrompt": "Change this to a NAND gate",
    "model": "groq"
  }'
```

### JavaScript/TypeScript Example

```typescript
const API_BASE_URL = 'http://localhost:8081/api';

// Generate VHDL code
async function generateCode(prompt: string, model: string) {
  const response = await fetch(`${API_BASE_URL}/v1/generate`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      prompt,
      model,
    }),
  });

  const result = await response.json();
  
  if (!result.success) {
    throw new Error(result.error.message);
  }
  
  return result.data;
}

// Usage
try {
  const code = await generateCode(
    'Create a 2-to-1 multiplexer',
    'groq'
  );
  console.log('Design:', code.design);
  console.log('Testbench:', code.testbench);
} catch (error) {
  console.error('Error:', error.message);
}
```

### Python Example

```python
import requests
import json

API_BASE_URL = 'http://localhost:8081/api'

def generate_code(prompt, model):
    """Generate VHDL code using the API"""
    url = f'{API_BASE_URL}/v1/generate'
    data = {
        'prompt': prompt,
        'model': model
    }
    
    response = requests.post(url, json=data)
    result = response.json()
    
    if not result['success']:
        raise Exception(result['error']['message'])
    
    return result['data']

# Usage
try:
    code = generate_code(
        'Create a D flip-flop with asynchronous reset',
        'groq'
    )
    print('Design:', code['design'])
    print('Testbench:', code['testbench'])
except Exception as e:
    print('Error:', str(e))
```

## Testing the API

### Using curl

```bash
# Test all endpoints
./scripts/test-api.sh

# Or test individually
curl -X GET http://localhost:8081/api/health
curl -X GET http://localhost:8081/api/v1/models
```

### Using Postman

1. Import the API collection (if available)
2. Set base URL to `http://localhost:8081/api`
3. Test each endpoint with sample data

### Using the Frontend

The easiest way to test the API is through the frontend interface:

1. Start the development servers
2. Open http://localhost:3000
3. Try generating, explaining, and modifying code
4. Monitor the network tab in browser dev tools

## API Versioning

The API uses URL-based versioning:

- Current version: `v1`
- Base path: `/api/v1/`
- Future versions will use `/api/v2/`, etc.

## Support

For API support:

1. Check the server logs for error details
2. Verify your request format matches the documentation
3. Test with different AI models if one is unavailable
4. Check rate limiting headers if requests are failing
5. Ensure AI provider API keys are configured correctly

---

**Note**: This API is designed for development and testing. For production use, implement proper authentication, authorization, and monitoring.