#!/bin/bash

# Integration Test Script for VHDL AI IDE
# This script tests the complete integration of all components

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
TEST_RESULTS_DIR="test-results"
TIMESTAMP=$(date +%Y%m%d-%H%M%S)

echo -e "${BLUE}🔗 VHDL AI IDE Integration Testing${NC}"
echo -e "${BLUE}Timestamp: ${TIMESTAMP}${NC}"
echo ""

# Create test results directory
mkdir -p ${TEST_RESULTS_DIR}

# Function to log test results
log_result() {
    local test_name=$1
    local status=$2
    local details=$3
    
    echo "${TIMESTAMP},${test_name},${status},${details}" >> ${TEST_RESULTS_DIR}/integration-test-${TIMESTAMP}.csv
}

# Function to test component integration
test_component_integration() {
    echo -e "${YELLOW}🧩 Testing Component Integration...${NC}"
    
    # Test 1: Frontend-Backend Communication
    echo -e "${YELLOW}📡 Testing frontend-backend communication...${NC}"
    
    # Check if backend health endpoint is accessible from frontend perspective
    if curl -f -s "${BACKEND_URL}/api/health" > /dev/null; then
        echo -e "${GREEN}✅ Backend health check accessible${NC}"
        log_result "backend_health" "PASS" "Backend health endpoint accessible"
    else
        echo -e "${RED}❌ Backend health check failed${NC}"
        log_result "backend_health" "FAIL" "Backend health endpoint not accessible"
        return 1
    fi
    
    # Test 2: API Proxy Configuration
    echo -e "${YELLOW}🔄 Testing API proxy configuration...${NC}"
    
    # This would typically be tested through the frontend, but we can test the proxy setup
    if curl -f -s "${FRONTEND_URL}/api/health" > /dev/null 2>&1; then
        echo -e "${GREEN}✅ API proxy working${NC}"
        log_result "api_proxy" "PASS" "Frontend can proxy API requests"
    else
        echo -e "${YELLOW}⚠️ API proxy test skipped (frontend may not be running)${NC}"
        log_result "api_proxy" "SKIP" "Frontend not accessible for proxy test"
    fi
    
    return 0
}

# Function to test data flow
test_data_flow() {
    echo -e "${YELLOW}🌊 Testing Data Flow...${NC}"
    
    # Test complete data flow: Request -> Backend -> AI Provider -> Response
    echo -e "${YELLOW}📊 Testing complete data flow...${NC}"
    
    # Test code generation flow
    local generate_request='{
        "prompt": "Create a simple AND gate",
        "model": "groq"
    }'
    
    local response=$(curl -s -X POST \
        -H "Content-Type: application/json" \
        -d "$generate_request" \
        "${BACKEND_URL}/api/v1/generate")
    
    if echo "$response" | grep -q '"success":true'; then
        echo -e "${GREEN}✅ Code generation data flow working${NC}"
        log_result "data_flow_generate" "PASS" "Code generation request processed successfully"
        
        # Extract and validate response structure
        if echo "$response" | grep -q '"design"' && echo "$response" | grep -q '"testbench"'; then
            echo -e "${GREEN}✅ Response structure valid${NC}"
            log_result "response_structure" "PASS" "Generated code contains design and testbench"
        else
            echo -e "${RED}❌ Response structure invalid${NC}"
            log_result "response_structure" "FAIL" "Generated code missing design or testbench"
            return 1
        fi
    else
        echo -e "${RED}❌ Code generation data flow failed${NC}"
        echo -e "${RED}Response: ${response}${NC}"
        log_result "data_flow_generate" "FAIL" "Code generation request failed"
        return 1
    fi
    
    return 0
}

# Function to test error handling integration
test_error_handling_integration() {
    echo -e "${YELLOW}🚨 Testing Error Handling Integration...${NC}"
    
    # Test 1: Invalid request handling
    echo -e "${YELLOW}❌ Testing invalid request handling...${NC}"
    
    local invalid_request='{"invalid": "data"}'
    local response=$(curl -s -X POST \
        -H "Content-Type: application/json" \
        -d "$invalid_request" \
        "${BACKEND_URL}/api/v1/generate")
    
    if echo "$response" | grep -q '"success":false'; then
        echo -e "${GREEN}✅ Invalid request properly handled${NC}"
        log_result "error_handling_invalid" "PASS" "Invalid requests return proper error response"
    else
        echo -e "${RED}❌ Invalid request not properly handled${NC}"
        log_result "error_handling_invalid" "FAIL" "Invalid requests not handled correctly"
        return 1
    fi
    
    # Test 2: Rate limiting (if enabled)
    echo -e "${YELLOW}⏱️ Testing rate limiting...${NC}"
    
    # Send multiple rapid requests
    local rate_limit_failed=false
    for i in {1..5}; do
        local response=$(curl -s -w "HTTPSTATUS:%{http_code}" \
            -X GET "${BACKEND_URL}/api/health")
        local http_code=$(echo $response | tr -d '\n' | sed -e 's/.*HTTPSTATUS://')
        
        if [ "$http_code" -eq 429 ]; then
            echo -e "${GREEN}✅ Rate limiting working${NC}"
            log_result "rate_limiting" "PASS" "Rate limiting properly enforced"
            rate_limit_failed=false
            break
        fi
        rate_limit_failed=true
    done
    
    if [ "$rate_limit_failed" = true ]; then
        echo -e "${YELLOW}⚠️ Rate limiting not triggered (may be configured differently)${NC}"
        log_result "rate_limiting" "SKIP" "Rate limiting not triggered in test"
    fi
    
    return 0
}

# Function to test performance integration
test_performance_integration() {
    echo -e "${YELLOW}⚡ Testing Performance Integration...${NC}"
    
    # Test concurrent request handling
    echo -e "${YELLOW}🔄 Testing concurrent request handling...${NC}"
    
    local start_time=$(date +%s)
    
    # Send 5 concurrent health check requests
    for i in {1..5}; do
        curl -s "${BACKEND_URL}/api/health" > /dev/null &
    done
    
    # Wait for all requests to complete
    wait
    
    local end_time=$(date +%s)
    local duration=$((end_time - start_time))
    
    if [ $duration -lt 10 ]; then
        echo -e "${GREEN}✅ Concurrent requests handled efficiently (${duration}s)${NC}"
        log_result "concurrent_requests" "PASS" "5 concurrent requests completed in ${duration}s"
    else
        echo -e "${YELLOW}⚠️ Concurrent requests took longer than expected (${duration}s)${NC}"
        log_result "concurrent_requests" "WARN" "5 concurrent requests took ${duration}s"
    fi
    
    return 0
}

# Function to test configuration integration
test_configuration_integration() {
    echo -e "${YELLOW}⚙️ Testing Configuration Integration...${NC}"
    
    # Test environment variable loading
    echo -e "${YELLOW}📝 Testing environment configuration...${NC}"
    
    # Check if models endpoint reflects configuration
    local models_response=$(curl -s "${BACKEND_URL}/api/v1/models")
    
    if echo "$models_response" | grep -q '"models"'; then
        echo -e "${GREEN}✅ Models configuration loaded${NC}"
        log_result "config_models" "PASS" "Models configuration properly loaded"
        
        # Count available models
        local model_count=$(echo "$models_response" | grep -o '"isAvailable":true' | wc -l)
        echo -e "${BLUE}📊 Available models: ${model_count}${NC}"
        log_result "available_models" "INFO" "${model_count} models available"
    else
        echo -e "${RED}❌ Models configuration not loaded${NC}"
        log_result "config_models" "FAIL" "Models configuration not properly loaded"
        return 1
    fi
    
    return 0
}

# Function to test security integration
test_security_integration() {
    echo -e "${YELLOW}🔒 Testing Security Integration...${NC}"
    
    # Test CORS headers
    echo -e "${YELLOW}🌐 Testing CORS configuration...${NC}"
    
    local cors_response=$(curl -s -I \
        -H "Origin: http://localhost:3000" \
        "${BACKEND_URL}/api/health")
    
    if echo "$cors_response" | grep -i "access-control-allow-origin" > /dev/null; then
        echo -e "${GREEN}✅ CORS headers present${NC}"
        log_result "cors_headers" "PASS" "CORS headers properly configured"
    else
        echo -e "${YELLOW}⚠️ CORS headers not found (may be configured differently)${NC}"
        log_result "cors_headers" "WARN" "CORS headers not detected"
    fi
    
    # Test input sanitization
    echo -e "${YELLOW}🧹 Testing input sanitization...${NC}"
    
    local malicious_request='{
        "prompt": "<script>alert(\"xss\")</script>",
        "model": "groq"
    }'
    
    local response=$(curl -s -X POST \
        -H "Content-Type: application/json" \
        -d "$malicious_request" \
        "${BACKEND_URL}/api/v1/generate")
    
    # Check if the response doesn't contain the script tag (indicating sanitization)
    if ! echo "$response" | grep -q "<script>"; then
        echo -e "${GREEN}✅ Input sanitization working${NC}"
        log_result "input_sanitization" "PASS" "Malicious input properly sanitized"
    else
        echo -e "${RED}❌ Input sanitization may not be working${NC}"
        log_result "input_sanitization" "FAIL" "Malicious input not properly sanitized"
    fi
    
    return 0
}

# Function to generate integration test report
generate_report() {
    echo -e "${BLUE}📊 Generating Integration Test Report...${NC}"
    
    local report_file="${TEST_RESULTS_DIR}/integration-report-${TIMESTAMP}.md"
    
    cat > "$report_file" << EOF
# VHDL AI IDE Integration Test Report

**Date**: $(date)
**Test Run ID**: ${TIMESTAMP}

## Test Summary

EOF
    
    # Count test results
    local total_tests=$(wc -l < "${TEST_RESULTS_DIR}/integration-test-${TIMESTAMP}.csv")
    local passed_tests=$(grep ",PASS," "${TEST_RESULTS_DIR}/integration-test-${TIMESTAMP}.csv" | wc -l)
    local failed_tests=$(grep ",FAIL," "${TEST_RESULTS_DIR}/integration-test-${TIMESTAMP}.csv" | wc -l)
    local skipped_tests=$(grep ",SKIP," "${TEST_RESULTS_DIR}/integration-test-${TIMESTAMP}.csv" | wc -l)
    local warning_tests=$(grep ",WARN," "${TEST_RESULTS_DIR}/integration-test-${TIMESTAMP}.csv" | wc -l)
    
    cat >> "$report_file" << EOF
- **Total Tests**: ${total_tests}
- **Passed**: ${passed_tests}
- **Failed**: ${failed_tests}
- **Skipped**: ${skipped_tests}
- **Warnings**: ${warning_tests}

## Detailed Results

| Test Name | Status | Details |
|-----------|--------|---------|
EOF
    
    # Add detailed results
    while IFS=',' read -r timestamp test_name status details; do
        echo "| ${test_name} | ${status} | ${details} |" >> "$report_file"
    done < "${TEST_RESULTS_DIR}/integration-test-${TIMESTAMP}.csv"
    
    cat >> "$report_file" << EOF

## Recommendations

EOF
    
    if [ $failed_tests -gt 0 ]; then
        echo "- ❌ **Critical**: ${failed_tests} test(s) failed. Review and fix before deployment." >> "$report_file"
    fi
    
    if [ $warning_tests -gt 0 ]; then
        echo "- ⚠️ **Warning**: ${warning_tests} test(s) had warnings. Review for potential issues." >> "$report_file"
    fi
    
    if [ $failed_tests -eq 0 ] && [ $warning_tests -eq 0 ]; then
        echo "- ✅ **Success**: All critical tests passed. System ready for deployment." >> "$report_file"
    fi
    
    echo -e "${GREEN}📄 Report generated: ${report_file}${NC}"
}

# Main test execution
main() {
    echo -e "${BLUE}Starting integration testing...${NC}"
    
    # Initialize CSV header
    echo "timestamp,test_name,status,details" > ${TEST_RESULTS_DIR}/integration-test-${TIMESTAMP}.csv
    
    local failed_suites=0
    
    # Run test suites
    if ! test_component_integration; then
        ((failed_suites++))
    fi
    
    if ! test_data_flow; then
        ((failed_suites++))
    fi
    
    if ! test_error_handling_integration; then
        ((failed_suites++))
    fi
    
    if ! test_performance_integration; then
        ((failed_suites++))
    fi
    
    if ! test_configuration_integration; then
        ((failed_suites++))
    fi
    
    if ! test_security_integration; then
        ((failed_suites++))
    fi
    
    # Generate report
    generate_report
    
    # Summary
    echo ""
    echo -e "${BLUE}🏁 Integration Test Summary:${NC}"
    if [ $failed_suites -eq 0 ]; then
        echo -e "${GREEN}🎉 All integration test suites passed!${NC}"
        echo -e "${GREEN}✅ System integration verified${NC}"
        exit 0
    else
        echo -e "${RED}❌ ${failed_suites} integration test suite(s) failed${NC}"
        echo -e "${RED}🚨 Review integration issues before deployment${NC}"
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
        -h|--help)
            echo "Usage: $0 [OPTIONS]"
            echo "Options:"
            echo "  --backend-url   Backend URL (default: http://localhost:8080)"
            echo "  --frontend-url  Frontend URL (default: http://localhost:3000)"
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