# UltraLink Export Formats Guide

UltraLink provides a rich set of export formats to integrate your knowledge graphs with different tools and systems. This guide details each export format, its usage, options, and common applications.

## Table of Contents

1. [JSON Format](#json-format)
2. [CSV Format](#csv-format)
3. [GraphML Format](#graphml-format)
4. [Obsidian Format](#obsidian-format)
5. [HTML Website Format](#html-website-format)
6. [KIF Format](#kif-format)
7. [Bayesian Network Format](#bayesian-network-format)
8. [RxInfer Format](#rxinfer-format)
9. [Full Blob Format](#full-blob-format)
10. [Visualization Formats](#visualization-formats)

## JSON Format

The JSON format provides a standard, machine-readable representation of your knowledge graph.

### Usage

```javascript
const jsonOutput = ultralink.toJSON(options);
```

### Options

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `pretty` | boolean | `false` | Whether to format the JSON with indentation |
| `lossless` | boolean | `false` | Include the archive version, stable relationship IDs, and lookup order |
| `includeMetadata` | boolean | value of `lossless` | Include metadata on entity and relationship rows |
| `includeVectors` | boolean | `false` | Whether to include vector embeddings |

### Example

```javascript
const jsonOutput = ultralink.toJSON({ pretty: true });
fs.writeFileSync('knowledge-graph.json', jsonOutput);
```

### Output Format

```json
{
  "entities": {
    "alan-turing": {
      "id": "alan-turing",
      "type": "person",
      "attributes": {
        "name": "Alan Turing",
        "birthDate": "1912-06-23"
      },
      "metadata": {
        "created": "2023-09-01T12:34:56Z",
        "modified": "2023-09-01T12:34:56Z"
      }
    },
    // More entities...
  },
  "relationships": {
    "alan-turing_studied_at_cambridge": {
      "id": "alan-turing_studied_at_cambridge",
      "source": "alan-turing",
      "target": "cambridge",
      "type": "studied_at",
      "attributes": {
        "years": "1931-1934"
      },
      "metadata": {
        "created": "2023-09-01T12:35:12Z"
      }
    },
    // More relationships...
  },
  "metadata": {
    "version": "1.0.0",
    "entityCount": 5,
    "relationshipCount": 8,
    "exportDate": "2023-09-01T15:30:00Z"
  }
}
```

### Common Applications

- API responses for web applications
- Data exchange between systems
- Input for analysis tools
- Backup/archive format

## CSV Format

The CSV format exports entities and relationships as separate CSV files, ideal for spreadsheet analysis or database import.

### Usage

```javascript
const csvOutput = ultralink.toCSV(options);
```

### Options

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `delimiter` | string | `,` | The delimiter character for the CSV |
| `includeHeaders` | boolean | `true` | Whether to include column headers |
| `includeMetadata` | boolean | `false` | Whether to include metadata columns |
| `attributesAsColumns` | boolean | `false` | Whether to expand attributes into separate columns |

### Example

```javascript
const csvOutput = ultralink.toCSV({ attributesAsColumns: true });
fs.writeFileSync('entities.csv', csvOutput.entities);
fs.writeFileSync('relationships.csv', csvOutput.relationships);
```

### Output Format

#### Entities CSV
```
id,type,name,birthDate,occupation,created,modified
alan-turing,person,Alan Turing,1912-06-23,Mathematician,2023-09-01T12:34:56Z,2023-09-01T12:34:56Z
cambridge,institution,University of Cambridge,,,"2023-09-01T12:34:57Z",2023-09-01T12:34:57Z
```

#### Relationships CSV
```
id,source,target,type,years,created
alan-turing_studied_at_cambridge,alan-turing,cambridge,studied_at,1931-1934,2023-09-01T12:35:12Z
```

### Common Applications

- Data analysis in spreadsheet applications
- Database imports
- Data visualization tools
- Data cleaning and transformation

## GraphML Format

[GraphML](formats/GRAPHML_FORMAT.md) uses separate key IDs for structural
types and any user attributes named `type`. The exporter returns XML text.

### Usage

```javascript
const graphmlOutput = ultralink.toGraphML();
fs.writeFileSync('knowledge-graph.graphml', graphmlOutput);
```

### Output Format

```xml
<?xml version="1.0" encoding="UTF-8"?>
<graphml xmlns="http://graphml.graphdrawing.org/xmlns">
  <key id="type" for="node" attr.name="type" attr.type="string"/>
  <key id="name" for="node" attr.name="name" attr.type="string"/>
  <key id="birthDate" for="node" attr.name="birthDate" attr.type="string"/>
  <key id="relationship_type" for="edge" attr.name="type" attr.type="string"/>
  <key id="years" for="edge" attr.name="years" attr.type="string"/>
  <graph id="G" edgedefault="directed">
    <node id="alan-turing">
      <data key="type">person</data>
      <data key="name">Alan Turing</data>
      <data key="birthDate">1912-06-23</data>
    </node>
    <node id="cambridge">
      <data key="type">institution</data>
      <data key="name">University of Cambridge</data>
    </node>
    <edge source="alan-turing" target="cambridge">
      <data key="relationship_type">studied_at</data>
      <data key="years">1931-1934</data>
    </edge>
  </graph>
</graphml>
```

### Common Applications

- Network analysis tools (e.g., Gephi, Cytoscape)
- Graph visualization software
- Social network analysis
- Complex network research

## Obsidian Format

The [Obsidian exporter](formats/OBSIDIAN_FORMAT.md) returns a map of
Markdown filenames to contents, including `index.md`. Every note contains
quoted `type` and `id` fields in its YAML frontmatter. Outgoing links and
backlinks point to the assigned filenames, even when IDs collide by case.
The options `backlinks`, `includeMetadata`, `includeAttributes` and
`includeRelationships` all default to `true`.

```javascript
const vault = path.join(__dirname, 'knowledge-base');
fs.mkdirSync(vault, { recursive: true });
for (const [filename, content] of Object.entries(ultralink.toObsidian())) {
  fs.writeFileSync(path.join(vault, filename), content, { encoding: 'utf8', flag: 'wx' });
}
```

## HTML Website Format

The [website exporter](formats/HTML_WEBSITE_FORMAT.md) returns a filename
map for a standalone website. Use a fresh output directory and keep the
returned paths, including subdirectories for theme assets.

### Example

```javascript
const htmlOutput = ultralink.toHTMLWebsite({
  title: 'Research Knowledge Base',
  description: 'An interactive knowledge base of research topics and connections',
  theme: 'dark',
  includeSearch: true
});

// Create directory for website
const websiteDir = path.join(__dirname, 'website');
fs.mkdirSync(websiteDir, { recursive: true });

// Write files
Object.entries(htmlOutput).forEach(([filename, content]) => {
  const file = path.join(websiteDir, filename);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content, { encoding: 'utf8', flag: 'wx' });
});
```

### Output Format

The HTML Website export produces multiple files:

1. `index.html` - Main entry page with search and visualization
2. `styles.css` - Stylesheet for the website
3. `graph.js` - JavaScript for interactive visualization
4. Entity pages (e.g., `alan-turing.html`, `cambridge.html`)
5. Various asset files

### Common Applications

- Sharing knowledge graphs with non-technical users
- Interactive data exploration
- Public documentation
- Educational resources
- Client deliverables

## KIF Format

The [KIF exporter](formats/KIF_FORMAT.md) returns text. It quotes compound
IDs and types, assigns distinct symbols to predicates with delimiters or
reserved names, and omits undefined attributes. The options
`includeMeta`, `includeFunctions` and `includeRules` all default to `true`.

```javascript
const kifOutput = ultralink.toKIF({ includeFunctions: false, includeRules: false });
fs.writeFileSync('knowledge-graph.kif', kifOutput);
```

### Common Applications

- Formal knowledge representation
- Integration with expert systems
- AI reasoning systems
- Knowledge engineering
- Academic research

## Bayesian Network Format

The [Bayesian network exporter](formats/BAYESIAN_NETWORK_FORMAT.md) returns
an object with `metadata`, `nodes` and directed `edges` by default. Each parent
points to its child. Set `outputFormat: 'bif'` for XML with one definition
per variable. The optional `systemName` selects the system template.
Probabilities are illustrative. The format guide explains table size limits.

```javascript
const network = ultralink.toBayesianNetwork();
const xml = ultralink.toBayesianNetwork({ outputFormat: 'bif' });
fs.writeFileSync('bayesian-network.bif', xml);
```

## RxInfer Format

The RxInfer format exports your knowledge graph as Julia code for the RxInfer probabilistic programming library.

### Usage

```javascript
const rxinferOutput = ultralink.toRxInfer(options);
```

### Options

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `format` | string | `'model'` | Output format (`'model'`, `'model-with-constraints'`, or `'model-with-test'`) |
| `filePrefix` | string | `'ultralink_model'` | Prefix for the generated file |
| `includeComments` | boolean | `true` | Whether to include comments in the code |

### Example

```javascript
const rxinferOutput = ultralink.toRxInfer({
  format: 'model-with-constraints',
  filePrefix: 'knowledge_graph'
});
fs.writeFileSync('knowledge_graph.jl', rxinferOutput);
```

### Output Format

```julia
# knowledge_graph.jl
# Generated by UltraLink on 2023-09-01T15:30:00Z
# This file contains a RxInfer.jl model generated from an UltraLink knowledge graph

using RxInfer, Distributions

@model function knowledge_graph_model()
    # Define variables for entities
    # Entity: alan_turing (type: person)
    alan_turing ~ Normal(mean = 0.0, variance = 1.0)
    alan_turing_name ~ Categorical([0.5, 0.5])
    alan_turing_birth_date ~ Beta(1.0, 1.0)
    
    # Entity: cambridge (type: institution)
    cambridge ~ Categorical([0.5, 0.5])
    cambridge_name ~ Categorical([0.5, 0.5])
    
    # Define relationships between variables
    # Relationship: studied_at (alan_turing → cambridge)
    cambridge_studied_at ~ Normal(mean = 0.1 * alan_turing, variance = 1.0)
    
    # Return variables of interest
    return (alan_turing, cambridge)
end
```

### Common Applications

- Probabilistic programming
- Bayesian inference
- Statistical modeling
- Simulation of stochastic processes
- Scientific computing

## Full Blob Format

The Full Blob format exports your entire knowledge graph as a comprehensive data dump, with optional compression.

### Usage

```javascript
const fullBlobOutput = ultralink.toFullBlob(options);
```

### Options

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `compress` | boolean | `false` | Whether to compress the output |
| `lossless` | boolean | `false` | Version the embedded graph and retain stored IDs, lookup order, and row metadata |
| `includeVectors` | boolean | `true` | Whether to include vector embeddings |
| `includeTemporal` | boolean | `true` | Whether to include temporal data |
| `includeVisualization` | boolean | `true` | Whether to include visualization data |

### Example

```javascript
const fullBlobOutput = ultralink.toFullBlob({
  compress: true,
  includeVectors: true,
  includeTemporal: true
});
fs.writeFileSync('knowledge-graph-full.blob', fullBlobOutput);
```

### Output Format

The full blob format includes all aspects of your knowledge graph in a single JSON object (or compressed binary if the `compress` option is used):

```json
{
  "metadata": {
    "version": "1.0.0",
    "exportDate": "2023-09-01T15:30:00Z",
    "compressionFormat": "none"
  },
  "entities": {
    /* All entities with complete data */
  },
  "relationships": {
    /* All relationships with complete data */
  },
  "vectors": {
    /* Vector embeddings for entities */
  },
  "temporal": {
    /* Temporal data and history */
  },
  "schema": {
    /* Schema definitions */
  },
  "visualization": {
    /* Visualization settings and cached data */
  },
  "bayesianNetwork": {
    /* Bayesian network representation */
  }
}
```

### Common Applications

- Complete system backups
- Data migration between systems
- Archive format
- Full-system restore points

## Visualization Formats

UltraLink's visualization export system is covered in detail in the [Visualization Guide](VISUALIZATION_GUIDE.md), but here's a brief overview:

### Usage

```javascript
const visualizationOutput = await ultralink.toVisualization(options);
```

### Available Formats

- **SVG** - Vector graphics format for high-quality static visualizations
- **PNG** - Raster graphics format for sharing and presentations
- **D3.js** - Interactive web-based visualization with D3.js
- **Cytoscape.js** - Network analysis visualization with Cytoscape.js

### Common Applications

- Interactive data exploration
- Presentation materials
- Publications and documentation
- Web applications
- Data dashboards

## Combining Export Formats

For comprehensive documentation and analysis, you can combine multiple export formats:

```javascript
// Generate exports in multiple formats
const exports = {
  json: ultralink.toJSON({ pretty: true }),
  graphml: ultralink.toGraphML(),
  obsidian: ultralink.toObsidian(),
  website: ultralink.toHTMLWebsite({
    title: 'My Knowledge Graph'
  }),
  visualization: await ultralink.toVisualization({
    format: 'svg',
    style: 'colorful'
  })
};

// Save all exports to appropriate files/directories
// ... (file writing code) ...
```

## Export Format Comparison

| Format | Interactivity | Machine Readable | Human Readable | File Size | Common Use Cases |
|--------|---------------|------------------|----------------|-----------|------------------|
| JSON | No | High | Medium | Medium | API responses, data exchange |
| CSV | No | High | High | Small | Data analysis, database import |
| GraphML | No | High | Low | Medium | Network analysis tools |
| Obsidian | Limited | Low | High | Small | Personal knowledge management |
| HTML Website | High | Low | High | Large | Interactive exploration |
| KIF | No | High | Medium | Small | Formal knowledge representation |
| Bayesian Network | No | High | Low | Medium | Probabilistic reasoning |
| RxInfer | No | Medium | Medium | Small | Statistical modeling |
| Full Blob | No | High | Low | Large/Small (compressed) | System backups |
| Visualization | Varies | Low | High | Varies | Presentation, exploration |

For more details on any specific format, refer to the corresponding section in this guide or check the API documentation. 