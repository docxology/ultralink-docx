# UltraLink

UltraLink is a JavaScript library for representing entities, typed directed
relationships, and their metadata in a knowledge graph. The library provides
data exports including JSON, GraphML and CSV, along with graph views and
additional format integrations.

- [Documentation](docs/README.md)
- [Install from source](docs/getting-started/installation-guide.md)
- [Build and export your first graph](docs/getting-started/quick-start.md)
- [Shipped JavaScript interfaces](docs/api/shipped.md)
- [Software manuscript](docs/manuscript/README.md)
- [Changelog](CHANGELOG.md) · [Citation](CITATION.cff) · [License](LICENSE)

## Install and run

Use Node.js 22.22.2 or later on the 22.x line, Node.js 24.15.0 or later
on the 24.x line, or Node.js 26.0.0 or later. These ranges match the locked
`jsdom` dependency.

For the full suite, install the native graphics dependencies from the
[installation guide](docs/getting-started/installation-guide.md), then run:

```bash
npm ci
npm test
```

For portable JSON, GraphML, and CSV checks, use `npm ci --ignore-scripts`
and run the [focused data tests](docs/contributing/development-setup.md).
The portable setup does not cover the full graphics suite.

Build a first graph and export it by following the
[quick start](docs/getting-started/quick-start.md); see the
[installation guide](docs/getting-started/installation-guide.md) for the full
native graphics setup and the [development setup](docs/contributing/development-setup.md)
for focused test commands.
