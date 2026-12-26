# API index — UltraLink

UltraLink is a JavaScript/Node library (`package.json` main: `src/index.js`).
See [README.md](README.md) for the entry-point table and the existing references in
[`api-reference.md`](api-reference.md), [`core.md`](core.md), [`temporal-api.md`](temporal-api.md),
[`ultralink-core.md`](ultralink-core.md), and [`shipped.md`](shipped.md).

| Surface | Location | Notes |
| --- | --- | --- |
| `UltraLink` class | `src/ultralink.js`, `src/index.js` | Construct with `new UltraLink(options)`; add/query entities, relationships, vectors, and temporal versions. |
| Core entity/relationship managers | `src/lib/entity-manager.js`, `src/lib/relationship-manager.js` | CRUD and query operations used by `UltraLink`. |
| Parser and types | `src/core/parser.js`, `src/core/types.js` | Input parsing and graph type definitions. |
| Exporters | `src/lib/exporters/` | JSON, GraphML, CSV, Obsidian, KIF, Bayesian network, RxInfer, full-blob, HTML website, and visualization exporters. |
| Integrity checking | `src/integrity/checker.js` | Graph integrity utilities. |

## Core methods

- `addEntity(id, type, attributes)`, `addLink(source, target, type, metadata)`, `addRelationship(...)`
- Query/retrieve/update/delete entity and relationship methods
- Export methods such as `toJSON()`, `toCSV()`, `toGraphML()`, and visualization/site exporters
- Configuration: `allowOverwrite`, `defaultRelationshipType`

## Construction and tests

```bash
npm ci
npm test
python3 -m pytest -q tests/test_repository_standard.py
```
