# Phase 3: Session Context Recovery

## Objective
Implement global session error handling and recovery mechanisms in the SessionContext to ensure seamless user experience when sessions expire or become invalid.

## Problem Summary
Currently, session errors are handled inconsistently across the application. When a user's session expires, they see generic error messages instead of being guided through re-authentication. This leads to confusion and poor user experience.

## Implementation Details

### File: `/opt/elysia-frontend/app/components/contexts/SessionContext.tsx`

### Change 1: Add session status tracking
**Location:** Lines 30-50 (add to interface)
**Current Code:**
```typescript
interface SessionContextType {
  id: string | null;
  userConfig: UserConfig | null;
  // ... other fields
}
```

**New Code:**
```typescript
interface SessionStatus {
  isValid: boolean;
  isInitializing: boolean;
  lastValidated: Date | null;
  errorCount: number;
}

interface SessionContextType {
  id: string | null;
  userConfig: UserConfig | null;
  sessionStatus: SessionStatus;
  validateSession: () => Promise<boolean>;
  recoverSession: () => Promise<void>;
  clearSession: () => void;
  // ... other fields
}
```

### Change 2: Enhance initUser with error recovery
**Location:** Lines 185-211
**Current Code:**
```typescript
const initUser = async () => {
  if (!id) {
    return;
  }
  const user_object = await initializeUser(id);
  setLoadingConfig(true);

  if (user_object.error) {
    console.error(user_object.error);
    showErrorToast("Failed to Initialize User", user_object.error);
    return;
  }
  // ... rest of initialization
};
```

**New Code:**
```typescript
const initUser = async (retryCount: number = 0): Promise<void> => {
  if (!id) {
    setSessionStatus(prev => ({
      ...prev,
      isValid: false,
      isInitializing: false,
    }));
    return;
  }

  setSessionStatus(prev => ({
    ...prev,
    isInitializing: true,
  }));

  const user_object = await initializeUser(id);
  
  if (user_object.error) {
    const errorMessage = user_object.error.toLowerCase();
    
    // Check if this is a session error
    if (errorMessage.includes("session not initialized") || 
        errorMessage.includes("unauthorized")) {
      
      setSessionStatus(prev => ({
        ...prev,
        isValid: false,
        isInitializing: false,
        errorCount: prev.errorCount + 1,
      }));
      
      // Only show toast on first error to prevent spam
      if (sessionStatus.errorCount === 0) {
        showWarningToast(
          "Session Expired",
          "Please log in again to continue"
        );
      }
      
      // Trigger session recovery
      await handleSessionRecovery();
      return;
    }
    
    // For other errors, retry with backoff
    if (retryCount < 3 && errorMessage.includes("unavailable")) {
      const delay = Math.pow(2, retryCount) * 1000;
      console.log(`Retrying user initialization in ${delay}ms...`);
      
      setTimeout(() => {
        initUser(retryCount + 1);
      }, delay);
      return;
    }
    
    // Non-recoverable error
    console.error("User initialization failed:", user_object.error);
    showErrorToast("Initialization Failed", user_object.error);
    
    setSessionStatus(prev => ({
      ...prev,
      isValid: false,
      isInitializing: false,
    }));
    return;
  }

  // Success - update session status
  setSessionStatus({
    isValid: true,
    isInitializing: false,
    lastValidated: new Date(),
    errorCount: 0,
  });

  setLoadingConfig(true);
  
  if (process.env.NODE_ENV === "development") {
    console.log("User initialized successfully with id:", id);
  }

  getConfigIDs(id);
  setUserConfig({
    backend: user_object.config,
    frontend: user_object.frontend_config,
  });
  setCorrectSettings(user_object.correct_settings);
  setLoadingConfig(false);
  showSuccessToast("User Initialized");
  initialized.current = true;
};
```

### Change 3: Add session recovery handler
**Location:** Add new function after initUser
**New Code:**
```typescript
const handleSessionRecovery = async (): Promise<void> => {
  console.log("Initiating session recovery...");
  
  // Clear all session data
  clearSession();
  
  // Check if we have stored credentials for re-auth
  const storedUserId = localStorage.getItem('lastUserId');
  
  if (storedUserId) {
    // Attempt automatic re-authentication
    try {
      const reAuthResult = await attemptReAuthentication(storedUserId);
      
      if (reAuthResult.success) {
        // Re-authentication successful
        setId(storedUserId);
        await initUser();
        showSuccessToast("Session Restored", "You've been logged back in");
        return;
      }
    } catch (error) {
      console.error("Re-authentication failed:", error);
    }
  }
  
  // Manual re-authentication required
  showInfoToast(
    "Login Required",
    "Redirecting to login page..."
  );
  
  // Redirect after brief delay
  setTimeout(() => {
    window.location.href = '/login';
  }, 2000);
};

const attemptReAuthentication = async (userId: string): Promise<{ success: boolean }> => {
  try {
    // Call backend re-auth endpoint
    const response = await fetch(`${host}/auth/refresh/${userId}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include', // Include cookies for refresh token
    });
    
    if (response.ok) {
      const data = await response.json();
      // Store new session token if provided
      if (data.sessionToken) {
        localStorage.setItem('sessionToken', data.sessionToken);
      }
      return { success: true };
    }
    
    return { success: false };
  } catch (error) {
    console.error("Re-authentication error:", error);
    return { success: false };
  }
};

const clearSession = (): void => {
  // Clear all session-related data
  localStorage.removeItem('userId');
  localStorage.removeItem('sessionToken');
  localStorage.removeItem('userConfig');
  sessionStorage.clear();
  
  // Reset context state
  setId(null);
  setUserConfig(null);
  setCorrectSettings(null);
  setConfigIDs([]);
  setActiveConfig(null);
  setLoadingConfig(false);
  initialized.current = false;
  
  // Clear session status
  setSessionStatus({
    isValid: false,
    isInitializing: false,
    lastValidated: null,
    errorCount: 0,
  });
};

const validateSession = async (): Promise<boolean> => {
  if (!id) return false;
  
  try {
    const response = await fetch(`${host}/auth/validate/${id}`, {
      method: 'GET',
      headers: { 
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('sessionToken')}`,
      },
    });
    
    const isValid = response.ok;
    
    setSessionStatus(prev => ({
      ...prev,
      isValid,
      lastValidated: isValid ? new Date() : prev.lastValidated,
    }));
    
    return isValid;
  } catch (error) {
    console.error("Session validation error:", error);
    return false;
  }
};
```

### Change 4: Add global error event listener
**Location:** Add to useEffect hooks section
**New Code:**
```typescript
// Listen for session errors from API calls
useEffect(() => {
  const handleSessionError = (event: CustomEvent) => {
    console.log("Session error detected:", event.detail);
    
    if (sessionStatus.isValid) {
      // First session error - initiate recovery
      handleSessionRecovery();
    }
  };
  
  const handleRefreshCollections = () => {
    // Refresh collections when requested
    if (id) {
      getConfigIDs(id);
    }
  };
  
  const handleHighlightField = (event: CustomEvent) => {
    // Handle field highlighting for validation errors
    const { fieldName } = event.detail;
    // This would trigger UI updates to highlight the field
    console.log(`Field validation error: ${fieldName}`);
  };
  
  window.addEventListener('session-expired', handleSessionError as EventListener);
  window.addEventListener('refresh-collections', handleRefreshCollections);
  window.addEventListener('highlight-field', handleHighlightField as EventListener);
  
  return () => {
    window.removeEventListener('session-expired', handleSessionError as EventListener);
    window.removeEventListener('refresh-collections', handleRefreshCollections);
    window.removeEventListener('highlight-field', handleHighlightField as EventListener);
  };
}, [id, sessionStatus.isValid]);
```

### Change 5: Add periodic session validation
**Location:** Add to useEffect hooks section
**New Code:**
```typescript
// Periodic session validation
useEffect(() => {
  if (!id || !sessionStatus.isValid) return;
  
  const validationInterval = setInterval(async () => {
    const isValid = await validateSession();
    
    if (!isValid) {
      console.log("Session validation failed, initiating recovery...");
      await handleSessionRecovery();
    }
  }, 5 * 60 * 1000); // Validate every 5 minutes
  
  return () => clearInterval(validationInterval);
}, [id, sessionStatus.isValid]);
```

### Change 6: Update context provider value
**Location:** Context provider return statement
**New Code:**
```typescript
return (
  <SessionContext.Provider
    value={{
      id,
      setId,
      userConfig,
      setUserConfig,
      sessionStatus,
      validateSession,
      recoverSession: handleSessionRecovery,
      clearSession,
      // ... other existing values
    }}
  >
    {children}
  </SessionContext.Provider>
);
```

## Agent Workflow

### Step 1: Implementation Agent
1. Open `/opt/elysia-frontend/app/components/contexts/SessionContext.tsx`
2. Add SessionStatus interface and new methods to context type
3. Enhance initUser with error detection and recovery logic
4. Add handleSessionRecovery function
5. Add clearSession and validateSession functions
6. Add global error event listeners
7. Add periodic session validation
8. Update context provider with new values

### Step 2: Validation Agent
1. Verify TypeScript compilation: `npm run build`
2. Check all new functions are properly typed
3. Ensure event listeners are properly cleaned up
4. Verify session recovery flow logic

### Step 3: Testing Agent
1. Test session expiry triggers recovery
2. Test automatic re-authentication flow
3. Test manual login redirect
4. Test periodic validation
5. Test error event handling

## Success Criteria
- [ ] Session status tracked accurately
- [ ] 401 errors trigger recovery flow
- [ ] Automatic re-authentication attempted when possible
- [ ] Clean redirect to login when needed
- [ ] No error toast spam for session errors
- [ ] Periodic validation prevents stale sessions
- [ ] Event listeners properly managed
- [ ] TypeScript compilation succeeds

## Rollback Plan
If issues occur:
1. Remove new session tracking code
2. Keep original initUser function
3. Disable event listeners
4. Remove periodic validation
5. Fall back to simple error toasts

## Notes
- Prevents error toast spam by tracking error count
- Attempts automatic recovery before redirecting
- Cleans up all session data on expiry
- Integrates with Phase 1 error parser events
- Ready for Phase 4 testing implementation