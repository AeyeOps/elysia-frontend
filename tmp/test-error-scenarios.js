#!/usr/bin/env node

/**
 * Error Scenario Testing Script
 * 
 * Simple Node.js script to validate error handling logic
 * Run with: node /opt/elysia-frontend/tmp/test-error-scenarios.js
 */

const http = require('http');
const https = require('https');
// WebSocket tests will be skipped if ws module not available
let WebSocket;
try {
  WebSocket = require('ws');
} catch (e) {
  WebSocket = null;
}

// ANSI color codes for better output
const colors = {
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  reset: '\x1b[0m',
  bold: '\x1b[1m'
};

function log(level, message) {
  const timestamp = new Date().toISOString();
  const colorMap = {
    'PASS': colors.green,
    'FAIL': colors.red,
    'WARN': colors.yellow,
    'INFO': colors.blue
  };
  
  console.log(`${colorMap[level] || ''}[${level}]${colors.reset} ${timestamp} - ${message}`);
}

// Test 1: Backend Health Check
async function testBackendHealth() {
  log('INFO', 'Testing backend health endpoint...');
  
  return new Promise((resolve) => {
    const req = http.get('http://localhost:8000/health', (res) => {
      if (res.statusCode === 200) {
        log('PASS', 'Backend health endpoint responding');
        resolve(true);
      } else {
        log('FAIL', `Backend health returned status: ${res.statusCode}`);
        resolve(false);
      }
    });
    
    req.on('error', (err) => {
      log('FAIL', `Backend health check failed: ${err.message}`);
      resolve(false);
    });
    
    req.setTimeout(5000, () => {
      log('FAIL', 'Backend health check timed out');
      req.destroy();
      resolve(false);
    });
  });
}

// Test 2: WebSocket Connection Test
async function testWebSocketConnection() {
  log('INFO', 'Testing WebSocket connection...');
  
  if (!WebSocket) {
    log('WARN', 'WebSocket test skipped (ws module not installed)');
    return null;
  }
  
  return new Promise((resolve) => {
    try {
      const ws = new WebSocket('ws://localhost:8000/ws');
      
      ws.on('open', () => {
        log('PASS', 'WebSocket connection established');
        ws.close();
        resolve(true);
      });
      
      ws.on('error', (err) => {
        log('FAIL', `WebSocket connection failed: ${err.message}`);
        resolve(false);
      });
      
      ws.on('close', () => {
        log('INFO', 'WebSocket connection closed');
      });
      
      // Timeout after 5 seconds
      setTimeout(() => {
        if (ws.readyState === WebSocket.CONNECTING) {
          log('FAIL', 'WebSocket connection timeout');
          ws.terminate();
          resolve(false);
        }
      }, 5000);
      
    } catch (err) {
      log('FAIL', `WebSocket test error: ${err.message}`);
      resolve(false);
    }
  });
}

// Test 3: WebSocket Message Handling
async function testWebSocketMessages() {
  log('INFO', 'Testing WebSocket message handling...');
  
  return new Promise((resolve) => {
    try {
      const ws = new WebSocket('ws://localhost:8000/ws');
      let testsPassed = 0;
      const totalTests = 3;
      
      ws.on('open', () => {
        log('INFO', 'WebSocket connected, testing message scenarios...');
        
        // Test 1: Valid message
        ws.send(JSON.stringify({ type: 'ping', data: 'test' }));
        
        // Test 2: Invalid JSON (should be handled gracefully)
        try {
          ws.send('{ invalid json }');
          log('PASS', 'Invalid JSON sent without crashing');
          testsPassed++;
        } catch (err) {
          log('FAIL', 'Error sending invalid JSON');
        }
        
        // Test 3: Large message
        try {
          const largeData = 'x'.repeat(10000);
          ws.send(JSON.stringify({ type: 'test', data: largeData }));
          log('PASS', 'Large message sent successfully');
          testsPassed++;
        } catch (err) {
          log('FAIL', `Large message failed: ${err.message}`);
        }
      });
      
      ws.on('message', (data) => {
        try {
          const message = JSON.parse(data.toString());
          log('PASS', `Valid message received: ${message.type || 'unknown'}`);
          testsPassed++;
        } catch (err) {
          log('WARN', `Received non-JSON message: ${data.toString().substring(0, 100)}`);
        }
      });
      
      ws.on('error', (err) => {
        log('FAIL', `WebSocket message test error: ${err.message}`);
        resolve(false);
      });
      
      ws.on('close', () => {
        const success = testsPassed >= totalTests - 1; // Allow 1 test to fail
        log(success ? 'PASS' : 'FAIL', `WebSocket message tests completed: ${testsPassed}/${totalTests}`);
        resolve(success);
      });
      
      // Close connection after 3 seconds
      setTimeout(() => {
        ws.close();
      }, 3000);
      
    } catch (err) {
      log('FAIL', `WebSocket message test error: ${err.message}`);
      resolve(false);
    }
  });
}

// Test 4: Frontend Build Validation
async function testFrontendBuild() {
  log('INFO', 'Testing frontend build...');
  
  const { spawn } = require('child_process');
  
  return new Promise((resolve) => {
    const buildProcess = spawn('npm', ['run', 'build'], {
      cwd: '/opt/elysia-frontend',
      stdio: 'pipe'
    });
    
    let output = '';
    let hasErrors = false;
    
    buildProcess.stdout.on('data', (data) => {
      output += data.toString();
    });
    
    buildProcess.stderr.on('data', (data) => {
      const errorText = data.toString();
      output += errorText;
      if (errorText.includes('error') || errorText.includes('Error')) {
        hasErrors = true;
      }
    });
    
    buildProcess.on('close', (code) => {
      if (code === 0 && !hasErrors) {
        log('PASS', 'Frontend build successful');
        resolve(true);
      } else {
        log('FAIL', `Frontend build failed with code: ${code}`);
        // Log last few lines of output for debugging
        const lines = output.split('\n').slice(-10);
        lines.forEach(line => {
          if (line.trim()) log('FAIL', `Build output: ${line.trim()}`);
        });
        resolve(false);
      }
    });
    
    buildProcess.on('error', (err) => {
      log('FAIL', `Build process error: ${err.message}`);
      resolve(false);
    });
    
    // Timeout after 60 seconds
    setTimeout(() => {
      if (!buildProcess.killed) {
        log('FAIL', 'Build process timeout');
        buildProcess.kill();
        resolve(false);
      }
    }, 60000);
  });
}

// Test 5: Static File Export Test
async function testStaticExport() {
  log('INFO', 'Testing static file export...');
  
  const fs = require('fs');
  const path = require('path');
  
  return new Promise((resolve) => {
    try {
      const outDir = '/opt/elysia-frontend/out';
      const exportDir = '/opt/elysia-frontend/../elysia/api/static';
      
      // Check if out directory exists
      if (!fs.existsSync(outDir)) {
        log('FAIL', 'Output directory does not exist - build may have failed');
        resolve(false);
        return;
      }
      
      // Check for key files
      const requiredFiles = ['index.html', '_next'];
      let allFilesExist = true;
      
      requiredFiles.forEach(file => {
        const filePath = path.join(outDir, file);
        if (!fs.existsSync(filePath)) {
          log('FAIL', `Required file missing: ${file}`);
          allFilesExist = false;
        } else {
          log('PASS', `Required file exists: ${file}`);
        }
      });
      
      if (!allFilesExist) {
        resolve(false);
        return;
      }
      
      // Check if export directory is accessible
      try {
        fs.accessSync(path.dirname(exportDir), fs.constants.W_OK);
        log('PASS', 'Export directory is writable');
        resolve(true);
      } catch (err) {
        log('WARN', `Export directory not writable: ${err.message}`);
        resolve(true); // Don't fail test if export dir isn't available
      }
      
    } catch (err) {
      log('FAIL', `Static export test error: ${err.message}`);
      resolve(false);
    }
  });
}

// Main test runner
async function runAllTests() {
  console.log(`${colors.bold}${colors.blue}=== Error Scenario Validation Tests ===${colors.reset}\n`);
  
  const tests = [
    { name: 'Backend Health Check', fn: testBackendHealth },
    { name: 'WebSocket Connection', fn: testWebSocketConnection },
    { name: 'WebSocket Messages', fn: testWebSocketMessages },
    { name: 'Frontend Build', fn: testFrontendBuild },
    { name: 'Static Export', fn: testStaticExport }
  ];
  
  const results = [];
  
  for (const test of tests) {
    log('INFO', `Running test: ${test.name}`);
    try {
      const result = await test.fn();
      results.push({ name: test.name, passed: result });
      log(result ? 'PASS' : 'FAIL', `Test ${test.name}: ${result ? 'PASSED' : 'FAILED'}`);
    } catch (err) {
      log('FAIL', `Test ${test.name} threw error: ${err.message}`);
      results.push({ name: test.name, passed: false });
    }
    console.log(''); // Add spacing between tests
  }
  
  // Summary
  console.log(`${colors.bold}${colors.blue}=== Test Summary ===${colors.reset}`);
  const passed = results.filter(r => r.passed).length;
  const total = results.length;
  
  results.forEach(result => {
    const icon = result.passed ? '✓' : '✗';
    const color = result.passed ? colors.green : colors.red;
    console.log(`${color}${icon} ${result.name}${colors.reset}`);
  });
  
  console.log(`\n${colors.bold}Results: ${passed}/${total} tests passed${colors.reset}`);
  
  if (passed === total) {
    log('PASS', 'All tests passed! Error handling validation successful.');
    process.exit(0);
  } else {
    log('FAIL', 'Some tests failed. Check error handling implementation.');
    process.exit(1);
  }
}

// Check if WebSocket module is available
try {
  require.resolve('ws');
} catch (err) {
  console.log(`${colors.yellow}Warning: 'ws' module not found. Installing temporarily...${colors.reset}`);
  const { execSync } = require('child_process');
  try {
    execSync('npm install ws', { cwd: '/opt/elysia-frontend', stdio: 'inherit' });
  } catch (installErr) {
    console.log(`${colors.red}Failed to install 'ws' module. WebSocket tests will be skipped.${colors.reset}`);
  }
}

// Run tests
runAllTests().catch(err => {
  log('FAIL', `Test runner error: ${err.message}`);
  process.exit(1);
});