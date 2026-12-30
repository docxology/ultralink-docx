# Changelog

All notable changes to UltraLink will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Calendar Versioning](https://calver.org/).

## [Unreleased]

### Added
- HTML Website export format with interactive visualization
- Full Blob export and import for complete data persistence
- System-specific output directories for all export formats
- Comprehensive test suite for all rendering targets
- Enhanced GraphML export with detailed attribute handling
- Performance benchmarking for all export formats
- Obsidian export with backlinks and frontmatter support
- Fallback visualization system for all formats (SVG, PNG, D3, Cytoscape)
- System-specific visualization examples for various knowledge domains
- Comprehensive project status documentation

### Changed
- Improved CSV export with better metadata handling
- Enhanced JSON export with configurable pretty-printing
- Optimized performance for large datasets
- Updated documentation with detailed export format information
- Enhanced test infrastructure with better mocking and async operation handling
- Improved visualization robustness across all supported systems

### Fixed
- Parse wiki-links with the default store and scan custom patterns safely, including zero-width matches.
- Export live directed parents and only the chosen template’s dependencies. Bound serialized probability tables and emit one XMLBIF 0.3 definition per variable.
- Restore callable exporters, encode KIF predicates, quote compound terms, omit undefined KIF attributes and retain GraphML attributes named `type`.
- Escape graph text in websites and visualizations. Allocate unique page and note filenames and quote Obsidian frontmatter.
- Honor PNG templates and palettes, return valid fallback images and stop writing debug copies.
- Keep graph data and links throughout the research-team pipeline, dashboard and subsets. Report failed renderer checks to the CLI.
- Update the introductory examples, source installation and local verification instructions. Align license metadata with `LICENSE`.
- Use one spelling per KIF example and the same section order for both manuscript renderers.
- Preserve both tails of logistic Bernoulli factors for RxInfer containment and dependency links without adding a Julia dependency.
- Emit keyword-parameterized Gaussian factors for RxInfer 6.1.3 and resolve multivariate Gaussian helpers in the defining module so model variables cannot shadow them.
- Preserve research graph metadata in JSON and round-trip nested CSV and GraphML attributes.
- Export an offline HTML website with working graph controls, theme assets, and custom CSS and JavaScript files.
- Search exported websites by relationship type or attributes, preserve links for quoted IDs,
  and reveal filtered entities when finding them in the graph.
- Render actual graph nodes and edges in SVG and documented wiki-links and backlinks in Obsidian.
- Keep Obsidian links and backlinks on the correct notes after relationship ID reuse.
- Keep outgoing, incoming, and combined relationship lookups on the correct endpoints after IDs are reused, without changing shipped JSON or Full Blob imports.
- Add opt-in `lossless: true` to JSON and Full Blob to store stable IDs, lookup order, and JSON-compatible row metadata.
- Keep graph archives intact when optional row metadata contains unsupported values or throws during JSON conversion.
- Preserve exact raw JSON metadata tokens and native `toJSON` hook keys.
- Preserve the last unversioned compound-ID owner's lookup and deletion behavior, including distinct legacy-only slots.
- Retain live legacy link maps after the last edge is removed and preserve their iteration order in archives.
- Keep receiver graph metadata keys that JSON or Full Blob imports do not supply.
- Restore row metadata values and exact numeric tokens in versioned archives; honor public link overrides for all imports.
- Bind archive fields only to identifiable receiver-accepted edges, preserving independent receiver writes and their overwrite behavior.
- Preserve the receiver on decode or built-in insertion validation failure; keep entity metadata and tuple deletion compatible with existing overrides.
- Restore archive metadata to the canonical entity returned by the receiver and retain the public `RelationshipManager.replayLinks` entry point.
- Read archive text without a recursive reviver and preserve receiver overwrite semantics when distinct tuples share a recovered compound ID.
- Hide superseded receiver writes during import hooks and preserve live legacy key order even when legacy-only slots are not archived.
- Retain independent receiver writes when archived IDs are reused, discard detached edges when an endpoint is deleted, and apply archived legacy order to live entries only.
- Preserve explicitly accepted archive rows alongside equal-tuple receiver writes in either write order; do not apply legacy shadow order to a reused ID.
- Preserve receiver write order when rebinding historical legacy keys or reviving an archive edge, and apply directional archive order around receiver additions.
- Count each self-loop once in combined lookups. Preserve retry-safe deletion by insertion tuple after retyping.
- Restore surviving edges behind colliding legacy link keys and export both edges with their actual endpoints in RxInfer.
- Keep recovered edges under their original legacy keys and emit RxInfer self-loop attribute factors.
- Generate real graph SVG in synchronous Full Blob exports and runnable Python scenes for Manim.
- Restore discovered export test entrypoints and include all non-performance suites in `npm test`.
- Importing the example renderer no longer starts rendering; its CLI still renders all bundled systems.
- Report per-system example export failures and exit nonzero for incomplete CLI renders without discarding successful outputs.
- Keep existing website pages and assets intact when an example rerender fails to generate a website.
- Keep KIF, Bayesian JSON, RxInfer, Full Blob, and graph visualization files intact
  when the example renderer cannot regenerate them; report failures in separate diagnostics.
- Reject example Full Blobs with failed embedded exports and keep rendering later
  formats when a generator throws an unprintable value.
- Write restorable compact Full Blob archives in the example renderer and keep
  prior Full Blob files intact if serialization or writing fails.
- Keep the example renderer's Obsidian note filenames as returned by the exporter
  so wiki links resolve without an extra `.md` suffix.
- Isolate KIF rendering test output from tracked samples and generate the
  temporary files even when only the KIF validation tests are selected.
- Resolved issues with GraphML attribute serialization
- Fixed relationship counting in Full Blob exports
- Corrected theme handling in HTML Website exports
- Addressed precision issues in JSON exports
- Fixed visualization testing issues related to D3.js integration
- Resolved UltraLink constructor issues in testing environment
- Added proper cleanup for async operations in tests

## [2026.12.29] (planned)

### Changed

- Use calendar versions for new development across the npm package, Python
  metadata, citation and manuscript. The dependency graph is unchanged.

## [0.1.0] - 2025-03-03

### Added
- Initial release with core UltraLink functionality
- Basic entity and relationship management
- Support for attributes and metadata
- JSON export format
- GraphML export format
- CSV export format
- Basic documentation and examples

[Unreleased]: https://github.com/docxology/ultralink-docx/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/docxology/ultralink-docx/releases/tag/v0.1.0