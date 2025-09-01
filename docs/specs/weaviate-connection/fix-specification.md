# Weaviate Local Connection Fix Specification

## Problem Statement
When configuring Elysia to connect to a local Weaviate instance, users encounter the error:
- `Invalid port: '8080:443'`

This occurs when saving configuration with:
- URL: `http://localhost:8080`
- Local mode: `WEAVIATE_IS_LOCAL=true`

## Root Cause Analysis

### Current Behavior
The backend's `ClientManager` class in `/opt/elysia/elysia/util/client.py` has a logic flow issue where:

1. When `weaviate_is_local=True` and a URL is provided, the code attempts to use local connection
2. However, it doesn't return early after setting up the local connection
3. The code falls through to subsequent logic that attempts cloud connection
4. The Weaviate Python client's `connect_to_weaviate_cloud()` function incorrectly parses `http://localhost:8080` and appends `:443` (HTTPS default port)

### Frontend Analysis
**No frontend changes are required.** The frontend is correctly:
- Sending the URL as entered by the user
- Setting the `weaviate_is_local` flag appropriately
- The error messages displayed are coming from the backend

## Backend Fix Required

### File: `/opt/elysia/elysia/util/client.py`

### Issue 1: `get_client()` method (lines 297-333)

**Current Code Flow:**
```python
def get_client(self) -> WeaviateClient:
    if self.weaviate_is_local and self.wcd_url is not None:
        # Sets up local connection
        return weaviate.connect_to_local(...)
    
    # This check catches local connections without API key
    if self.wcd_url is None or self.wcd_api_key is None:
        raise ValueError("WCD_URL and WCD_API_KEY must be set")
    
    # Falls through to cloud connection for local URLs
    return weaviate.connect_to_weaviate_cloud(...)
```

**Problem:** 
- After returning from local connection block, the code continues to check for API key
- For local connections without API key, it either errors or attempts cloud connection

**Required Fix:**
- Change the condition on line 321 to only check for cloud connections
- Replace: `if self.wcd_url is None or self.wcd_api_key is None:`
- With: `if not self.weaviate_is_local and (self.wcd_url is None or self.wcd_api_key is None):`

### Issue 2: `get_async_client()` method (lines 335-363)

**Current Code Flow:**
```python
async def get_async_client(self) -> WeaviateAsyncClient:
    if self.weaviate_is_local and self.wcd_url is not None:
        # Sets up local connection
        return weaviate.use_async_with_local(...)
    
    # Same issue - checks for API key even for local
    if self.wcd_url is None or self.wcd_api_key is None:
        raise ValueError("WCD_URL and WCD_API_KEY must be set")
    
    # Falls through to cloud connection
    return weaviate.use_async_with_weaviate_cloud(...)
```

**Required Fix:**
- Apply same conditional fix as `get_client()`
- Ensure local connections don't require API key validation

### Issue 3: Connection validation logic (optional improvement)

**Current Code (line 258-259):**
```python
self.is_client = self.wcd_url != "" and (
    self.wcd_api_key != "" or self.weaviate_is_local
)
```

**Note:** This logic appears correct - it allows local connections without API key.

## Implementation Steps

1. **Update `get_client()` method:**
   - Modify line 321 to add `not self.weaviate_is_local` check
   - Ensure local connections bypass API key requirement

2. **Update `get_async_client()` method:**
   - Apply same fix to async client creation
   - Modify line ~355 with same conditional logic

3. **Add logging for debugging:**
   - Log when using local vs cloud connection
   - Log the parsed host/port values for local connections

## Testing Requirements

1. **Local Weaviate Setup:**
   - Ensure Weaviate is running on `localhost:8080`
   - Verify with: `curl http://localhost:8080/v1/schema`

2. **Configuration Test:**
   - Set `WCD_URL=http://localhost:8080`
   - Set `WEAVIATE_IS_LOCAL=true`
   - Leave `WCD_API_KEY` empty or unset
   - Save configuration through UI

3. **Expected Result:**
   - No "Invalid port: '8080:443'" error
   - Successful connection to local Weaviate
   - Collections list loads properly

## Alternative Solutions Considered

1. **Frontend URL Parsing:** Could parse and reformat URLs in frontend, but the issue is in backend logic flow
2. **Environment Variable Only:** Could bypass UI configuration for local, but reduces user flexibility
3. **Separate Local Config:** Could have completely separate configuration path, but adds complexity

## Recommendation

Implement the backend fix as specified. This is a minimal change that:
- Preserves existing functionality for cloud connections
- Properly handles local connections without API keys
- Doesn't require frontend changes
- Maintains backward compatibility