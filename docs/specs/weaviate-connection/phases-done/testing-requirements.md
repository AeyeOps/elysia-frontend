# Weaviate Connection Testing Requirements

## Test Environment Setup

### Prerequisites
1. **Local Weaviate Instance**
   ```bash
   docker run -d \
     --name weaviate \
     -p 8080:8080 \
     -p 50051:50051 \
     semitechnologies/weaviate:latest
   ```

2. **Verify Weaviate is Running**
   ```bash
   curl http://localhost:8080/v1/schema
   # Should return JSON schema response
   ```

## Test Cases

### Test Case 1: Local Connection Configuration
**Objective:** Verify local Weaviate connection works without API key

**Steps:**
1. Navigate to Settings page
2. In Weaviate Cluster section:
   - Toggle "Weaviate Is Local" to ON
   - Set URL to `http://localhost:8080`
   - Leave API Key empty
3. Save configuration
4. Navigate to Data page

**Expected Result:**
- No error messages
- Collections load successfully
- No "Invalid port: '8080:443'" error

**Current Result (Before Fix):**
- Error: "Invalid port: '8080:443'"
- Failed to load collections

### Test Case 2: Cloud Connection Configuration
**Objective:** Ensure cloud connections still work properly

**Steps:**
1. Navigate to Settings page
2. In Weaviate Cluster section:
   - Toggle "Weaviate Is Local" to OFF
   - Set URL to valid cloud URL
   - Set API Key to valid key
3. Save configuration

**Expected Result:**
- Configuration saves successfully
- Cloud connection established

### Test Case 3: Local Storage Configuration
**Objective:** Verify storage can use same local cluster

**Steps:**
1. Configure local Weaviate (Test Case 1)
2. In Elysia Storage section:
   - Click "Use Same Cluster"
   - Verify URL is copied
   - Toggle local storage if needed
3. Save configuration

**Expected Result:**
- Storage URL matches Weaviate URL
- No errors on save

### Test Case 4: Error Message Display
**Objective:** Verify improved error messages are shown

**Steps:**
1. Configure invalid Weaviate connection
2. Attempt to save
3. Check error messages in:
   - Toast notifications
   - Browser console

**Expected Result:**
- Specific error message displayed (not generic 500)
- Console shows detailed error information

## Validation Checklist

### Frontend Validation
- [ ] URL input accepts `http://localhost:8080`
- [ ] Local toggle properly enables/disables API key requirement
- [ ] Configuration saves without frontend errors
- [ ] Error messages are specific and helpful

### Backend Validation (After Fix)
- [ ] Local connections bypass cloud connection logic
- [ ] No port appending for localhost URLs
- [ ] API key not required for local connections
- [ ] Proper early return in `get_client()` method
- [ ] Proper early return in `get_async_client()` method

## Regression Testing

### Areas to Verify Still Work
1. **Cloud Connections**
   - Existing cloud configurations
   - New cloud configurations
   - API key validation for cloud

2. **Configuration Management**
   - Loading saved configs
   - Switching between configs
   - Default config selection

3. **Collections Operations**
   - List collections
   - Create collections
   - Access collection data

## Debug Information to Collect

If issues occur, collect:
1. Browser console errors
2. Network tab responses (especially 500 errors)
3. Backend logs showing:
   - URL parsing
   - Connection type (local vs cloud)
   - Weaviate client initialization

## Success Criteria

The fix is successful when:
1. Local Weaviate connections work without API key
2. No "Invalid port" errors occur
3. Cloud connections continue to work
4. Error messages are specific and actionable
5. All regression tests pass