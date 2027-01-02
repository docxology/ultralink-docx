# Shipped JavaScript interfaces

The source checkout uses CommonJS. From a file at the checkout root, use
`const { UltraLink } = require('.')`. The [package entry](../../src/index.js)
exports these names:

| Export | Responsibility |
| --- | --- |
| [`UltraLink`](../../src/ultralink.js) | In-memory graph with directed relationships and format adapters. |
| [`UltraLinkParser`](../../src/core/parser.js) and [`EntityStore`](../../src/core/types.js) | Pass an `EntityStore` to `new UltraLinkParser(store)` to retain your own store. By default the parser creates a fresh `EntityStore`. `parse(text, sourceId)` returns a promise for `{ links, store }`. The `links` array lists wiki-link results. Custom handlers also insert records into the store. Patterns scan all matches, even without the `g` flag. The parser awaits lookups, writes and custom mappings in order. Store and handler errors reject the promise. |
| [`EntityManager`](../../src/lib/entity-manager.js) and [`RelationshipManager`](../../src/lib/relationship-manager.js) | Graph operations used with the `UltraLink` receiver. Use the methods below from application code. |
| [`Exporters`](../../src/lib/exporters/index.js), [`Visualizers`](../../src/lib/visualizers.js), and [`Utils`](../../src/lib/utils.js) | Format, visualization, and utility namespaces. Call format functions with the graph first, for example `Exporters.toCSV(graph)` or `Exporters.generateRelationshipHTML(graph, id)`. Existing nested calls such as `Exporters.toCSV.toCSV(graph)` and constructors for the Bayesian and RxInfer exporters still work. |

## Graph methods

| Area | Methods and result |
| --- | --- |
| Entities | `addEntity(id, type, attributes)` and `updateEntity(id, attributes)` return the entity. Duplicate additions throw unless `allowOverwrite` is enabled. Updating an unknown ID throws. `getEntity(id)` returns `null` if absent. `findEntities(criteria)` returns an array. `deleteEntity(id)` returns a boolean and removes the entity’s incident edges on success. |
| Directed relationships | `addRelationship(source, target, type, attributes)` and `addLink(source, target, type, attributes)` return the edge. Both endpoints must exist. The default type is `related_to`, configurable with `defaultRelationshipType`. `getRelationship(id)` returns a record or `null`. `updateRelationship(id, { type, attributes })` returns the updated record and throws on an unknown ID. |
| Incident edges and deletion | `findRelationships(criteria)`, `getEntityRelationships(id, options)`, `getRelationships(id, options)`, and `getBacklinks(id, options)` return arrays. Backlinks are incoming edges. `deleteRelationship(id)` or `deleteLink(source, target, type)` returns a boolean. `deleteLink` uses the type at insertion, even if the stored edge type was later updated. |
| Graph state | `getStats()` returns counts and type breakdowns. `clear()` empties the graph and returns its receiver. `createSubset(aspect)` returns entity and link maps for the named people, projects, or publications view and throws for an unknown view. |

## Exports and archive import

- `toJSON()` returns a string. Use `{ asString: false }` for an object.
  `toGraphML()` returns XML, and `toCSV()` returns a map of CSV strings keyed
  by filename. The [first graph](../getting-started/quick-start.md) checks all three.
- `toObsidian()` and `toHTMLWebsite()` return filename-keyed maps.
  `toKIF()` returns KIF text. `toBayesianNetwork({ outputFormat: 'json' })` returns an object.
  Set `outputFormat: 'bif'` for BIF XML. `toRxInfer()` returns Julia source and
  `toManim()` returns Python source. See the [format guides](../formats/README.md).
- The legacy `Visualizers.toBayesianNetwork.call(graph)` JSON helper labels
  generated tables with `cptSynthetic`. A true value identifies its uniform
  placeholder. A false value identifies a table derived from relationship strength.
  The legacy JSON and BIF outputs preserve explicit zero probabilities.
- Await `toVisualization(options)` for a map of visualization assets.
  Set `throwOnError: true` to reject unsupported formats and rendering errors.
  `files.fallback === true` identifies error fallback content or a sample
  substituted for an empty PNG graph. The flag is non-enumerable, so file
  iteration yields only assets.
  Use the complete graphics setup for native rendering.
- `toFullBlob()` packages several exports. `{ compressed: true }` returns
  JSON text. `fromFullBlob(blob)` loads the archive into the receiver and
  returns the graph. Unreadable archives log a warning and leave the graph
  unchanged. Check the resulting graph when accepting caller-supplied archives. `fromJSON()` and `fromCSV()` currently throw `Not implemented`.

Use [the API guide](README.md) to distinguish runnable interfaces from
historical design documents.
