/**
 * Mock API responses for consistent testing
 */

import { 
  GenerateCodeResponse, 
  ExplainCodeResponse, 
  ModifyCodeResponse, 
  GetModelsResponse, 
  HealthResponse 
} from '../../types/api';
import { AIModel } from '../../types/ai';

// Mock AI Models
export const mockAIModels: AIModel[] = [
  {
    id: 'groq-llama-70b',
    name: 'Llama 3.1 70B',
    provider: 'groq',
    isAvailable: true,
  },
  {
    id: 'openai-gpt4',
    name: 'GPT-4',
    provider: 'openai',
    isAvailable: true,
  },
  {
    id: 'claude-sonnet',
    name: 'Claude 3.5 Sonnet',
    provider: 'claude',
    isAvailable: false,
  },
  {
    id: 'grok-beta',
    name: 'Grok Beta',
    provider: 'grok',
    isAvailable: true,
  },
];

// Mock VHDL Code Examples
export const mockVHDLCode = {
  simpleEntity: `entity counter is
    port (
        clk : in std_logic;
        reset : in std_logic;
        count : out std_logic_vector(7 downto 0)
    );
end counter;`,
  
  simpleArchitecture: `architecture behavioral of counter is
    signal count_reg : std_logic_vector(7 downto 0) := (others => '0');
begin
    process(clk, reset)
    begin
        if reset = '1' then
            count_reg <= (others => '0');
        elsif rising_edge(clk) then
            count_reg <= count_reg + 1;
        end if;
    end process;
    
    count <= count_reg;
end behavioral;`,
  
  testbench: `entity counter_tb is
end counter_tb;

architecture testbench of counter_tb is
    component counter
        port (
            clk : in std_logic;
            reset : in std_logic;
            count : out std_logic_vector(7 downto 0)
        );
    end component;
    
    signal clk : std_logic := '0';
    signal reset : std_logic := '0';
    signal count : std_logic_vector(7 downto 0);
    
    constant clk_period : time := 10 ns;
begin
    uut: counter port map (
        clk => clk,
        reset => reset,
        count => count
    );
    
    clk_process: process
    begin
        clk <= '0';
        wait for clk_period/2;
        clk <= '1';
        wait for clk_period/2;
    end process;
    
    stim_proc: process
    begin
        reset <= '1';
        wait for 100 ns;
        reset <= '0';
        wait for 1000 ns;
        wait;
    end process;
end testbench;`,
};

// Mock API Responses
export const mockGenerateCodeResponse: GenerateCodeResponse = {
  success: true,
  data: {
    design: mockVHDLCode.simpleEntity + '\n\n' + mockVHDLCode.simpleArchitecture,
    testbench: mockVHDLCode.testbench,
    model: 'groq-llama-70b',
  },
};

export const mockExplainCodeResponse: ExplainCodeResponse = {
  success: true,
  data: {
    explanation: `This VHDL code defines a simple 8-bit counter with the following components:

1. **Entity Declaration**: Defines the interface with three ports:
   - \`clk\`: Clock input signal
   - \`reset\`: Asynchronous reset signal
   - \`count\`: 8-bit output vector for the counter value

2. **Architecture**: Implements the counter behavior:
   - Uses a process sensitive to clock and reset
   - On reset, counter is cleared to zero
   - On rising clock edge, counter increments by 1
   - Counter wraps around after reaching maximum value (255)

This is a fundamental building block in digital design, commonly used for timing, addressing, and control applications.`,
    model: 'groq-llama-70b',
  },
};

export const mockModifyCodeResponse: ModifyCodeResponse = {
  success: true,
  data: {
    modifiedCode: `entity counter is
    port (
        clk : in std_logic;
        reset : in std_logic;
        enable : in std_logic;  -- Added enable signal
        count : out std_logic_vector(7 downto 0)
    );
end counter;

architecture behavioral of counter is
    signal count_reg : std_logic_vector(7 downto 0) := (others => '0');
begin
    process(clk, reset)
    begin
        if reset = '1' then
            count_reg <= (others => '0');
        elsif rising_edge(clk) and enable = '1' then  -- Added enable condition
            count_reg <= count_reg + 1;
        end if;
    end process;
    
    count <= count_reg;
end behavioral;`,
    model: 'groq-llama-70b',
  },
};

export const mockGetModelsResponse: GetModelsResponse = {
  success: true,
  data: mockAIModels,
};

export const mockHealthResponse: HealthResponse = {
  success: true,
  data: {
    status: 'healthy',
    timestamp: new Date('2024-01-01T12:00:00Z'),
    services: [
      { name: 'groq', status: 'healthy', responseTime: 150 },
      { name: 'openai', status: 'healthy', responseTime: 200 },
      { name: 'claude', status: 'unhealthy', responseTime: 0 },
      { name: 'grok', status: 'healthy', responseTime: 180 },
    ],
    uptime: 86400000, // 24 hours in milliseconds
  },
};

// Error Responses
export const mockErrorResponse = {
  success: false,
  error: 'API request failed',
};

export const mockNetworkError = new Error('Network Error');
export const mockTimeoutError = new Error('Request timeout');
export const mockValidationError = {
  success: false,
  error: 'Validation failed: prompt is required',
};

// Mock API Service Functions
export const createMockApiServices = () => ({
  generateCode: jest.fn().mockResolvedValue(mockGenerateCodeResponse),
  explainCode: jest.fn().mockResolvedValue(mockExplainCodeResponse),
  modifyCode: jest.fn().mockResolvedValue(mockModifyCodeResponse),
  getModels: jest.fn().mockResolvedValue(mockGetModelsResponse),
  getHealth: jest.fn().mockResolvedValue(mockHealthResponse),
});

// Test Scenarios
export const testScenarios = {
  // Successful workflows
  successfulGeneration: {
    prompt: 'Create a simple 8-bit counter',
    expectedModel: 'groq-llama-70b',
    expectedResponse: mockGenerateCodeResponse,
  },
  
  successfulExplanation: {
    code: mockVHDLCode.simpleEntity,
    expectedModel: 'groq-llama-70b',
    expectedResponse: mockExplainCodeResponse,
  },
  
  successfulModification: {
    originalCode: mockVHDLCode.simpleEntity,
    modificationPrompt: 'Add an enable signal',
    expectedModel: 'groq-llama-70b',
    expectedResponse: mockModifyCodeResponse,
  },
  
  // Error scenarios
  networkError: {
    prompt: 'Create a counter',
    error: mockNetworkError,
  },
  
  validationError: {
    prompt: '', // Empty prompt should cause validation error
    error: mockValidationError,
  },
  
  apiError: {
    prompt: 'Create a counter',
    error: mockErrorResponse,
  },
  
  // Edge cases
  longPrompt: {
    prompt: 'A'.repeat(5000), // Very long prompt
    expectedModel: 'groq-llama-70b',
  },
  
  complexCode: {
    code: mockVHDLCode.simpleEntity + '\n\n' + mockVHDLCode.simpleArchitecture,
    expectedModel: 'groq-llama-70b',
  },
  
  unavailableModel: {
    prompt: 'Create a counter',
    model: 'claude-sonnet', // This model is marked as unavailable
    expectedError: 'Selected model is not available',
  },
};

// Helper functions for testing
export const createTestQueryClient = () => {
  const { QueryClient } = require('@tanstack/react-query');
  return new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
        cacheTime: 0,
      },
      mutations: {
        retry: false,
      },
    },
  });
};

export const waitForApiCall = (mockFn: jest.Mock, timeout = 5000) => {
  return new Promise((resolve, reject) => {
    const startTime = Date.now();
    const checkCall = () => {
      if (mockFn.mock.calls.length > 0) {
        resolve(mockFn.mock.calls[0]);
      } else if (Date.now() - startTime > timeout) {
        reject(new Error('API call timeout'));
      } else {
        setTimeout(checkCall, 10);
      }
    };
    checkCall();
  });
};

export const mockLocalStorage = () => {
  const store: Record<string, string> = {};
  
  return {
    getItem: jest.fn((key: string) => store[key] || null),
    setItem: jest.fn((key: string, value: string) => {
      store[key] = value;
    }),
    removeItem: jest.fn((key: string) => {
      delete store[key];
    }),
    clear: jest.fn(() => {
      Object.keys(store).forEach(key => delete store[key]);
    }),
  };
};

// Setup function for tests
export const setupTestEnvironment = () => {
  // Mock localStorage
  const mockStorage = mockLocalStorage();
  Object.defineProperty(window, 'localStorage', {
    value: mockStorage,
  });
  
  // Mock console methods to avoid noise in tests
  jest.spyOn(console, 'error').mockImplementation(() => {});
  jest.spyOn(console, 'warn').mockImplementation(() => {});
  
  return {
    mockStorage,
    cleanup: () => {
      jest.restoreAllMocks();
    },
  };
};