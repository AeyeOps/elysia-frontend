# Phase 2: API Functions Update

## Objective
Update all API functions to use the centralized error parser from Phase 1, ensuring consistent error handling across all backend interactions.

## Problem Summary
API functions currently handle errors inconsistently, returning generic error messages instead of the specific error details from the backend. This prevents proper error recovery and provides poor user feedback.

## Implementation Details

### File: `/opt/elysia-frontend/app/api/initializeUser.ts`

### Change 1: Update initializeUser to use error parser
**Location:** Lines 8-62
**Current Code:**
```typescript
export async function initializeUser(
  user_id: string
): Promise<UserInitPayload> {
  const startTime = performance.now();
  try {
    const response = await fetch(`${host}/init/user/${user_id}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
    });

    if (!response.ok) {
      console.error(
        `Initializing user failed! status: ${response.status}, error: ${response.statusText}`
      );
      return {
        error: "Failed to initialize user",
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
      };
    }

    const data: UserInitPayload = await response.json();
    return data;
  } catch (err) {
    console.error(err instanceof Error ? err.message : String(err));
    return {
      error: "Failed to initialize user",
      // ... default values
    };
  }
}
```

**New Code:**
```typescript
import { apiClient } from '@/app/utils/errorParser';
import { UserInitPayload } from "@/app/types/payloads";
import { host } from "@/app/components/host";

export async function initializeUser(
  user_id: string
): Promise<UserInitPayload> {
  const startTime = performance.now();
  const defaultErrorResponse: UserInitPayload = {
    error: null,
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
  };

  try {
    const response = await fetch(`${host}/init/user/${user_id}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
    });

    if (!response.ok) {
      const error = await apiClient.parseErrorResponse(response);
      
      // Handle specific status codes
      if (response.status === 401) {
        // Session not initialized - will be handled by error parser
        apiClient.handleSessionExpired();
        return { ...defaultErrorResponse, error: error.detail };
      }
      
      // For other errors, return with error detail
      return { ...defaultErrorResponse, error: error.detail };
    }

    const data: UserInitPayload = await response.json();
    return data;
  } catch (err) {
    console.error('Initialize user network error:', err);
    return { 
      ...defaultErrorResponse, 
      error: "Network error. Please check your connection." 
    };
  } finally {
    if (process.env.NODE_ENV === "development") {
      console.log(
        `init/user took ${(performance.now() - startTime).toFixed(2)}ms`
      );
    }
  }
}
```

### File: `/opt/elysia-frontend/app/api/getConfig.ts`

### Change 2: Update getConfig to use error parser
**Location:** Lines 4-52
**Current Code:**
```typescript
export async function getConfig(
  user_id: string | null | undefined
): Promise<ConfigPayload> {
  // ... existing implementation
  if (!response.ok) {
    console.error(
      `Get Config error! status: ${response.status} ${response.statusText}`
    );
    return {
      error: `Get Config error! status: ${response.status} ${response.statusText}`,
      config: null,
      frontend_config: null,
      warnings: [],
    };
  }
  // ...
}
```

**New Code:**
```typescript
import { apiClient } from '@/app/utils/errorParser';
import { ConfigPayload } from "@/app/types/payloads";
import { host } from "@/app/components/host";

export async function getConfig(
  user_id: string | null | undefined
): Promise<ConfigPayload> {
  const startTime = performance.now();
  const defaultErrorResponse: ConfigPayload = {
    error: null,
    config: null,
    frontend_config: null,
    warnings: [],
  };

  try {
    if (!user_id) {
      return {
        ...defaultErrorResponse,
        error: "No user id provided",
      };
    }

    const response = await fetch(`${host}/user/config/${user_id}`, {
      method: "GET",
      headers: { "Content-Type": "application/json" },
    });

    if (!response.ok) {
      const error = await apiClient.parseErrorResponse(response);
      
      // Handle specific status codes
      switch (response.status) {
        case 401:
          apiClient.handleSessionExpired();
          return { ...defaultErrorResponse, error: error.detail };
        
        case 404:
          // Config not found - might be first time user
          return { 
            ...defaultErrorResponse, 
            error: null, // Don't show error for missing config
            warnings: ["No configuration found. Please set up your configuration."]
          };
        
        default:
          return { ...defaultErrorResponse, error: error.detail };
      }
    }

    const data: ConfigPayload = await response.json();
    return data;
  } catch (error) {
    console.error("Get Config network error:", error);
    return {
      ...defaultErrorResponse,
      error: "Network error. Please check your connection.",
    };
  } finally {
    if (process.env.NODE_ENV === "development") {
      console.log(
        `get config took ${(performance.now() - startTime).toFixed(2)}ms`
      );
    }
  }
}
```

### File: `/opt/elysia-frontend/app/api/getCollections.ts`

### Change 3: Update getCollections to use error parser
**Location:** Entire file
**New Code:**
```typescript
import { apiClient } from '@/app/utils/errorParser';
import { retryWithBackoff } from '@/app/utils/retryUtils';
import { CollectionsPayload } from "@/app/types/payloads";
import { host } from "@/app/components/host";

export async function getCollections(
  user_id: string | null | undefined
): Promise<CollectionsPayload> {
  const defaultErrorResponse: CollectionsPayload = {
    error: null,
    collections: [],
  };

  if (!user_id) {
    return {
      ...defaultErrorResponse,
      error: "No user id provided",
    };
  }

  const makeRequest = async (): Promise<CollectionsPayload> => {
    const response = await fetch(`${host}/collections/${user_id}/list`, {
      method: "GET",
      headers: { "Content-Type": "application/json" },
    });

    if (!response.ok) {
      const error = await apiClient.parseErrorResponse(response);
      
      switch (response.status) {
        case 401:
          apiClient.handleSessionExpired();
          throw new Error(error.detail); // Throw to prevent retry
        
        case 404:
          apiClient.handleNotFound(error.detail);
          return { ...defaultErrorResponse, collections: [] };
        
        case 503:
          // Will be retried by retryWithBackoff
          throw new Error('503');
        
        default:
          return { ...defaultErrorResponse, error: error.detail };
      }
    }

    return await response.json();
  };

  try {
    // Use retry logic for potentially transient failures
    return await retryWithBackoff(makeRequest, {
      maxRetries: 3,
      onRetry: (attempt) => {
        console.log(`Retrying getCollections, attempt ${attempt}`);
      },
    });
  } catch (error) {
    console.error("Get Collections error:", error);
    return {
      ...defaultErrorResponse,
      error: error instanceof Error ? error.message : "Failed to load collections",
    };
  }
}
```

### File: `/opt/elysia-frontend/app/api/saveConfig.ts`

### Change 4: Update saveConfig to handle validation errors
**Location:** Entire file
**New Code:**
```typescript
import { apiClient } from '@/app/utils/errorParser';
import { SaveConfigPayload } from "@/app/types/payloads";
import { host } from "@/app/components/host";

export async function saveConfig(
  user_id: string,
  config_id: string,
  data: any
): Promise<SaveConfigPayload> {
  const defaultErrorResponse: SaveConfigPayload = {
    error: null,
    success: false,
    validation_errors: {},
  };

  try {
    const response = await fetch(
      `${host}/user/config/${user_id}/${config_id}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      }
    );

    if (!response.ok) {
      const error = await apiClient.parseErrorResponse(response);
      
      switch (response.status) {
        case 400:
          // Validation error
          apiClient.handleValidationError(error.detail);
          return { 
            ...defaultErrorResponse, 
            error: error.detail,
            validation_errors: extractValidationErrors(error.detail)
          };
        
        case 422:
          // Missing required field
          apiClient.handleMissingField(error.detail);
          const fieldName = extractFieldName(error.detail);
          return {
            ...defaultErrorResponse,
            error: error.detail,
            validation_errors: fieldName ? { [fieldName]: "This field is required" } : {}
          };
        
        case 401:
          apiClient.handleSessionExpired();
          return { ...defaultErrorResponse, error: error.detail };
        
        default:
          return { ...defaultErrorResponse, error: error.detail };
      }
    }

    const result = await response.json();
    return { ...result, success: true };
  } catch (error) {
    console.error("Save Config error:", error);
    return {
      ...defaultErrorResponse,
      error: "Failed to save configuration. Please try again.",
    };
  }
}

function extractFieldName(errorMessage: string): string | null {
  const match = errorMessage.match(/Missing required field: (.*)/);
  return match ? match[1] : null;
}

function extractValidationErrors(errorMessage: string): Record<string, string> {
  // Parse validation errors from message
  // This would be enhanced based on actual backend error format
  const errors: Record<string, string> = {};
  
  // Example parsing logic
  if (errorMessage.includes("Invalid")) {
    const fieldMatch = errorMessage.match(/Invalid (\w+):/);
    if (fieldMatch) {
      errors[fieldMatch[1].toLowerCase()] = errorMessage;
    }
  }
  
  return errors;
}
```

## Agent Workflow

### Step 1: Implementation Agent
1. Update `/opt/elysia-frontend/app/api/initializeUser.ts` with error parser
2. Update `/opt/elysia-frontend/app/api/getConfig.ts` with error parser
3. Update `/opt/elysia-frontend/app/api/getCollections.ts` with retry logic
4. Update `/opt/elysia-frontend/app/api/saveConfig.ts` with validation handling
5. Update remaining API files following the same pattern
6. Run `npm run build` to verify TypeScript compilation

### Step 2: Validation Agent
1. Verify all API functions import the error parser
2. Check that each function handles relevant status codes
3. Ensure consistent error response structure
4. Validate TypeScript types match expected payloads

### Step 3: Testing Agent
1. Test each API function with mock error responses
2. Verify 401 triggers session expiry flow
3. Verify 503 triggers retry logic
4. Verify validation errors are properly extracted

## Success Criteria
- [ ] All API functions use centralized error parser
- [ ] Each function handles status codes appropriately
- [ ] Retry logic implemented for 503 errors
- [ ] Validation errors properly extracted and returned
- [ ] TypeScript compilation succeeds
- [ ] Consistent error response structure across all APIs

## Rollback Plan
If issues occur:
1. Keep original API functions as `.backup.ts` files
2. Use feature flag to toggle between old and new implementations
3. Gradually roll out per API endpoint
4. Monitor error rates in production

## Notes
- Maintains backward compatibility with existing payloads
- Adds specific handling for each status code
- Implements retry logic only where appropriate (503)
- Preserves development logging
- Ready for Phase 3 session context integration