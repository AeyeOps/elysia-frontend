# Weaviate Schema Mismatch Issue

## Errors
1. **Loading configs**: `no such prop with name 'user_id' found in class 'ELYSIACTL_CONFIG__'`
2. **Saving configs**: `no such prop with name 'default' found in class 'ELYSIACTL_CONFIG__'`

## Root Cause
The Weaviate collection schema doesn't match what the application expects. The `ELYSIACTL_CONFIG__` collection is missing critical properties:
- `user_id` - required for filtering configs by user
- `default` - required for marking default configurations

## Potential Solutions

### Option 1: Schema Migration
The backend needs to update the collection schema to include `user_id`

### Option 2: Fresh Collection Creation  
Delete and recreate the collections with the correct schema

### Option 3: Schema Check on Startup
Backend should verify schema matches expectations and update if needed

## Impact
- Configuration loading fails
- Users can't access their saved configurations  
- Application can't initialize properly

## Related Issues
1. **Forced API Key Requirement**: Even for local Weaviate, API key is being required
2. **Missing icon.svg**: 404 error for icon resource
3. **aria-hidden warning**: Accessibility issue with modal/toast components