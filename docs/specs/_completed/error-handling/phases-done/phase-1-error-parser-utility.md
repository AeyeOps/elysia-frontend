# Phase 1: Error Parser Utility

## Objective
Create a centralized error parsing utility that standardizes how the frontend handles backend error responses, ensuring consistent error handling across all API calls.

## Problem Summary
Currently, error handling is scattered across individual API functions with inconsistent patterns. Each function handles errors differently, leading to poor user experience and difficulty debugging issues.

## Implementation Details

### File: `/opt/elysia-frontend/app/types/errors.ts`

### Change 1: Create error type definitions
**Location:** New file
**New Code:**
```typescript
export interface ElysiaError {
  detail: string;
  status: number;
  retry?: boolean;
  fieldName?: string;
  timestamp?: string;
}

export interface ElysiaErrorResponse {
  detail: string;
}

export enum ErrorAction {
  REDIRECT_LOGIN = 'REDIRECT_LOGIN',
  REFRESH_LIST = 'REFRESH_LIST',
  SHOW_VALIDATION = 'SHOW_VALIDATION',
  RETRY_WITH_BACKOFF = 'RETRY_WITH_BACKOFF',
  SHOW_GENERIC = 'SHOW_GENERIC',
}

export interface ErrorHandlerConfig {
  showToast?: boolean;
  autoRetry?: boolean;
  maxRetries?: number;
  redirectOnAuth?: boolean;
}
```

### File: `/opt/elysia-frontend/app/utils/errorParser.ts`

### Change 2: Create the ElysiaAPIClient class
**Location:** New file
**New Code:**
```typescript
import { ElysiaError, ElysiaErrorResponse, ErrorAction } from '@/app/types/errors';
import { toast } from '@/components/ui/use-toast';

export class ElysiaAPIClient {
  private static instance: ElysiaAPIClient;
  
  private constructor() {}
  
  static getInstance(): ElysiaAPIClient {
    if (!ElysiaAPIClient.instance) {
      ElysiaAPIClient.instance = new ElysiaAPIClient();
    }
    return ElysiaAPIClient.instance;
  }

  async parseErrorResponse(response: Response): Promise<ElysiaError> {
    try {
      const errorData: ElysiaErrorResponse = await response.json();
      return {
        detail: errorData.detail || 'An error occurred',
        status: response.status,
        retry: response.status === 503,
        timestamp: new Date().toISOString(),
      };
    } catch {
      // Fallback for non-JSON responses
      return {
        detail: response.statusText || 'An error occurred',
        status: response.status,
        retry: false,
        timestamp: new Date().toISOString(),
      };
    }
  }

  async handleResponse(response: Response): Promise<any> {
    if (response.ok) {
      return await response.json();
    }

    const error = await this.parseErrorResponse(response);
    
    switch (response.status) {
      case 401:
        this.handleSessionExpired();
        break;
        
      case 404:
        this.handleNotFound(error.detail);
        break;
        
      case 400:
        this.handleValidationError(error.detail);
        break;
        
      case 422:
        this.handleMissingField(error.detail);
        break;
        
      case 503:
        await this.handleServiceUnavailable();
        break;
        
      case 500:
        this.handleServerError();
        break;
        
      default:
        console.error('Unexpected error:', error);
        throw new Error(error.detail || 'An error occurred');
    }
    
    throw error;
  }

  handleSessionExpired(): void {
    // Clear local session data
    localStorage.removeItem('userId');
    localStorage.removeItem('sessionToken');
    localStorage.removeItem('userConfig');
    
    // Show notification
    toast({
      title: "Session Expired",
      description: "Please log in again to continue",
      variant: "warning",
    });
    
    // Redirect to login after brief delay
    setTimeout(() => {
      window.location.href = '/login';
    }, 1500);
  }

  handleNotFound(message: string): void {
    if (message.includes('Collection')) {
      toast({
        title: "Resource Not Found",
        description: "The requested resource is not available. Please refresh.",
        variant: "warning",
      });
      // Trigger collection refresh event
      window.dispatchEvent(new CustomEvent('refresh-collections'));
    } else {
      toast({
        title: "Not Found",
        description: message,
        variant: "warning",
      });
    }
  }

  handleValidationError(message: string): void {
    toast({
      title: "Validation Error",
      description: message,
      variant: "destructive",
    });
  }

  handleMissingField(message: string): void {
    const match = message.match(/Missing required field: (.*)/);
    if (match) {
      const fieldName = match[1];
      // Dispatch event for field highlighting
      window.dispatchEvent(new CustomEvent('highlight-field', {
        detail: { fieldName }
      }));
      
      toast({
        title: "Required Field Missing",
        description: `Please fill in the ${fieldName} field`,
        variant: "destructive",
      });
    } else {
      toast({
        title: "Missing Information",
        description: message,
        variant: "destructive",
      });
    }
  }

  async handleServiceUnavailable(): Promise<void> {
    toast({
      title: "Service Temporarily Unavailable",
      description: "Attempting to reconnect...",
      variant: "default",
    });
    
    // Implement exponential backoff
    await this.retryWithBackoff();
  }

  handleServerError(): void {
    // Log for debugging
    console.error('Server error occurred at:', new Date().toISOString());
    
    toast({
      title: "Something Went Wrong",
      description: "An unexpected error occurred. Please try again later.",
      variant: "destructive",
    });
  }

  private async retryWithBackoff(
    maxRetries: number = 3,
    initialDelay: number = 1000
  ): Promise<void> {
    let delay = initialDelay;
    
    for (let i = 0; i < maxRetries; i++) {
      await new Promise(resolve => setTimeout(resolve, delay));
      
      // Dispatch retry event
      const retryEvent = new CustomEvent('api-retry', {
        detail: { attempt: i + 1, maxRetries }
      });
      window.dispatchEvent(retryEvent);
      
      delay *= 2; // Exponential backoff
    }
    
    toast({
      title: "Service Unavailable",
      description: "Please try again later or contact support if the issue persists.",
      variant: "destructive",
    });
  }
}

// Export singleton instance
export const apiClient = ElysiaAPIClient.getInstance();
```

### File: `/opt/elysia-frontend/app/utils/retryUtils.ts`

### Change 3: Create retry utility functions
**Location:** New file
**New Code:**
```typescript
export interface RetryConfig {
  maxRetries?: number;
  initialDelay?: number;
  maxDelay?: number;
  factor?: number;
  onRetry?: (attempt: number) => void;
}

export async function retryWithBackoff<T>(
  fn: () => Promise<T>,
  config: RetryConfig = {}
): Promise<T> {
  const {
    maxRetries = 3,
    initialDelay = 1000,
    maxDelay = 30000,
    factor = 2,
    onRetry = () => {},
  } = config;

  let lastError: Error;
  let delay = initialDelay;

  for (let attempt = 0; attempt < maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error as Error;
      
      // Check if error is retryable
      if (error instanceof Error && error.message.includes('503')) {
        if (attempt < maxRetries - 1) {
          onRetry(attempt + 1);
          await new Promise(resolve => setTimeout(resolve, delay));
          delay = Math.min(delay * factor, maxDelay);
        }
      } else {
        // Non-retryable error, throw immediately
        throw error;
      }
    }
  }

  throw lastError!;
}
```

## Agent Workflow

### Step 1: Implementation Agent
1. Create `/opt/elysia-frontend/app/types/errors.ts` with error type definitions
2. Create `/opt/elysia-frontend/app/utils/errorParser.ts` with ElysiaAPIClient class
3. Create `/opt/elysia-frontend/app/utils/retryUtils.ts` with retry utilities
4. Ensure all imports reference correct paths
5. Verify TypeScript compilation: `npm run build`

### Step 2: Validation Agent
1. Run TypeScript type checking: `npx tsc --noEmit`
2. Verify all methods are properly typed
3. Check that error handler covers all status codes from backend guide
4. Ensure singleton pattern is correctly implemented

### Step 3: Integration Test Agent
1. Create test file to verify error parser behavior
2. Mock various response scenarios (401, 404, 503, etc.)
3. Verify correct actions are triggered for each status
4. Test exponential backoff timing

## Testing

Create test cases that verify:
1. **Error Parsing**: Correctly extracts detail field from responses
2. **Status Handling**: Each status code triggers appropriate handler
3. **Session Management**: 401 clears localStorage and redirects
4. **Retry Logic**: 503 implements exponential backoff correctly
5. **Event Dispatching**: Custom events are fired for UI updates

## Success Criteria
- [ ] ElysiaAPIClient class created and functional
- [ ] All error types properly defined in TypeScript
- [ ] Singleton pattern prevents multiple instances
- [ ] Each status code has specific handler
- [ ] Retry logic implements exponential backoff
- [ ] Custom events dispatched for UI updates
- [ ] TypeScript compilation succeeds
- [ ] No type errors in strict mode

## Rollback Plan
If issues occur:
1. Keep existing error handling in API functions
2. Import but don't use the new parser initially
3. Gradually migrate one endpoint at a time
4. Monitor console for any unexpected errors

## Notes
- Uses singleton pattern to ensure consistent state
- Dispatches custom events for decoupled UI updates
- Follows TypeScript strict mode requirements
- Compatible with existing toast notification system
- Prepared for Phase 2 API function integration