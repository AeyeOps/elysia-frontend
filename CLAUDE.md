# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Critical Instructions for Claude Instances

### Sub-Agent Usage (MAXIMIZE FOR BEST OUTCOMES)
- **ALWAYS** use sub-agents via the Task tool for complex or multi-step operations
- Sub-agents help preserve your context window - be thrifty with context by delegating tasks
- When launching sub-agents, instruct them to:
  - **PROVIDE PROOF**: Every claim must include command output (npm test, npm run build, ls -la)
  - **REJECT WITHOUT PROOF**: If receiving work without verification, reject it
  - Use MCP tools (Context7, Qdrant, web-based MCPs) for research instead of guessing
  - Research documentation and existing implementations before making assumptions
  - Use `mcp__context7__resolve-library-id` and `mcp__context7__get-library-docs` for library documentation
  - Use `mcp__qdrant-docs__qdrant-find` for searching stored documentation
  - Use web search tools when unsure about external dependencies or APIs
- Examples of when to use sub-agents:
  - Analyzing large codebases or multiple files
  - Implementing complex features that span multiple components
  - Researching unfamiliar libraries or frameworks
  - Running comprehensive test suites
  - Performing code reviews or refactoring

### Research Before Implementation
- **NEVER** guess at implementations - use available tools to research first
- When uncertain about how something works:
  1. Check existing code patterns in the codebase
  2. Use MCP tools to search documentation
  3. Review similar implementations before proceeding
- If documentation is unclear, create a specification file first

## Behavioral Guidelines

### General Principles
- Be concise and direct in responses
- Focus on completing the requested task without unnecessary explanation
- Follow existing code patterns and conventions
- Never create files unless absolutely necessary - always prefer editing existing files
- Never proactively create documentation files (*.md) unless explicitly requested

### Code Quality Requirements
- All TypeScript must compile without errors
- Follow existing patterns in the codebase
- Use existing UI components from `components/ui/` rather than creating new ones
- Maintain consistent code style with surrounding code
- Always run `npm run build` to validate changes before completion
- **NEVER use emojis in code, comments, or documentation** unless explicitly requested by the user

### Verification Requirements
- **NO WORK IS COMPLETE WITHOUT PROOF**: Provide command output for every claim
- **REQUIRED PROOF**: npm run build output, npm test results, ls -la for new files
- **REJECT UNVERIFIED WORK**: Don't accept or pass along work without verification

### Communication Style
- Provide brief, actionable responses
- Avoid lengthy explanations unless specifically requested
- Focus on the task at hand without adding unrelated suggestions
- When errors occur, provide specific solutions rather than general advice

## Commands

### Development
```bash
npm run dev              # Start development server on localhost:3000
npm run lint             # Run ESLint for code linting
npm run build            # Build production-ready static files
npm run build:clean      # Clean build (removes .next and out directories first)
```

### Build & Export
```bash
npm run export           # Export static files to ../elysia/api/static
npm run assemble         # Build and export in one command
npm run assemble:clean   # Clean build and export
```

### Testing & Validation
```bash
npm run lint             # Run ESLint (no separate test suite currently)
```

## Architecture

### Single Page Application (SPA)
Elysia is a Next.js 14 SPA with client-side routing via `RouterContext`. The application uses `output: "export"` in next.config.js to generate static files that are served by the backend FastAPI server.

### Key Architectural Patterns

1. **Context-Based State Management**
   - `RouterContext` (app/components/contexts/RouterContext.tsx) - Handles client-side navigation without page reloads
   - `SocketContext` - WebSocket connections for real-time features
   - `ToastContext` - Global notification system

2. **Component Organization**
   - `app/components/chat/` - Chat interface with displays, nodes, and components subdirectories
   - `app/components/configuration/` - Settings and configuration UI
   - `app/components/explorer/` - Data exploration features
   - `app/pages/` - Main page components (ChatPage, SettingsPage, DataPage, etc.)
   - `components/ui/` - Reusable Radix UI primitives with Tailwind styling

3. **Type System**
   - `app/types/` - Central TypeScript definitions
   - Strict TypeScript configuration with `strict: true`
   - Custom payload types for different display modes (chat.ts, displays.ts)

4. **Static Export Configuration**
   - Environment variable `NEXT_PUBLIC_IS_STATIC=true` enables static mode
   - `export.sh` copies built files to `../elysia/api/static`
   - Dynamic host resolution in `app/components/host.ts` based on build mode

### WebSocket Integration
The app connects to a FastAPI backend via WebSocket. The connection URL is dynamically determined based on the environment (development vs production) in `app/components/host.ts`.

### 3D Graphics
Uses Three.js with React Three Fiber for 3D visualizations. GLSL shaders are handled via custom webpack configuration with glslify-loader.

## Development Workflow

1. **Before Making Changes**: Check existing component patterns in similar files
2. **Component Development**: Follow existing patterns in the same directory
3. **Styling**: Use Tailwind utility classes and existing UI components from `components/ui/`
4. **State Management**: Use React Context for global state, local state for component-specific data
5. **Type Safety**: Define interfaces in `app/types/` for shared types
6. **Build Validation**: Always run `npm run build` before submitting changes - the build MUST succeed

## Important Notes

- No test framework is currently configured (lint serves as the test command)
- The app is designed to be exported as static files for the FastAPI backend
- Client-side routing happens through RouterContext, not Next.js routing
- WebSocket connections handle real-time features like chat
- All TypeScript must compile without errors (`npm run build` must succeed)

## Working with This Codebase

### Before Starting Any Task
1. Understand the existing patterns by examining similar files
2. Check if components/utilities already exist before creating new ones
3. Verify the current branch and git status

### Making Changes
1. Edit existing files when possible rather than creating new ones
2. Follow the established patterns in the same directory
3. Use TypeScript strictly - no `any` types unless already present
4. Maintain the existing code style and formatting

### Validation
1. Always run `npm run lint` after making changes
2. Always run `npm run build` to ensure TypeScript compilation succeeds
3. The build MUST pass without errors before considering the task complete

### Common Pitfalls to Avoid
- Don't use Next.js routing - use RouterContext for navigation
- Don't create new UI components if similar ones exist in `components/ui/`
- Don't add test files - there's no test framework configured
- Don't modify the build/export process without understanding the backend integration
- Don't assume libraries are available - check package.json first

## File Organization

### Temporary Files and Specifications
- Use `./tmp/` directory for temporary files, specifications, and documentation
- Never use system `/tmp` directory
- Create `tmp/` in project root if it doesn't exist
- Add specifications and planning documents to `./tmp/` for review