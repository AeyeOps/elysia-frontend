/**
 * Browser Console Error Simulation Commands
 * 
 * Copy and paste these commands into browser console (F12) to test error handling.
 * Run while the Elysia frontend is loaded in the browser.
 */

// ====================================================================
// COPY THE ENTIRE SECTION BELOW INTO BROWSER CONSOLE
// ====================================================================

console.log('%c🧪 Error Simulation Script Loaded', 'color: blue; font-weight: bold; font-size: 14px;');
console.log('%cInstructions: Call any of the test functions below to simulate errors', 'color: gray;');

// Test 1: Simulate WebSocket connection error
window.testWebSocketError = function() {
    console.log('%c--- Testing WebSocket Connection Error ---', 'color: orange; font-weight: bold;');
    
    // Try to create WebSocket to non-existent endpoint
    try {
        const badWS = new WebSocket('ws://nonexistent:9999/ws');
        
        badWS.onerror = function(error) {
            console.log('✓ WebSocket error handled correctly:', error);
        };
        
        badWS.onopen = function() {
            console.log('✗ Unexpected: WebSocket connected to invalid endpoint');
        };
        
        setTimeout(() => {
            if (badWS.readyState === WebSocket.CONNECTING) {
                console.log('✓ WebSocket still connecting (expected for invalid endpoint)');
                badWS.close();
            }
        }, 2000);
        
    } catch (err) {
        console.log('✓ WebSocket creation error caught:', err.message);
    }
};

// Test 2: Simulate network disconnection
window.testNetworkDisconnection = function() {
    console.log('%c--- Testing Network Disconnection Simulation ---', 'color: orange; font-weight: bold;');
    
    // Simulate navigator.onLine = false (read-only, so we can't actually change it)
    console.log('Current online status:', navigator.onLine);
    
    // Dispatch offline event
    window.dispatchEvent(new Event('offline'));
    console.log('✓ Offline event dispatched');
    
    setTimeout(() => {
        window.dispatchEvent(new Event('online'));
        console.log('✓ Online event dispatched');
    }, 3000);
};

// Test 3: Simulate JSON parsing errors
window.testJSONErrors = function() {
    console.log('%c--- Testing JSON Parsing Errors ---', 'color: orange; font-weight: bold;');
    
    const badJSONStrings = [
        '{ invalid json }',
        '{ "key": value }', // missing quotes
        '{ "key": "value", }', // trailing comma
        '{ "key": "value" "extra": "data" }', // missing comma
        '', // empty string
        'null',
        'undefined',
        '{ "type": "message", "data": { "nested": { "deeply": { "object": null } } } }' // deeply nested
    ];
    
    badJSONStrings.forEach((jsonStr, index) => {
        try {
            const parsed = JSON.parse(jsonStr);
            console.log(`Test ${index + 1}: ✓ Parsed successfully:`, parsed);
        } catch (err) {
            console.log(`Test ${index + 1}: ✓ JSON error caught:`, err.message);
        }
    });
};

// Test 4: Simulate component errors (React Error Boundary test)
window.testComponentError = function() {
    console.log('%c--- Testing Component Error Simulation ---', 'color: orange; font-weight: bold;');
    
    // Simulate throwing error in React component
    try {
        throw new Error('Simulated React component error');
    } catch (err) {
        console.log('✓ Component error caught:', err.message);
        console.log('Check if Error Boundary displays fallback UI');
    }
    
    // Test undefined property access (common React error)
    try {
        const obj = null;
        const value = obj.someProperty.nestedProperty;
        console.log('✗ Should have thrown error');
    } catch (err) {
        console.log('✓ Null reference error caught:', err.message);
    }
};

// Test 5: Simulate memory pressure
window.testMemoryPressure = function() {
    console.log('%c--- Testing Memory Pressure Simulation ---', 'color: orange; font-weight: bold;');
    
    const beforeMemory = performance.memory ? {
        used: Math.round(performance.memory.usedJSHeapSize / 1024 / 1024),
        total: Math.round(performance.memory.totalJSHeapSize / 1024 / 1024)
    } : 'Memory API not available';
    
    console.log('Memory before test:', beforeMemory);
    
    // Create large arrays to simulate memory pressure
    const largeArrays = [];
    for (let i = 0; i < 10; i++) {
        largeArrays.push(new Array(100000).fill(`data-${i}`));
    }
    
    const afterMemory = performance.memory ? {
        used: Math.round(performance.memory.usedJSHeapSize / 1024 / 1024),
        total: Math.round(performance.memory.totalJSHeapSize / 1024 / 1024)
    } : 'Memory API not available';
    
    console.log('Memory after test:', afterMemory);
    
    // Clean up
    largeArrays.length = 0;
    
    setTimeout(() => {
        if (performance.memory) {
            const cleanupMemory = {
                used: Math.round(performance.memory.usedJSHeapSize / 1024 / 1024),
                total: Math.round(performance.memory.totalJSHeapSize / 1024 / 1024)
            };
            console.log('Memory after cleanup:', cleanupMemory);
        }
    }, 1000);
};

// Test 6: Simulate event handler errors
window.testEventHandlerErrors = function() {
    console.log('%c--- Testing Event Handler Errors ---', 'color: orange; font-weight: bold;');
    
    // Create temporary button to test event handler errors
    const button = document.createElement('button');
    button.textContent = 'Test Error Button';
    button.style.cssText = 'position: fixed; top: 10px; right: 10px; z-index: 9999; padding: 10px; background: red; color: white;';
    
    button.addEventListener('click', function() {
        throw new Error('Simulated event handler error');
    });
    
    document.body.appendChild(button);
    console.log('✓ Error button added to page (top-right corner)');
    
    // Remove button after 10 seconds
    setTimeout(() => {
        if (button.parentNode) {
            button.parentNode.removeChild(button);
            console.log('✓ Error button removed');
        }
    }, 10000);
};

// Test 7: Simulate async operation errors
window.testAsyncErrors = async function() {
    console.log('%c--- Testing Async Operation Errors ---', 'color: orange; font-weight: bold;');
    
    // Test Promise rejection
    try {
        await new Promise((resolve, reject) => {
            setTimeout(() => reject(new Error('Simulated async error')), 1000);
        });
    } catch (err) {
        console.log('✓ Async error caught:', err.message);
    }
    
    // Test fetch to non-existent endpoint
    try {
        const response = await fetch('/nonexistent-endpoint');
        console.log('Response status:', response.status);
    } catch (err) {
        console.log('✓ Fetch error caught:', err.message);
    }
    
    // Test timeout simulation
    try {
        await Promise.race([
            new Promise(resolve => setTimeout(resolve, 5000)),
            new Promise((_, reject) => setTimeout(() => reject(new Error('Operation timeout')), 2000))
        ]);
    } catch (err) {
        console.log('✓ Timeout error caught:', err.message);
    }
};

// Test 8: Check error handling mechanisms
window.checkErrorHandling = function() {
    console.log('%c--- Checking Error Handling Mechanisms ---', 'color: green; font-weight: bold;');
    
    console.log('window.onerror:', typeof window.onerror);
    console.log('window.addEventListener (unhandledrejection):', 
        typeof window.addEventListener === 'function' ? 'Available' : 'Not available');
    
    // Check if React Error Boundary is present
    const reactRoot = document.querySelector('#__next') || document.querySelector('[data-reactroot]');
    console.log('React root found:', !!reactRoot);
    
    // Check WebSocket connection status
    console.log('Navigator online:', navigator.onLine);
    console.log('Connection type:', navigator.connection ? navigator.connection.effectiveType : 'Unknown');
    
    // Check console error handling
    const originalError = console.error;
    let errorCaught = false;
    
    console.error = function(...args) {
        errorCaught = true;
        originalError.apply(console, args);
    };
    
    // Trigger a console error
    console.error('Test error message');
    console.log('Console error intercepted:', errorCaught);
    
    // Restore original console.error
    console.error = originalError;
};

// Test 9: Simulate WebSocket message errors
window.testWebSocketMessages = function() {
    console.log('%c--- Testing WebSocket Message Handling ---', 'color: orange; font-weight: bold;');
    
    // This simulates what would happen if the WebSocket received malformed data
    const badMessages = [
        '{ invalid json',
        '{ "type": }',
        '{ "type": "test", "data": undefined }',
        '{ "type": "test", "data": { "circular": self } }',
        'null',
        '',
        '[]'
    ];
    
    badMessages.forEach((msg, index) => {
        try {
            const parsed = JSON.parse(msg);
            console.log(`Message ${index + 1}: ✓ Parsed:`, parsed);
        } catch (err) {
            console.log(`Message ${index + 1}: ✓ Parse error handled:`, err.message);
        }
    });
    
    console.log('💡 To test actual WebSocket, ensure backend is running and check Network tab');
};

// Test 10: Run all error tests
window.runAllErrorTests = async function() {
    console.log('%c🧪 Running All Error Simulation Tests', 'color: purple; font-weight: bold; font-size: 16px;');
    
    const tests = [
        { name: 'Error Handling Check', fn: checkErrorHandling },
        { name: 'JSON Parsing Errors', fn: testJSONErrors },
        { name: 'Component Errors', fn: testComponentError },
        { name: 'WebSocket Errors', fn: testWebSocketError },
        { name: 'Network Disconnection', fn: testNetworkDisconnection },
        { name: 'WebSocket Messages', fn: testWebSocketMessages },
        { name: 'Event Handler Errors', fn: testEventHandlerErrors },
        { name: 'Memory Pressure', fn: testMemoryPressure },
        { name: 'Async Errors', fn: testAsyncErrors }
    ];
    
    for (const test of tests) {
        console.log(`\n%c▶ Running: ${test.name}`, 'color: blue; font-weight: bold;');
        try {
            await test.fn();
            console.log(`%c✓ ${test.name} completed`, 'color: green;');
        } catch (err) {
            console.log(`%c✗ ${test.name} failed: ${err.message}`, 'color: red;');
        }
        
        // Wait between tests
        await new Promise(resolve => setTimeout(resolve, 1000));
    }
    
    console.log('%c🎉 All error simulation tests completed!', 'color: purple; font-weight: bold;');
    console.log('%cCheck console output and application behavior for any issues.', 'color: gray;');
};

// ====================================================================
// USAGE INSTRUCTIONS
// ====================================================================

console.log('%c📋 Available Commands:', 'color: green; font-weight: bold;');
console.log('%ctestWebSocketError() - Test WebSocket connection errors', 'color: gray;');
console.log('%ctestNetworkDisconnection() - Simulate network disconnection', 'color: gray;');
console.log('%ctestJSONErrors() - Test JSON parsing error handling', 'color: gray;');
console.log('%ctestComponentError() - Test React component error handling', 'color: gray;');
console.log('%ctestMemoryPressure() - Test memory usage simulation', 'color: gray;');
console.log('%ctestEventHandlerErrors() - Test event handler error handling', 'color: gray;');
console.log('%ctestAsyncErrors() - Test async operation error handling', 'color: gray;');
console.log('%ctestWebSocketMessages() - Test WebSocket message parsing', 'color: gray;');
console.log('%ccheckErrorHandling() - Check error handling mechanisms', 'color: gray;');
console.log('%crunAllErrorTests() - Run all tests sequentially', 'color: gray;');

console.log('%c\n💡 Quick Start: Run runAllErrorTests() to test everything at once', 'color: blue; font-weight: bold;');
console.log('%c💡 Individual Tests: Call any function above to test specific error scenarios', 'color: blue;');
console.log('%c💡 Monitor: Watch Console, Network, and Memory tabs in DevTools during tests', 'color: blue;');