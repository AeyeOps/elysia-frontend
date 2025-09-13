# Frontend Error Handling Specification

## Overview
Implementation specification for standardized error handling in the Elysia frontend, aligning with the backend's `@recoverable_endpoint` decorator pattern (ADR-001). This ensures consistent, secure, and user-friendly error responses across the entire application.

## Command Structure
The frontend will implement a centralized error handling system that:
- Parses standardized FastAPI error responses
- Handles specific HTTP status codes appropriately
- Provides user-friendly error messages
- Implements automatic recovery mechanisms where appropriate

## Implementation Architecture

### Integration Points
1. **API Layer** - All functions in `/app/api/` will use centralized error parsing
2. **Context Layer** - SessionContext will handle global session errors
3. **UI Layer** - Toast notifications and inline validation for user feedback

### Module Structure
```typescript
// app/utils/errorParser.ts
export class ElysiaAPIClient {
  async parseErrorResponse(response: Response): Promise<ElysiaError>
  async handleResponse(response: Response): Promise<any>
  handleSessionExpired(): void
  handleNotFound(message: string): void
  handleValidationError(message: string): void
  handleMissingField(message: string): void
  async handleServiceUnavailable(): Promise<void>
  handleServerError(): void
}

// app/types/errors.ts
export interface ElysiaError {
  detail: string;
  status: number;
  retry?: boolean;
  fieldName?: string;
}

// app/hooks/useApiErrorHandler.ts (enhanced)
export const useApiErrorHandler = () => {
  handleApiError(error: ElysiaError): void
  wrapApiCall<T>(apiCall: () => Promise<T>): Promise<T | null>
  retryWithBackoff(fn: () => Promise<any>, maxRetries?: number): Promise<any>
}
```

## Error Handling Matrix

| Status | Backend Message | Frontend Action | User Experience |
|--------|----------------|-----------------|-----------------|
| 401 | "Session not initialized" | Clear session, redirect to login | "Please log in to continue" |
| 404 | "Collection {name} not found" | Show warning, refresh list | "Resource not available" |
| 400 | Validation error message | Show inline error | Display actual error message |
| 422 | "Missing required field: {field}" | Highlight field | "This field is required" |
| 503 | "Service temporarily unavailable" | Retry with backoff | "Connecting..." → "Service unavailable" |
| 500 | "Internal server error" | Log and show generic | "Something went wrong" |

## Implementation Phases

### Phase 1: Error Parser Utility
Create centralized error parsing utility that all API functions will use.

### Phase 2: API Functions Update
Update all API functions to use the error parser and handle specific status codes.

### Phase 3: Session Context Recovery
Implement global session error handling and recovery mechanisms.

### Phase 4: Testing & Validation
Comprehensive testing of all error scenarios.

## Migration Strategy

### Current State
```typescript
// Scattered error handling
if (!response.ok) {
  return { error: `Error: ${response.statusText}` };
}
```

### Target State
```typescript
// Centralized, status-aware handling
if (!response.ok) {
  const errorClient = new ElysiaAPIClient();
  return await errorClient.handleResponse(response);
}
```

## User Experience Principles

### 1. Clarity Over Technical Accuracy
- Show "Session expired" not "401 Unauthorized"
- Show "Please check your input" not "422 Unprocessable Entity"

### 2. Actionable Messages
- Tell users what to do: "Please log in again"
- Offer recovery: "Retry" button for temporary failures

### 3. Progressive Disclosure
- Simple message first
- Technical details in console/logs
- Report button for persistent issues

### 4. Graceful Degradation
- Maintain partial functionality during errors
- Cache critical data locally
- Offline-first where possible

## Security Considerations

### What NOT to Expose
- Internal collection names (e.g., ELYSIACTL_CONFIG_xyz)
- Database connection strings
- Stack traces or file paths
- Internal user IDs or tokens

### What TO Show
- User-friendly error messages from backend
- Clear next steps for resolution
- Support contact for persistent issues

## Testing Requirements

### Unit Tests
- Error parser correctly extracts detail field
- Each status code triggers correct handler
- Retry logic follows exponential backoff

### Integration Tests
- Session expiry redirects to login
- Collection errors refresh the list
- Validation errors highlight fields
- Service unavailable shows retry UI

### E2E Tests
- Complete user flow with error recovery
- Multiple sequential errors handled gracefully
- Error states don't break navigation

## Success Criteria
- [ ] All API functions use centralized error handling
- [ ] 401 errors consistently redirect to login
- [ ] 503 errors retry with exponential backoff
- [ ] User never sees raw error objects
- [ ] All error scenarios have tests
- [ ] Error messages match backend's detail field
- [ ] Session recovery is seamless
- [ ] Loading states during retries

## Rollback Plan
If issues occur during implementation:
1. Keep existing error handling as fallback
2. Use feature flag to toggle new error system
3. Gradual rollout by API endpoint
4. Monitor error rates and user feedback
5. Revert individual phases if needed

## Notes
- Aligns with backend Phase 5 implementation
- Follows React/TypeScript best practices
- Maintains backward compatibility during migration
- Preserves existing toast notification system
- Builds on current useApiErrorHandler hook