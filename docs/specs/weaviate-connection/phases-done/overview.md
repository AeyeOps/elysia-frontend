# Weaviate Connection Issue - Specification Overview

## Problem Summary
Local Weaviate connections fail with error: `Invalid port: '8080:443'`

## Status: BACKEND FIX REQUIRED ⚠️
**Frontend Status:** ✅ Clean - No changes needed  
**Backend Status:** ❌ Requires fix in `/opt/elysia/elysia/util/client.py`

## Issue Description
When users configure a local Weaviate instance (`http://localhost:8080`), the backend incorrectly appends `:443` to the port, resulting in `8080:443` which is invalid.

## Root Cause
The backend's `ClientManager` class has a logic flow issue where:
1. Local connection setup begins correctly
2. Code doesn't return early after local setup
3. Falls through to cloud connection logic
4. Cloud connection function incorrectly parses localhost URLs

## Documents in This Specification

### 1. Investigation Phase
- `investigation/component-mapper.md` - Frontend component analysis (all clean)
- `investigation/backend-analysis.md` - Backend issue identification

### 2. Implementation Phase  
- `fix-specification.md` - Detailed fix requirements for backend
- `testing-requirements.md` - Test cases and validation

## Quick Facts
- **Frontend URLs are handled correctly** - No manipulation or port appending
- **Backend is the source of the bug** - In Python Weaviate client logic
- **Fix is straightforward** - Add conditional check for local connections

## Action Items
1. ✅ Frontend investigation complete - no issues found
2. ⏳ Backend fix required in `client.py`
3. ⏳ Testing with local Weaviate instance
4. ⏳ Validation of fix

## Related Error Handling Improvements
This issue exposed the need for better error messages, which has been addressed in the error-handling specs with improved error extraction from backend responses.