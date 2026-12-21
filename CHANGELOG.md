# Changelog

All notable changes to this project are documented here.
The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [Semantic Versioning](https://semver.org/).

## [Unreleased]

### Added

- Monorepo scaffold with npm workspaces, TypeScript, ESLint, Prettier and Vitest.
- `@tsugi/schema`: validated data shapes for vehicles, service items, service records,
  fluids, odometer readings and issues, plus a versioned export envelope.
- `@tsugi/scheduler`: pure functions that work out when each service is due and explain it
  in plain language.
- CI on Linux, macOS and Windows; Dependabot for npm and GitHub Actions.
