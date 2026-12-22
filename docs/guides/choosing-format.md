# Choosing the Right UltraLink Format

Choose the artifact that your next tool needs to read. If you need both
an editable UltraLink graph and a report or visualization, save a graph
archive and generate the other exports from the same graph.

## Format Quick Reference

| Your next step | Export call | What the call returns |
| --- | --- | --- |
| Exchange graph records with application code | [JSON](../formats/JSON_FORMAT.md) · `graph.toJSON({ pretty: true })` | A formatted JSON string. Use `{ asString: false }` for a JavaScript object. |
| Load separate entity and relationship tables | [CSV](../formats/CSV_FORMAT.md) · `graph.toCSV()` | A map containing `entities.csv` and `relationships.csv` as text. Relationships have separate source, target and type columns. |
| Hand a directed graph to a GraphML reader | [GraphML](../formats/GRAPHML_FORMAT.md) · `graph.toGraphML()` | An XML string with nodes, directed edges and attribute keys. Check import or schema validation in your destination tool. |
| Browse linked Markdown notes | [Obsidian](../formats/OBSIDIAN_FORMAT.md) · `graph.toObsidian({ backlinks: true })` | A map of Markdown filenames to text, including `index.md`. |
| Share a graph as a browsable site | [HTML Website](../formats/HTML_WEBSITE_FORMAT.md) · `graph.toHTMLWebsite({ theme: 'academic' })` | A map of filenames to content, including `index.html`, entity pages, styles, `graph.js` and bundled D3. Keep the returned files together with their relative paths intact. |
| Save a single graph drawing | [Visualization](../formats/VISUALIZATION_FORMAT.md) · `await graph.toVisualization({ format: 'svg', layout: 'grid' })` | A map containing SVG text under `graph.svg`. |
| Inspect or exchange a generated probabilistic model | [Bayesian Network](../formats/BAYESIAN_NETWORK_FORMAT.md) · `graph.toBayesianNetwork({ outputFormat: 'bif' })` | BIF text. Use `outputFormat: 'json'` for a model object. Review the generated dependencies and probabilities before using them in an external inference tool. Treat the model as an export, with causal claims requiring independent evidence. |
| Exchange facts and rules as symbolic text | [KIF](../formats/KIF_FORMAT.md) · `graph.toKIF({ includeRules: true })` | KIF text. Any reasoning requires a separate tool that can read the emitted constructs. |
| Bundle graph records with other representations | [Full Blob](../formats/FULL_BLOB_FORMAT.md) · `graph.toFullBlob({ lossless: true, throwOnError: true })` | A JavaScript object with a versioned graph under `json` and separate CSV, GraphML, KIF, Bayesian and SVG entries. |

These calls return data for your code to write. For exact options and
graph semantics, see the [API usage guide](../API_USAGE.md) and
[export reference](../EXPORT_FORMATS.md).

## Save and Restore an UltraLink Graph

Use `graph.toJSON({ lossless: true })` when you only need a restorable
graph, or `graph.toFullBlob({ lossless: true, throwOnError: true })` when you also need the
bundle's other representations. With `throwOnError: true`, an embedded
export failure throws an error. By default the bundler warns and uses
fallback content for a failed embedded export. For example, a failed
JSON component produces empty entity and relationship arrays. The
versioned archive preserves stored relationship IDs and JSON-compatible
row metadata. The Full Blob option `compressed: true` returns compact
JSON text.

```mermaid
flowchart LR
    Graph[UltraLink graph] --> Archive[Versioned JSON archive]
    Graph --> Blob[Full Blob bundle]
    Archive --> Restore[fromFullBlob]
    Blob --> Restore
    Restore --> Graph2[Restored UltraLink graph]
```

`fromFullBlob()` restores Full Blob graphs from their `json` member.
It also accepts a versioned graph archive directly. A successful restore
replaces the target graph's entity and relationship rows. Restore into a
fresh `UltraLink` instance to keep the original graph in memory. The other
representations in a Full Blob are outputs for their respective readers.
`fromJSON()` and `fromCSV()` are currently stubs.

## Write Several Exports From One Graph

Install the [locked dependencies](../getting-started/installation-guide.md)
and run this example from the repository root. It writes JSON, GraphML, and
both CSV tables into a new temporary directory, then reads the archive and
checks that the original directed edge is present under the same ID.

```bash
node - <<'JS'
const assert = require('node:assert/strict');
const { mkdtempSync, readFileSync, writeFileSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const { UltraLink } = require('.');

const graph = new UltraLink();
graph.addEntity('redwood', 'tree', { name: 'Coast redwood' });
graph.addEntity('grove', 'site', { name: 'Example grove' });
const edge = graph.addLink('redwood', 'grove', 'grows_at');

const directory = mkdtempSync(join(tmpdir(), 'ultralink-exports-'));
const archivePath = join(directory, 'graph.json');
writeFileSync(archivePath, graph.toJSON({ lossless: true, pretty: true }));
writeFileSync(join(directory, 'graph.graphml'), graph.toGraphML());

const csv = graph.toCSV();
for (const name of ['entities.csv', 'relationships.csv']) {
  writeFileSync(join(directory, name), csv[name]);
}

const restored = new UltraLink().fromFullBlob(readFileSync(archivePath, 'utf8'));
const restoredEdge = restored.getRelationship(edge.id);
assert.deepEqual(
  [restoredEdge.source, restoredEdge.target, restoredEdge.type],
  ['redwood', 'grove', 'grows_at']
);
console.log(directory);
JS
```

Use the [first graph walkthrough](../getting-started/quick-start.md)
to check the contents of all three data formats.
