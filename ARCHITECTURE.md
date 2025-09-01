# Elysia Architecture Overview

## System Architecture

Elysia consists of two main components that work together:

```
┌─────────────────────────────────────────────────────────────┐
│                     Elysia System                             │
├───────────────────────────┬───────────────────────────────────┤
│   Frontend (Next.js)      │      Backend (FastAPI)            │
│   /opt/elysia-frontend    │      /opt/elysia                  │
└───────────────────────────┴───────────────────────────────────┘
```

## Build & Deployment Flow

```
1. Development Phase
   ├── Frontend: npm run dev (localhost:3000)
   └── Backend: elysia start (localhost:8000)

2. Build Phase
   └── Frontend: npm run build
       └── Creates static files in 'out/' directory

3. Export Phase
   └── export.sh script
       └── Copies 'out/*' to '../elysia/api/static/'

4. Production Deployment
   └── FastAPI serves the static frontend
       ├── Serves index.html at root (/)
       ├── Serves _next assets at /_next
       └── Serves other static files at /static
```

## Integration Architecture

### Frontend → Backend Integration

```
Frontend (React/Next.js)
    │
    ├── Static Export (next build)
    │   └── Generates static HTML/JS/CSS
    │
    ├── WebSocket Connection
    │   └── Real-time communication (ws://localhost:8000/ws/)
    │
    └── API Calls
        └── RESTful endpoints (/api/*, /collections/*, etc.)
            
Backend (FastAPI)
    │
    ├── Static File Server
    │   ├── /opt/elysia/elysia/api/static/ (frontend files)
    │   ├── Serves at root (/) and /_next
    │   └── Single Page Application routing
    │
    ├── WebSocket Handler
    │   └── Real-time chat and data streaming
    │
    └── API Endpoints
        ├── /init - Initialization
        ├── /ws - WebSocket connections
        ├── /collections - Data collections
        ├── /user/config - User configuration
        ├── /tree/config - Decision tree configuration
        ├── /feedback - User feedback
        └── /tools - Custom tools
```

## Key Architectural Decisions

### 1. Static Export Strategy
- **Why**: Simplifies deployment - single FastAPI server serves everything
- **How**: Next.js builds to static files, copied to backend's static directory
- **Benefits**: No separate frontend server needed, easier deployment

### 2. Client-Side Routing
- **Implementation**: RouterContext instead of Next.js routing
- **Reason**: Works better with static export and SPA architecture
- **Result**: Smooth navigation without page reloads

### 3. WebSocket for Real-Time Features
- **Use Cases**: Chat interface, live data updates
- **Connection**: Dynamically determined based on environment
- **Fallback**: Regular API calls for non-real-time features

### 4. Unified Deployment
- **Single Server**: FastAPI serves both API and frontend
- **Path Structure**: 
  - `/` - Frontend application
  - `/api/*` - Backend API endpoints
  - `/ws/*` - WebSocket connections
  - `/_next/*` - Next.js static assets

## Local Development Workflow

```bash
# Terminal 1 - Backend
cd /opt/elysia
elysia start  # Runs on port 8000

# Terminal 2 - Frontend Development
cd /opt/elysia-frontend
npm run dev   # Runs on port 3000

# Building for Production
cd /opt/elysia-frontend
npm run assemble  # Builds and exports to backend
```

## Production Deployment

When deployed, the system runs as a single FastAPI application:

1. **FastAPI starts** on configured port (default 8000)
2. **Serves frontend** from `/elysia/api/static/`
3. **Handles API requests** through defined routes
4. **Manages WebSocket** connections for real-time features
5. **Single entry point** - users access everything through the FastAPI server

## File Structure Mapping

```
/opt/elysia-frontend/out/        →  /opt/elysia/elysia/api/static/
    ├── index.html               →      ├── index.html
    ├── _next/                   →      ├── _next/
    │   ├── static/              →      │   ├── static/
    │   └── ...                  →      │   └── ...
    └── [other assets]           →      └── [other assets]
```

## Environment Configuration

### Frontend Environment Variables
- `NEXT_PUBLIC_IS_STATIC=true` - Enables static export mode
- Dynamic host resolution based on this flag

### Backend Configuration
- Serves static files when available
- Falls back to API-only mode if no static files
- CORS configured for development (localhost:3000)

## Benefits of This Architecture

1. **Simplified Deployment**: Single server to deploy and manage
2. **Consistent URL Structure**: Everything under one domain
3. **Easier Development**: Clear separation of concerns
4. **Performance**: Static files served directly, API for dynamic data
5. **Scalability**: Can easily separate frontend/backend if needed later

## Future Considerations

- Frontend and backend can be separated if scaling requirements change
- CDN can be added for static assets
- Multiple backend instances can be load-balanced
- Frontend can be deployed to edge locations independently