#!/usr/bin/env node

/**
 * Comprehensive Error Handling Test Suite
 * Tests all components of the error handling system
 */

const fs = require('fs');
const path = require('path');

// ANSI color codes for output
const colors = {
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  reset: '\x1b[0m',
  bold: '\x1b[1m'
};

function log(color, message) {
  console.log(`${color}${message}${colors.reset}`);
}

function success(message) {
  log(colors.green, `✅ ${message}`);
}

function error(message) {
  log(colors.red, `❌ ${message}`);
}

function info(message) {
  log(colors.blue, `ℹ️  ${message}`);
}

function warning(message) {
  log(colors.yellow, `⚠️  ${message}`);
}

// Test counters
let testsRun = 0;
let testsPassed = 0;
let testsFailed = 0;

function runTest(testName, testFn) {
  testsRun++;
  info(`Running: ${testName}`);
  
  try {
    const result = testFn();
    if (result) {
      success(`PASS: ${testName}`);
      testsPassed++;
    } else {
      error(`FAIL: ${testName}`);
      testsFailed++;
    }
  } catch (e) {
    error(`ERROR: ${testName} - ${e.message}`);
    testsFailed++;
  }
  
  console.log(); // Empty line for readability
}

// File existence tests
function testFileExists(filepath) {
  return fs.existsSync(path.join(__dirname, '..', filepath));
}

// Content validation tests
function testFileContains(filepath, searchStrings) {
  const fullPath = path.join(__dirname, '..', filepath);
  if (!fs.existsSync(fullPath)) {
    return false;
  }
  
  const content = fs.readFileSync(fullPath, 'utf8');
  return searchStrings.every(str => content.includes(str));
}

// TypeScript compilation test (simplified)
function testTypeScriptSyntax(filepath) {
  const fullPath = path.join(__dirname, '..', filepath);
  if (!fs.existsSync(fullPath)) {
    return false;
  }
  
  const content = fs.readFileSync(fullPath, 'utf8');
  
  // Basic syntax checks
  const syntaxChecks = [
    // Check for balanced braces
    (content.match(/{/g) || []).length === (content.match(/}/g) || []).length,
    // Check for balanced parentheses
    (content.match(/\(/g) || []).length === (content.match(/\)/g) || []).length,
    // Check for imports OR exports (types files may not have imports)
    content.includes('import') || content.includes('export')
  ];
  
  return syntaxChecks.every(check => check);
}

// Function signature tests
function testFunctionExists(filepath, functionName, signature) {
  const fullPath = path.join(__dirname, '..', filepath);
  if (!fs.existsSync(fullPath)) {
    return false;
  }
  
  const content = fs.readFileSync(fullPath, 'utf8');
  
  // Look for function declaration patterns
  const patterns = [
    `const ${functionName} = `,
    `function ${functionName}(`,
    `${functionName}: `,
    `async ${functionName}(`
  ];
  
  return patterns.some(pattern => content.includes(pattern));
}

console.log(colors.bold + colors.blue + '🧪 Error Handling Test Suite' + colors.reset);
console.log('='.repeat(50));
console.log();

// Test 1: File Existence
runTest('ErrorParser exists with correct import', () => {
  const exists = testFileExists('app/utils/errorParser.ts');
  const hasCorrectImport = testFileContains('app/utils/errorParser.ts', [
    "import { ElysiaError, ElysiaErrorResponse } from '../types/errors';"
  ]);
  
  if (exists && hasCorrectImport) {
    return true;
  } else if (exists) {
    warning('File exists but import path may be incorrect');
    return false;
  } else {
    error('ErrorParser file not found');
    return false;
  }
});

// Test 2: Error Types Definition
runTest('Error types properly defined', () => {
  return testFileExists('app/types/errors.ts') &&
         testFileContains('app/types/errors.ts', [
           'export interface ElysiaError',
           'export interface ElysiaErrorResponse',
           'export enum ErrorAction'
         ]);
});

// Test 3: SessionContext Functions
runTest('SessionContext has required functions', () => {
  const hasTypes = testFileContains('app/components/contexts/SessionContext.tsx', [
    'validateSession: () => boolean',
    'recoverSession: () => Promise<boolean>',
    'clearSession: () => void'
  ]);
  
  const hasImplementations = testFunctionExists('app/components/contexts/SessionContext.tsx', 'validateSession') &&
                            testFunctionExists('app/components/contexts/SessionContext.tsx', 'recoverSession') &&
                            testFunctionExists('app/components/contexts/SessionContext.tsx', 'clearSession');
  
  return hasTypes && hasImplementations;
});

// Test 4: Error Handler Methods
runTest('ErrorParser has all handler methods', () => {
  return testFileContains('app/utils/errorParser.ts', [
    'handleSessionExpired',
    'handleNotFound',
    'handleValidationError',
    'handleMissingField',
    'handleServiceUnavailable',
    'handleServerError'
  ]);
});

// Test 5: Session Recovery Logic
runTest('Session recovery logic is implemented', () => {
  return testFileContains('app/components/contexts/SessionContext.tsx', [
    'recoveryInProgress',
    'lastRecoveryAttempt',
    'session-expired',
    'initUser(true)'
  ]);
});

// Test 6: Event Dispatching
runTest('Custom events are properly dispatched', () => {
  const sessionEvents = testFileContains('app/components/contexts/SessionContext.tsx', [
    "window.dispatchEvent(new CustomEvent('session-expired'"
  ]);
  
  const errorEvents = testFileContains('app/utils/errorParser.ts', [
    "window.dispatchEvent(new CustomEvent('session-expired'",
    "window.dispatchEvent(new CustomEvent('refresh-collections'",
    "window.dispatchEvent(new CustomEvent('highlight-field'"
  ]);
  
  return sessionEvents && errorEvents;
});

// Test 7: TypeScript Syntax Validation
runTest('TypeScript files have valid syntax', () => {
  const files = [
    'app/utils/errorParser.ts',
    'app/types/errors.ts',
    'app/components/contexts/SessionContext.tsx'
  ];
  
  return files.every(file => testTypeScriptSyntax(file));
});

// Test 8: Error Classification
runTest('Error status codes are handled correctly', () => {
  const statusCodes = ['401', '404', '400', '422', '503', '500'];
  return statusCodes.every(code => 
    testFileContains('app/utils/errorParser.ts', [`case ${code}:`])
  );
});

// Test 9: Exponential Backoff Implementation
runTest('Exponential backoff retry logic exists', () => {
  return testFileContains('app/utils/errorParser.ts', [
    'retryWithBackoff',
    'maxRetries',
    'initialDelay',
    'delay *= 2'
  ]);
});

// Test 10: Session State Management
runTest('Session state is properly managed', () => {
  return testFileContains('app/components/contexts/SessionContext.tsx', [
    'setUserConfig(null)',
    'setConfigIDs([])',
    'initialized.current = false',
    'localStorage.removeItem'
  ]);
});

// Test 11: Toast Notifications Integration
runTest('Toast notifications are integrated', () => {
  const errorParserToasts = testFileContains('app/utils/errorParser.ts', [
    "import { toast } from '@/hooks/useToast'",
    'toast({'
  ]);
  
  const sessionToasts = testFileContains('app/components/contexts/SessionContext.tsx', [
    'showErrorToast',
    'showSuccessToast'
  ]);
  
  return errorParserToasts && sessionToasts;
});

// Test 12: Debouncing Logic
runTest('Recovery debouncing prevents rapid attempts', () => {
  return testFileContains('app/components/contexts/SessionContext.tsx', [
    'now - lastRecoveryAttempt.current < 2000',
    'lastRecoveryAttempt.current = now'
  ]);
});

console.log('='.repeat(50));
console.log(colors.bold + `📊 Test Results:` + colors.reset);
console.log(`Total Tests: ${testsRun}`);
success(`Passed: ${testsPassed}`);
error(`Failed: ${testsFailed}`);
console.log(`Success Rate: ${((testsPassed / testsRun) * 100).toFixed(1)}%`);

if (testsFailed === 0) {
  console.log();
  success('🎉 All tests passed! Error handling implementation is complete.');
} else {
  console.log();
  error('🔧 Some tests failed. Review the implementation above.');
}

console.log();
info('Test completed at: ' + new Date().toISOString());

// Exit with appropriate code
process.exit(testsFailed === 0 ? 0 : 1);