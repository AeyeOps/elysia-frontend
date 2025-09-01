# Changelog

All notable changes to the Elysia frontend will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.2.5] - 2025-09-01

### Fixed
- Fixed null pointer crashes in configuration validation when settings object is undefined
- Added proper null checks in useConfigValidation hook to handle incomplete backend responses
- Local Weaviate mode now properly bypasses API key validation
- Improved error handling to display specific backend error messages instead of generic "500 Internal Server Error"
- Created centralized error handling utility to reduce code duplication across API calls

### Changed
- Refactored all API call error handling to use new extractErrorMessage utility
- Enhanced validation logic to handle both local and cloud Weaviate configurations

## [0.2.4] - 2025-01-01

### Added
- CLAUDE.md file with comprehensive guidance for Claude Code instances
- ARCHITECTURE.md documenting the unified deployment architecture
- Critical instructions for maximizing sub-agent usage and MCP tool research
- Temporary files guidance for using project ./tmp/ directory

### Fixed
- Export script path corrected to match Python package structure (`../elysia/elysia/api/static`)

### Changed
- Enhanced CLAUDE.md with sub-agent delegation best practices
- Updated export.sh to correctly reference backend static directory

## [0.2.3] - 2024-12-31

### Added
- Conditional validation for local Weaviate configurations
- Self-healing error display improvements

### Changed
- Product display adjustments for better visual presentation
- Data Explorer UI improvements
- Data dashboard design adjustments

### Fixed
- Linting errors with callbacks
- Display view adjustments

## Previous Versions
For earlier versions, please refer to the git commit history.