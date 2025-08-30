#!/bin/bash

# End-to-End Testing Script for VHDL AI IDE
# This script performs comprehensive testing of the complete application

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

# Configuration
BACKEND_URL="http://localhost:8081"
FRONTEND_URL="http://localhost:3000"
TEST_TIMEOUT=30
HEALTH_CHECK_RETRIES=10

echo -e "${BLUE}🧪 VHDL AI IDE End-to-End Testing${NC}"
echo ""

# Function to check if service is running
check_service() {
    local url=$1
    local name=$2
    local retries=$3
    
    echo -e "${YELLOW}🔍 Checking ${name} at ${url}...${NC}"
    
    for i in $(seq 1 $retries); do
        if curl -f -s "$url" > /dev/null 2>&1; then
            echo -e "${GREEN}✅ ${name} is running${NC}"
            return 0
        fi
        echo -e "${YELLOW}⏳ Waiting for ${name} (attempt $i/$retries)...${NC}"
        sleep 2
    done
    
    echo -e "${RED}❌ ${name} is not responding${NC}"
    return 1
}

# Function to test API endpoint
test_api_endpoint() {
    local endpoint=$1
    local method=$2
    local data=$3
    local expected_status=$4
    local description=$5
    
    echo -e "${YELLOW}🧪 Testing: ${description}${NC}"
    
    if [ -n "$data" ]; then
        response=$(curl -s -w "HTTPSTATUS:%{http_code}" -X "$method" \
            -H "Content-Type: application/json" \
            -d "$data" \
            "$BACKEND_URL$endpoint")
    else
        response=$(curl -s -w "HTTPSTATUS:%{http_code}" -X "$method" \
            "$BACKEND_URL$endpoint")
    fi
    
    http_code=$(echo $response | tr -d '\n' | sed -e 's/.*HTTPSTATUS://')
    body=$(echo $response | sed -e 's/HTTPSTATUS:.*//g')
    
    if [ "$http_code" -eq "$expected_status" ]; then
        echo -e "${GREEN}✅ ${description} - Status: ${http_code}${NC}"
        return 0
    else
        echo -e "${RED}❌ ${description} - Expected: ${expected_status}, Got: ${http_code}${NC}"
        echo -e "${RED}   Response: ${body}${NC}"
        return 1
    fi
}

# Function to run frontend tests
run_frontend_tests() {
    echo -e "${YELLOW}🧪 Running frontend tests...${NC}"
    cd frontend
    
    # Unit tests
    echo -e "${YELLOW}📦 Running unit tests...${NC}"
    npm run test:ci
    
    # Component tests
    echo -e "${YELLOW}🧩 Running component tests...${NC}"
    npm run test:components
    
    # Integration tests
    echo -e "${YELLOW}🔗 Running integration tests...${NC}"
    npm run test:integration
    
    # Accessibility tests
    echo -e "${YELLOW}♿ Running accessibility tests...${NC}"
    npm run test:accessibility
    
    cd ..
    echo -e "${GREEN}✅ Frontend tests completed${NC}"
}

# Function to run backend tests
run_backend_tests() {
    echo -e "${YELLOW}🧪 Running backend tests...${NC}"
    cd backend
    
    # Unit tests
    echo -e "${YELLOW}📦 Running unit tests...${NC}"
    go test ./... -v -race
    
    # Integration tests
    echo -e "${YELLOW}🔗 Running integration tests...${NC}"
    go test ./... -tags=integration -v
    
    # Load tests
    echo -e "${YELLOW}⚡ Running load tests...${NC}"
    go test ./internal/handlers -run TestLoadTest -v
    
    cd ..
    echo -e "${GREEN}✅ Backend tests completed${NC}"
}

# Function to test complete user workflows
test_user_workflows() {
    echo -e "${YELLOW}👤 Testing user workflows...${NC}"
    
    # Test 1: Code Generation Workflow
    echo -e "${YELLOW}🔧 Testing code generation workflow...${NC}"
    
    generate_request='{
        "prompt": "Create a simple 4-bit counter in VHDL",
        "model": "groq"
    }'
    
    if test_api_endpoint "/api/v1/generate" "POST" "$generate_request" 200 "Code generation"; then
        echo -e "${GREEN}✅ Code generation workflow passed${NC}"
    else
        echo -e "${RED}❌ Code generation workflow failed${NC}"
        return 1
    fi
    
    # Test 2: Code Explanation Workflow
    echo -e "${YELLOW}📖 Testing code explanation workflow...${NC}"
    
    explain_request='{
        "code": "signal counter : std_logic_vector(3 downto 0);",
        "model": "groq"
    }'
    
    if test_api_endpoint "/api/v1/explain" "POST" "$explain_request" 200 "Code explanation"; then
        echo -e "${GREEN}✅ Code explanation workflow passed${NC}"
    else
        echo -e "${RED}❌ Code explanation workflow failed${NC}"
        return 1
    fi
    
    # Test 3: Code Modification Workflow
    echo -e "${YELLOW}✏️ Testing code modification workflow...${NC}"
    
    modify_request='{
        "originalCode": "signal counter : std_logic_vector(3 downto 0);",
        "modificationPrompt": "Change this to an 8-bit counter",
        "model": "groq"
    }'
    
    if test_api_endpoint "/api/v1/modify" "POST" "$modify_request" 200 "Code modification"; then
        echo -e "${GREEN}✅ Code modification workflow passed${NC}"
    else
        echo -e "${RED}❌ Code modification workflow failed${NC}"
        return 1
    fi
    
    echo -e "${GREEN}✅ All user workflows passed${NC}"
}

# Function to test API endpoints
test_api_endpoints() {
    echo -e "${YELLOW}🔌 Testing API endpoints...${NC}"
    
    # Health check
    test_api_endpoint "/api/health" "GET" "" 200 "Health check"
    
    # Models endpoint
    test_api_endpoint "/api/v1/models" "GET" "" 200 "Available models"
    
    # Invalid endpoint
    test_api_endpoint "/api/invalid" "GET" "" 404 "Invalid endpoint (404 expected)"
    
    # Invalid JSON
    test_api_endpoint "/api/v1/generate" "POST" "invalid json" 400 "Invalid JSON (400 expected)"
    
    echo -e "${GREEN}✅ API endpoint tests completed${NC}"
}

# Function to test error handling
test_error_handling() {
    echo -e "${YELLOW}🚨 Testing error handling...${NC}"
    
    # Missing required fields
    test_api_endpoint "/api/v1/generate" "POST" '{}' 400 "Missing required fields"
    
    # Invalid model
    invalid_model_request='{
        "prompt": "Create a counter",
        "model": "invalid_model"
    }'
    test_api_endpoint "/api/v1/generate" "POST" "$invalid_model_request" 400 "Invalid model"
    
    # Empty prompt
    empty_prompt_request='{
        "prompt": "",
        "model": "groq"
    }'
    test_api_endpoint "/api/v1/generate" "POST" "$empty_prompt_request" 400 "Empty prompt"
    
    echo -e "${GREEN}✅ Error handling tests completed${NC}"
}

# Function to test performance
test_performance() {
    echo -e "${YELLOW}⚡ Testing performance...${NC}"
    
    # Simple load test
    echo -e "${YELLOW}📊 Running simple load test...${NC}"
    
    for i in {1..10}; do
        curl -s -o /dev/null -w "%{http_code} %{time_total}s\n" \
            "$BACKEND_URL/api/health" &
    done
    wait
    
    echo -e "${GREEN}✅ Performance test completed${NC}"
}

# Main test execution
main() {
    echo -e "${BLUE}Starting comprehensive testing...${NC}"
    
    # Check if services are running
    if ! check_service "$BACKEND_URL/api/health" "Backend" $HEALTH_CHECK_RETRIES; then
        echo -e "${RED}❌ Backend is not running. Please start it first.${NC}"
        echo -e "${YELLOW}💡 Run: cd backend && go run cmd/server/main.go${NC}"
        exit 1
    fi
    
    # Run tests
    echo ""
    echo -e "${BLUE}📋 Test Plan:${NC}"
    echo -e "  1. Frontend unit and integration tests"
    echo -e "  2. Backend unit and integration tests"
    echo -e "  3. API endpoint tests"
    echo -e "  4. User workflow tests"
    echo -e "  5. Error handling tests"
    echo -e "  6. Performance tests"
    echo ""
    
    # Track test results
    failed_tests=0
    
    # Frontend tests
    if ! run_frontend_tests; then
        ((failed_tests++))
    fi
    
    # Backend tests
    if ! run_backend_tests; then
        ((failed_tests++))
    fi
    
    # API tests
    if ! test_api_endpoints; then
        ((failed_tests++))
    fi
    
    # Workflow tests
    if ! test_user_workflows; then
        ((failed_tests++))
    fi
    
    # Error handling tests
    if ! test_error_handling; then
        ((failed_tests++))
    fi
    
    # Performance tests
    if ! test_performance; then
        ((failed_tests++))
    fi
    
    # Summary
    echo ""
    echo -e "${BLUE}📊 Test Summary:${NC}"
    if [ $failed_tests -eq 0 ]; then
        echo -e "${GREEN}🎉 All tests passed successfully!${NC}"
        echo -e "${GREEN}✅ Application is ready for deployment${NC}"
        exit 0
    else
        echo -e "${RED}❌ ${failed_tests} test suite(s) failed${NC}"
        echo -e "${RED}🚨 Please fix the issues before deployment${NC}"
        exit 1
    fi
}

# Parse command line arguments
while [[ $# -gt 0 ]]; do
    case $1 in
        --backend-url)
            BACKEND_URL="$2"
            shift 2
            ;;
        --frontend-url)
            FRONTEND_URL="$2"
            shift 2
            ;;
        --timeout)
            TEST_TIMEOUT="$2"
            shift 2
            ;;
        -h|--help)
            echo "Usage: $0 [OPTIONS]"
            echo "Options:"
            echo "  --backend-url   Backend URL (default: http://localhost:8080)"
            echo "  --frontend-url  Frontend URL (default: http://localhost:3000)"
            echo "  --timeout       Test timeout in seconds (default: 30)"
            echo "  -h, --help      Show this help message"
            exit 0
            ;;
        *)
            echo "Unknown option: $1"
            exit 1
            ;;
    esac
done

# Run main function
main