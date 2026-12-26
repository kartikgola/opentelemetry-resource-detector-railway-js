# Changelog

All notable changes to this project are documented in this file.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/).

## [Unreleased]

## [0.1.0] - 2026-12-26

### Added

- `railwayDetector` and `RailwayDetector`, which detect `cloud.*`, `service.*`,
  `deployment.*`, `vcs.*`, and `railway.*` resource attributes from Railway's
  provider-injected environment variables.
- `attributeFilter` option to control which attributes are reported.
