# Phase 4: Testing & Validation

## Objective
Create comprehensive tests for all error handling scenarios to ensure the new error system works correctly and provides proper user feedback.

## Problem Summary
Without proper testing, we cannot verify that error handling works consistently across all scenarios. We need unit tests, integration tests, and E2E tests to validate the implementation.

## Implementation Details

### File: `/opt/elysia-frontend/app/utils/__tests__/errorParser.test.ts`

### Test 1: Create error parser unit tests
**Location:** New file
**New Code:**
```typescript
import { ElysiaAPIClient } from '../errorParser';
import { toast } from '@/components/ui/use-toast';

// Mock the toast function
jest.mock('@/components/ui/use-toast', () => ({
  toast: jest.fn(),
}));

// Mock localStorage
const localStorageMock = {
  getItem: jest.fn(),
  setItem: jest.fn(),
  removeItem: jest.fn(),
  clear: jest.fn(),
};
global.localStorage = localStorageMock as any;

describe('ElysiaAPIClient', () => {
  let apiClient: ElysiaAPIClient;
  
  beforeEach(() => {
    apiClient = ElysiaAPIClient.getInstance();
    jest.clearAllMocks();
    // Reset window.location
    delete (window as any).location;
    window.location = { href: '' } as any;
  });

  describe('parseErrorResponse', () => {
    it('should parse JSON error response correctly', async () => {
      const mockResponse = new Response(
        JSON.stringify({ detail: 'Session not initialized' }),
        { status: 401 }
      );

      const error = await apiClient.parseErrorResponse(mockResponse);

      expect(error).toEqual({
        detail: 'Session not initialized',
        status: 401,
        retry: false,
        timestamp: expect.any(String),
      });
    });

    it('should handle non-JSON responses', async () => {
      const mockResponse = new Response('Bad Gateway', { 
        status: 502,
        statusText: 'Bad Gateway' 
      });

      const error = await apiClient.parseErrorResponse(mockResponse);

      expect(error).toEqual({
        detail: 'Bad Gateway',
        status: 502,
        retry: false,
        timestamp: expect.any(String),
      });
    });

    it('should mark 503 errors as retryable', async () => {
      const mockResponse = new Response(
        JSON.stringify({ detail: 'Service temporarily unavailable' }),
        { status: 503 }
      );

      const error = await apiClient.parseErrorResponse(mockResponse);

      expect(error.retry).toBe(true);
    });
  });

  describe('handleSessionExpired', () => {
    it('should clear local storage on session expiry', () => {
      apiClient.handleSessionExpired();

      expect(localStorageMock.removeItem).toHaveBeenCalledWith('userId');
      expect(localStorageMock.removeItem).toHaveBeenCalledWith('sessionToken');
      expect(localStorageMock.removeItem).toHaveBeenCalledWith('userConfig');
    });

    it('should show session expired toast', () => {
      apiClient.handleSessionExpired();

      expect(toast).toHaveBeenCalledWith({
        title: 'Session Expired',
        description: 'Please log in again to continue',
        variant: 'warning',
      });
    });

    it('should redirect to login after delay', async () => {
      jest.useFakeTimers();
      
      apiClient.handleSessionExpired();
      
      expect(window.location.href).toBe('');
      
      jest.advanceTimersByTime(1500);
      
      expect(window.location.href).toBe('/login');
      
      jest.useRealTimers();
    });
  });

  describe('handleNotFound', () => {
    it('should dispatch refresh event for collection errors', () => {
      const dispatchSpy = jest.spyOn(window, 'dispatchEvent');
      
      apiClient.handleNotFound('Collection TestCollection not found');

      expect(dispatchSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          type: 'refresh-collections',
        })
      );
    });

    it('should show appropriate toast for non-collection 404s', () => {
      apiClient.handleNotFound('Resource not found');

      expect(toast).toHaveBeenCalledWith({
        title: 'Not Found',
        description: 'Resource not found',
        variant: 'warning',
      });
    });
  });

  describe('handleMissingField', () => {
    it('should extract and highlight field name', () => {
      const dispatchSpy = jest.spyOn(window, 'dispatchEvent');
      
      apiClient.handleMissingField('Missing required field: email');

      expect(dispatchSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          type: 'highlight-field',
          detail: { fieldName: 'email' },
        })
      );
    });

    it('should show field-specific toast', () => {
      apiClient.handleMissingField('Missing required field: password');

      expect(toast).toHaveBeenCalledWith({
        title: 'Required Field Missing',
        description: 'Please fill in the password field',
        variant: 'destructive',
      });
    });
  });

  describe('handleResponse', () => {
    it('should return data for successful responses', async () => {
      const mockData = { success: true, data: 'test' };
      const mockResponse = new Response(JSON.stringify(mockData), { 
        status: 200 
      });

      const result = await apiClient.handleResponse(mockResponse);

      expect(result).toEqual(mockData);
    });

    it('should handle 401 errors', async () => {
      const mockResponse = new Response(
        JSON.stringify({ detail: 'Session not initialized' }),
        { status: 401 }
      );

      const handleSessionExpiredSpy = jest.spyOn(apiClient, 'handleSessionExpired');

      await expect(apiClient.handleResponse(mockResponse)).rejects.toThrow();
      
      expect(handleSessionExpiredSpy).toHaveBeenCalled();
    });

    it('should handle 503 errors with retry', async () => {
      const mockResponse = new Response(
        JSON.stringify({ detail: 'Service temporarily unavailable' }),
        { status: 503 }
      );

      const handleServiceUnavailableSpy = jest.spyOn(apiClient, 'handleServiceUnavailable');

      await expect(apiClient.handleResponse(mockResponse)).rejects.toThrow();
      
      expect(handleServiceUnavailableSpy).toHaveBeenCalled();
    });
  });
});
```

### File: `/opt/elysia-frontend/app/utils/__tests__/retryUtils.test.ts`

### Test 2: Create retry utility tests
**Location:** New file
**New Code:**
```typescript
import { retryWithBackoff } from '../retryUtils';

describe('retryWithBackoff', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should succeed on first attempt', async () => {
    const mockFn = jest.fn().mockResolvedValue('success');
    
    const result = await retryWithBackoff(mockFn);
    
    expect(result).toBe('success');
    expect(mockFn).toHaveBeenCalledTimes(1);
  });

  it('should retry on 503 errors', async () => {
    const mockFn = jest.fn()
      .mockRejectedValueOnce(new Error('503'))
      .mockRejectedValueOnce(new Error('503'))
      .mockResolvedValue('success');
    
    const onRetry = jest.fn();
    
    jest.useFakeTimers();
    
    const promise = retryWithBackoff(mockFn, {
      maxRetries: 3,
      initialDelay: 100,
      onRetry,
    });
    
    // First retry after 100ms
    jest.advanceTimersByTime(100);
    await Promise.resolve(); // Let promises resolve
    
    // Second retry after 200ms (exponential backoff)
    jest.advanceTimersByTime(200);
    await Promise.resolve();
    
    jest.useRealTimers();
    
    const result = await promise;
    
    expect(result).toBe('success');
    expect(mockFn).toHaveBeenCalledTimes(3);
    expect(onRetry).toHaveBeenCalledWith(1);
    expect(onRetry).toHaveBeenCalledWith(2);
  });

  it('should not retry non-503 errors', async () => {
    const mockFn = jest.fn()
      .mockRejectedValue(new Error('400 Bad Request'));
    
    await expect(retryWithBackoff(mockFn)).rejects.toThrow('400 Bad Request');
    
    expect(mockFn).toHaveBeenCalledTimes(1);
  });

  it('should respect max retries', async () => {
    const mockFn = jest.fn()
      .mockRejectedValue(new Error('503'));
    
    jest.useFakeTimers();
    
    const promise = retryWithBackoff(mockFn, {
      maxRetries: 2,
      initialDelay: 10,
    });
    
    // Advance through all retries
    jest.advanceTimersByTime(30); // 10ms + 20ms
    
    jest.useRealTimers();
    
    await expect(promise).rejects.toThrow('503');
    
    expect(mockFn).toHaveBeenCalledTimes(2);
  });

  it('should implement exponential backoff correctly', async () => {
    const delays: number[] = [];
    const mockFn = jest.fn().mockRejectedValue(new Error('503'));
    
    const originalSetTimeout = global.setTimeout;
    global.setTimeout = jest.fn((fn, delay) => {
      delays.push(delay as number);
      return originalSetTimeout(fn, 0); // Execute immediately for testing
    }) as any;
    
    try {
      await retryWithBackoff(mockFn, {
        maxRetries: 4,
        initialDelay: 100,
        factor: 2,
      });
    } catch {
      // Expected to fail
    }
    
    expect(delays).toEqual([100, 200, 400]); // Exponential backoff
    
    global.setTimeout = originalSetTimeout;
  });
});
```

### File: `/opt/elysia-frontend/app/api/__tests__/initializeUser.test.ts`

### Test 3: Create API function tests
**Location:** New file
**New Code:**
```typescript
import { initializeUser } from '../initializeUser';
import { apiClient } from '@/app/utils/errorParser';

// Mock fetch
global.fetch = jest.fn();

// Mock apiClient
jest.mock('@/app/utils/errorParser', () => ({
  apiClient: {
    parseErrorResponse: jest.fn(),
    handleSessionExpired: jest.fn(),
  },
}));

describe('initializeUser', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should return user data on success', async () => {
    const mockUserData = {
      error: null,
      user_exists: true,
      config: { test: 'config' },
      frontend_config: { theme: 'dark' },
      correct_settings: {
        base_model: true,
        base_provider: true,
        complex_model: true,
        complex_provider: true,
        wcd_url: true,
        wcd_api_key: true,
      },
    };

    (global.fetch as jest.Mock).mockResolvedValue({
      ok: true,
      json: async () => mockUserData,
    });

    const result = await initializeUser('test-user-id');

    expect(result).toEqual(mockUserData);
    expect(fetch).toHaveBeenCalledWith(
      expect.stringContaining('/init/user/test-user-id'),
      expect.objectContaining({
        method: 'POST',
      })
    );
  });

  it('should handle 401 session errors', async () => {
    (global.fetch as jest.Mock).mockResolvedValue({
      ok: false,
      status: 401,
    });

    (apiClient.parseErrorResponse as jest.Mock).mockResolvedValue({
      detail: 'Session not initialized',
      status: 401,
    });

    const result = await initializeUser('test-user-id');

    expect(apiClient.handleSessionExpired).toHaveBeenCalled();
    expect(result.error).toBe('Session not initialized');
    expect(result.user_exists).toBe(false);
  });

  it('should handle network errors gracefully', async () => {
    (global.fetch as jest.Mock).mockRejectedValue(
      new Error('Network error')
    );

    const result = await initializeUser('test-user-id');

    expect(result.error).toBe('Network error. Please check your connection.');
    expect(result.user_exists).toBe(false);
  });

  it('should handle non-401 errors', async () => {
    (global.fetch as jest.Mock).mockResolvedValue({
      ok: false,
      status: 500,
    });

    (apiClient.parseErrorResponse as jest.Mock).mockResolvedValue({
      detail: 'Internal server error',
      status: 500,
    });

    const result = await initializeUser('test-user-id');

    expect(result.error).toBe('Internal server error');
    expect(apiClient.handleSessionExpired).not.toHaveBeenCalled();
  });
});
```

### File: `/opt/elysia-frontend/app/components/contexts/__tests__/SessionContext.test.tsx`

### Test 4: Create SessionContext tests
**Location:** New file
**New Code:**
```typescript
import React from 'react';
import { render, screen, waitFor, act } from '@testing-library/react';
import { SessionProvider, useSession } from '../SessionContext';
import { initializeUser } from '@/app/api/initializeUser';

// Mock API functions
jest.mock('@/app/api/initializeUser');
jest.mock('@/app/api/getConfig');

// Test component to access context
const TestComponent = () => {
  const { 
    id, 
    sessionStatus, 
    validateSession, 
    clearSession 
  } = useSession();
  
  return (
    <div>
      <div data-testid="user-id">{id || 'no-user'}</div>
      <div data-testid="session-valid">{String(sessionStatus.isValid)}</div>
      <button onClick={validateSession}>Validate</button>
      <button onClick={clearSession}>Clear</button>
    </div>
  );
};

describe('SessionContext', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    localStorage.clear();
  });

  it('should initialize with no user', () => {
    render(
      <SessionProvider>
        <TestComponent />
      </SessionProvider>
    );

    expect(screen.getByTestId('user-id')).toHaveTextContent('no-user');
    expect(screen.getByTestId('session-valid')).toHaveTextContent('false');
  });

  it('should handle successful user initialization', async () => {
    (initializeUser as jest.Mock).mockResolvedValue({
      error: null,
      user_exists: true,
      config: {},
      frontend_config: {},
      correct_settings: {
        base_model: true,
        base_provider: true,
        complex_model: true,
        complex_provider: true,
        wcd_url: true,
        wcd_api_key: true,
      },
    });

    const { rerender } = render(
      <SessionProvider>
        <TestComponent />
      </SessionProvider>
    );

    // Simulate user ID being set
    act(() => {
      localStorage.setItem('userId', 'test-user');
    });

    rerender(
      <SessionProvider>
        <TestComponent />
      </SessionProvider>
    );

    await waitFor(() => {
      expect(initializeUser).toHaveBeenCalledWith('test-user');
    });
  });

  it('should handle session expiry', async () => {
    (initializeUser as jest.Mock).mockResolvedValue({
      error: 'Session not initialized',
      user_exists: false,
      config: null,
      frontend_config: null,
      correct_settings: {
        base_model: false,
        base_provider: false,
        complex_model: false,
        complex_provider: false,
        wcd_url: false,
        wcd_api_key: false,
      },
    });

    render(
      <SessionProvider>
        <TestComponent />
      </SessionProvider>
    );

    // Trigger session error event
    act(() => {
      window.dispatchEvent(new CustomEvent('session-expired', {
        detail: { message: 'Session not initialized' }
      }));
    });

    await waitFor(() => {
      expect(localStorage.getItem('userId')).toBeNull();
      expect(localStorage.getItem('sessionToken')).toBeNull();
    });
  });

  it('should clear session data', () => {
    localStorage.setItem('userId', 'test-user');
    localStorage.setItem('sessionToken', 'test-token');
    localStorage.setItem('userConfig', '{}');

    render(
      <SessionProvider>
        <TestComponent />
      </SessionProvider>
    );

    const clearButton = screen.getByText('Clear');
    
    act(() => {
      clearButton.click();
    });

    expect(localStorage.getItem('userId')).toBeNull();
    expect(localStorage.getItem('sessionToken')).toBeNull();
    expect(localStorage.getItem('userConfig')).toBeNull();
  });
});
```

### File: `/opt/elysia-frontend/cypress/e2e/error-handling.cy.ts`

### Test 5: Create E2E tests
**Location:** New file
**New Code:**
```typescript
describe('Error Handling E2E Tests', () => {
  beforeEach(() => {
    cy.visit('/');
  });

  it('should redirect to login on 401 error', () => {
    // Mock 401 response
    cy.intercept('POST', '/init/user/*', {
      statusCode: 401,
      body: { detail: 'Session not initialized' },
    });

    // Visit page that requires authentication
    cy.visit('/dashboard');

    // Should show session expired toast
    cy.contains('Session Expired').should('be.visible');
    
    // Should redirect to login
    cy.url().should('include', '/login');
  });

  it('should show validation errors on 400', () => {
    // Mock 400 response
    cy.intercept('POST', '/user/config/*', {
      statusCode: 400,
      body: { detail: 'Invalid configuration: API key is required' },
    });

    // Try to save invalid config
    cy.get('[data-testid="save-config"]').click();

    // Should show validation error
    cy.contains('Invalid configuration').should('be.visible');
    
    // Should not redirect
    cy.url().should('not.include', '/login');
  });

  it('should highlight missing fields on 422', () => {
    // Mock 422 response
    cy.intercept('POST', '/user/config/*', {
      statusCode: 422,
      body: { detail: 'Missing required field: api_key' },
    });

    // Try to save with missing field
    cy.get('[data-testid="save-config"]').click();

    // Should highlight the field
    cy.get('[data-field="api_key"]').should('have.class', 'error');
    
    // Should show specific error message
    cy.contains('Please fill in the api_key field').should('be.visible');
  });

  it('should retry on 503 with backoff', () => {
    let attemptCount = 0;
    
    // Mock 503 responses that succeed on third attempt
    cy.intercept('GET', '/collections/*/list', (req) => {
      attemptCount++;
      if (attemptCount < 3) {
        req.reply({
          statusCode: 503,
          body: { detail: 'Service temporarily unavailable' },
        });
      } else {
        req.reply({
          statusCode: 200,
          body: { collections: ['test1', 'test2'] },
        });
      }
    });

    // Load collections
    cy.visit('/collections');

    // Should show retry notification
    cy.contains('Attempting to reconnect').should('be.visible');
    
    // Should eventually load collections
    cy.contains('test1', { timeout: 10000 }).should('be.visible');
    
    // Should have made 3 attempts
    expect(attemptCount).to.equal(3);
  });

  it('should handle collection not found gracefully', () => {
    // Mock 404 response
    cy.intercept('GET', '/collections/*/list', {
      statusCode: 404,
      body: { detail: 'Collection TestCollection not found' },
    });

    cy.visit('/collections');

    // Should show not found message
    cy.contains('Resource not available').should('be.visible');
    
    // Should show refresh option
    cy.get('[data-testid="refresh-collections"]').should('be.visible');
  });

  it('should not expose internal errors', () => {
    // Mock 500 response with internal details
    cy.intercept('POST', '/init/user/*', {
      statusCode: 500,
      body: { 
        detail: 'Internal server error',
        // These should NOT be shown to user
        stack: 'Error at /opt/elysia/util/client.py:123',
        internal: 'Database connection failed',
      },
    });

    cy.visit('/dashboard');

    // Should show generic error
    cy.contains('Something went wrong').should('be.visible');
    
    // Should NOT show internal details
    cy.contains('/opt/elysia').should('not.exist');
    cy.contains('client.py').should('not.exist');
  });
});
```

## Agent Workflow

### Step 1: Implementation Agent
1. Create test directory structure: `app/utils/__tests__/`, `app/api/__tests__/`, etc.
2. Create `errorParser.test.ts` with unit tests
3. Create `retryUtils.test.ts` with retry logic tests
4. Create `initializeUser.test.ts` with API function tests
5. Create `SessionContext.test.tsx` with context tests
6. Create `error-handling.cy.ts` with E2E tests
7. Run tests: `npm test`

### Step 2: Validation Agent
1. Verify all test files compile: `npx tsc --noEmit`
2. Run unit tests: `npm test`
3. Run E2E tests: `npm run cypress:run`
4. Check test coverage: `npm run test:coverage`

### Step 3: Coverage Agent
1. Ensure >80% code coverage for error handling code
2. Verify all error scenarios are tested
3. Check that both success and failure paths are covered
4. Validate edge cases are handled

## Success Criteria
- [ ] Unit tests for error parser pass
- [ ] Retry logic tests pass
- [ ] API function tests pass
- [ ] SessionContext tests pass
- [ ] E2E tests pass
- [ ] >80% code coverage achieved
- [ ] All status codes tested
- [ ] Edge cases covered

## Rollback Plan
If tests reveal issues:
1. Fix implementation based on test failures
2. Update tests if requirements change
3. Temporarily skip failing tests with clear TODOs
4. Document any test limitations

## Notes
- Uses Jest for unit tests
- Uses Cypress for E2E tests
- Mocks external dependencies appropriately
- Tests both happy and error paths
- Validates user experience requirements