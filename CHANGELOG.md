# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Fixed

- `npm test` now runs on Node 22 and Node 24. The previous script, `node --test test/`, treated the directory as a module path and failed with `MODULE_NOT_FOUND`. The script now runs `node --test test/index.test.js`.

### Added

- GitHub Actions CI across Node 18, 20, 22, 24 and 26.
- npm package metadata: `exports`, `files`, `engines`, repository, bugs and homepage fields.
- Runnable Node.js examples, a sample-file generator, `CHANGELOG.md` and `CONTRIBUTING.md`.
- Extra tests for parsing, empty files, abort, progress reporting and the lower-level scan helpers.

## [0.1.0] - 2026-10-19

### Added

- Initial release: index, random-access rows, search, byte-exact slice and Excel-sized split for large CSV files in the browser or Node.js.
