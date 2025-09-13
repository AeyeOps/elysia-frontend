# Error Handling Test Plan

## What We've Improved
1. Created reusable error handling utility (`app/api/utils/errorHandler.ts`)
2. Refactored API calls to extract actual error messages from backend
3. Frontend now displays specific errors instead of generic "500 Internal Server Error"

## Test Scenarios

### 1. User Not Found Error
**Previous behavior:** Generic "500 Internal Server Error"
**Expected now:** "User a607e4a989144f3b2d24c188a9decb5c not found. Please initialise a user first (by calling `add_user_local`)."

**How to test:**
1. Clear browser storage/cookies
2. Navigate to the app
3. Check console and toast messages

### 2. Configuration Save Error
**Test:** Try saving configuration without proper Weaviate connection
**Expected:** Specific error about Weaviate connection/API keys

### 3. Collections List Error  
**Test:** Access collections without proper initialization
**Expected:** Specific error message about missing user or Weaviate connection

## What to Check in Browser Console

Look for improved error messages in format:
```
Initializing user failed! status: 401, error: User not found. Please initialise a user first
```

Instead of:
```
Initializing user failed! status: 500, error: Internal Server Error
```

## Verification Steps

1. **Build and run the app:**
   ```bash
   npm run dev
   ```

2. **Open browser DevTools Console**

3. **Test each scenario and verify:**
   - Error toast shows specific message
   - Console logs show detailed error
   - No generic "500" messages appear

4. **Check these specific API calls:**
   - `initializeUser` - Should show user-specific errors
   - `saveConfig` - Should show config validation errors  
   - `getConfigList` - Should show list retrieval errors
   - `getCollections` - Should show collection access errors

## Success Criteria
✅ No more generic "500 Internal Server Error" messages
✅ Users see actionable error messages
✅ Console shows detailed error information for debugging
✅ Error handling code is DRY (Don't Repeat Yourself)

## Notes
- Backend recovery decorator provides the error messages
- Frontend extracts and displays them properly
- Auto-initialization may prevent some errors from occurring