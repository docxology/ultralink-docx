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
- [Changelog](CHANGELOG.md) · [Citation](CITATION.cff) · [License](License.md)

## Install and run

Requires Node.js and npm (verified with Node.js 22.15.0 and npm 10.9.2).

```bash
npm ci --ignore-scripts   # portable JSON/GraphML/CSV checks
# or: npm ci               # full environment including native canvas
npm test
```

Build a first graph and export it by following the
[quick start](docs/getting-started/quick-start.md); see the
[installation guide](docs/getting-started/installation-guide.md) for the full
native graphics setup and the [development setup](docs/contributing/development-setup.md)
for focused test commands.
