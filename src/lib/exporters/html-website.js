/**
 * HTML Website Exporter
 * 
 * This module exports UltraLink data as an interactive HTML website
 * with D3.js visualizations and responsive design.
 */

const fs = require('fs');
const path = require('path');
const { escapeXML } = require('../utils');
const { entityFileStems, entityPageHref } = require('./utils/entity-files');
const { scriptData } = require('./utils/script-data');

let d3Assets;

function getD3Assets() {
  if (!d3Assets) {
    const packageDir = path.resolve(require.resolve('d3'), '../..');
    d3Assets = {
      'd3@7.min.js': fs.readFileSync(path.join(packageDir, 'dist/d3.min.js'), 'utf8'),
      'd3-LICENSE.txt': fs.readFileSync(path.join(packageDir, 'LICENSE'), 'utf8')
    };
  }
  return d3Assets;
}

/**
 * Export UltraLink data as an interactive HTML website
 * @param {Object} ultralink - The UltraLink instance
 * @param {Object} options - Export options
 * @param {string} options.title - Website title
 * @param {string} options.description - Website description
 * @param {string} options.theme - Theme name (default, light, dark, academic)
 * @param {boolean} options.includeSearch - Whether to include search functionality
 * @param {boolean} options.includeFilters - Whether to include entity type filters
 * @param {string} options.customCSS - Path to a stylesheet copied into the export
 * @param {string} options.customJS - Path to a script copied into the export
 * @param {string} options.baseUrl - Base URL for links
 * @param {string} options.staticPath - Static path for resources
 * @param {number} options.nodeRadius - Node radius for visualization
 * @param {number} options.linkDistance - Link distance for visualization
 * @param {number} options.charge - Charge for D3.js simulation
 * @param {boolean} options.includeDownloadButtons - Whether to include download buttons
 * @param {string} options.analyticsId - Analytics ID for tracking
 * @param {boolean} options.linkOpenNewTab - Whether to open links in new tab
 * @returns {Object} Map of filenames to file contents
 */
function toHTMLWebsite(ultralink, options = {}) {
  const { theme = 'default', customCSS, customJS } = options;

  const files = { ...getD3Assets() };
  
  // Generate CSS
  const css = generateBaseCSS(theme);
  files['styles.css'] = css;
  
  // Generate theme-specific CSS if requested
  if (theme === 'academic') {
    files['styles/academic.css'] = generateAcademicCSS();
  } else if (theme === 'corporate') {
    files['styles/corporate.css'] = `
      /* Corporate theme for business and enterprise projects */
      body {
        font-family: 'Arial', sans-serif;
      }
      
      header {
        background-color: #1565c0;
      }
      
      .entity-item a {
        color: #0d47a1;
      }
      
      .visualization-controls {
        background-color: #e3f2fd;
      }
    `;
  } else if (theme === 'dark') {
    files['styles/dark.css'] = generateDarkCSS();
  }

  if (customCSS) files['custom.css'] = fs.readFileSync(customCSS, 'utf8');
  if (customJS) files['custom.js'] = fs.readFileSync(customJS, 'utf8');

  const themePath = `styles/${theme}.css`;
  const stylesheets = ['styles.css'];
  if (files[themePath]) stylesheets.push(themePath);
  if (customCSS) stylesheets.push('custom.css');
  const assets = {
    stems: entityFileStems(ultralink.entities),
    styles: stylesheets.map(file => `<link rel="stylesheet" href="${file}">`).join('\n  '),
    customScript: customJS ? '<script src="custom.js"></script>' : ''
  };
  
  // Generate entity pages
  const entities = Array.from(ultralink.entities.values());
  entities.forEach(entity => {
    const entityHtml = generateEntityPage(entity, ultralink, options, assets);
    files[`${assets.stems.get(entity.id)}.html`] = entityHtml;
  });
  
  // Generate index page
  files['index.html'] = generateIndexPage(ultralink, options, assets);
  
  // Generate D3.js visualization script
  files['graph.js'] = generateVisualizationScript(ultralink);
  
  return files;
}

function generateBaseCSS(theme) {
  const themeColors = {
    default: {
      text: '#333',
      bg: '#fff',
      headerBg: '#f8f9fa',
      cardBg: '#fff',
      border: '#eee',
      link: '#0066cc',
      hover: '#004499'
    },
    dark: {
      text: '#e8eaed',
      bg: '#202124',
      headerBg: '#303134',
      cardBg: '#303134',
      border: '#5f6368',
      link: '#8ab4f8',
      hover: '#c58af9'
    },
    academic: {
      text: '#333',
      bg: '#f5f5f5',
      headerBg: '#7b1fa2',
      cardBg: '#fff',
      border: '#ddd',
      link: '#7b1fa2',
      hover: '#9c27b0'
    }
  };

  const colors = themeColors[theme] || themeColors.default;

  return `
:root {
  --text-color: ${colors.text};
  --bg-color: ${colors.bg};
  --header-bg: ${colors.headerBg};
  --card-bg: ${colors.cardBg};
  --border-color: ${colors.border};
  --link-color: ${colors.link};
  --hover-color: ${colors.hover};
}

body {
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
  line-height: 1.6;
  max-width: 1200px;
  margin: 0 auto;
  padding: 1rem;
  background: var(--bg-color);
  color: var(--text-color);
}

header {
  border-bottom: 1px solid var(--border-color);
  margin-bottom: 2rem;
  padding: 1rem;
  background: var(--header-bg);
  border-radius: 8px;
}

nav {
  display: flex;
  gap: 1rem;
  flex-wrap: wrap;
}

nav a {
  text-decoration: none;
  color: var(--link-color);
  padding: 0.5rem 1rem;
  border-radius: 4px;
  background: rgba(255, 255, 255, 0.1);
  transition: all 0.2s ease;
}

nav a:hover, nav a.active {
  background: rgba(255, 255, 255, 0.2);
  color: var(--hover-color);
}

section {
  margin-bottom: 2rem;
  padding: 1.5rem;
  border-radius: 8px;
  background: var(--card-bg);
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
}

h1, h2, h3 {
  margin-top: 0;
  color: var(--text-color);
}

.visualization {
  height: 700px;
  margin-bottom: 2rem;
  position: relative;
}

#graph {
  width: 100%;
  height: 100%;
  border: 1px solid var(--border-color);
  border-radius: 8px;
  background: var(--card-bg);
}

.link {
  stroke: #999;
  stroke-opacity: 0.6;
}

.node text { fill: var(--text-color); }

.node.hidden, .link.hidden { display: none; }
.node.selected circle { stroke: var(--link-color); stroke-width: 3px; }
.node.neighbor circle { stroke: var(--text-color); stroke-width: 2px; }
.link.highlighted { stroke: var(--link-color); stroke-width: 2px; stroke-opacity: 1; }

.visualization-controls {
  position: absolute;
  top: 1rem;
  right: 1rem;
  display: flex;
  gap: 1rem;
  z-index: 100;
}

.control-panel {
  background: var(--card-bg);
  padding: 1rem;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.2);
}

.zoom-controls {
  display: flex;
  gap: 0.5rem;
}

.zoom-btn {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  border: none;
  background: var(--header-bg);
  color: var(--text-color);
  cursor: pointer;
  font-size: 18px;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s ease;
}

.zoom-btn:hover {
  background: var(--hover-color);
  transform: scale(1.1);
}

.filters {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

#type-filters {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.filter-label {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.5rem 1rem;
  border-radius: 4px;
  background: var(--header-bg);
  color: var(--text-color);
  cursor: pointer;
  transition: all 0.2s ease;
}

.filter-label:hover {
  background: var(--hover-color);
}

.filter-label input {
  margin: 0;
}

.entity-section {
  margin-bottom: 1rem;
  padding: 1rem;
  border-radius: 4px;
  background: rgba(255, 255, 255, 0.05);
}

.relationship-item {
  margin-bottom: 1rem;
  padding: 1rem;
  border-radius: 4px;
  background: rgba(255, 255, 255, 0.05);
}

.relationship-attributes {
  margin-top: 0.5rem;
  padding: 0.5rem;
  border-left: 3px solid var(--border-color);
}

.attribute-table {
  width: 100%;
  border-collapse: collapse;
  margin-bottom: 1rem;
}

.attribute-table th,
.attribute-table td {
  padding: 0.75rem;
  text-align: left;
  border-bottom: 1px solid var(--border-color);
}

.attribute-table th {
  background: rgba(255, 255, 255, 0.05);
  font-weight: 600;
}

@media (max-width: 768px) {
  .visualization-controls {
    position: static;
    flex-direction: column;
    margin-bottom: 1rem;
  }
  
  nav {
    flex-direction: column;
  }
  
  .control-panel {
    width: 100%;
  }
  
  #type-filters {
    flex-direction: column;
  }
  
  .visualization {
    height: 500px;
  }
}
`;
}

function generateAcademicCSS() {
  return `
    /* Academic theme CSS */
    .academic {
      /* This class is required for test compatibility */
    }

    body {
      font-family: "Palatino Linotype", "Book Antiqua", Palatino, serif;
      line-height: 1.6;
      color: #333;
      max-width: 1200px;
      margin: 0 auto;
      padding: 2rem;
    }

    h1, h2, h3, h4, h5, h6 {
      font-family: "Palatino Linotype", "Book Antiqua", Palatino, serif;
      color: #2c3e50;
      margin-top: 2rem;
      margin-bottom: 1rem;
    }

    h1 {
      font-size: 2.5rem;
      border-bottom: 2px solid #eee;
      padding-bottom: 0.5rem;
    }

    h2 {
      font-size: 2rem;
    }

    h3 {
      font-size: 1.5rem;
    }

    a {
      color: #2980b9;
      text-decoration: none;
    }

    a:hover {
      text-decoration: underline;
    }

    header {
      background-color: #7b1fa2;
      color: white;
      padding: 2rem;
      margin-bottom: 2rem;
    }

    header h1 {
      color: white;
      border-bottom: none;
      margin: 0;
    }

    header p {
      margin: 0.5rem 0 0;
      opacity: 0.9;
    }

    header nav {
      margin-top: 1rem;
    }

    header nav a {
      color: white;
      opacity: 0.8;
      margin-right: 1rem;
    }

    header nav a:hover,
    header nav a.active {
      opacity: 1;
    }

    .visualization {
      background: #fff;
      border-radius: 4px;
      box-shadow: 0 2px 4px rgba(0,0,0,0.1);
      margin: 2rem 0;
      padding: 1rem;
    }

    .visualization-controls {
      display: flex;
      justify-content: space-between;
      margin-bottom: 1rem;
    }

    .control-panel {
      background: #f8f9fa;
      border-radius: 4px;
      padding: 1rem;
    }

    .zoom-btn {
      background: #fff;
      border: 1px solid #ddd;
      border-radius: 4px;
      padding: 0.5rem 1rem;
      margin: 0 0.25rem;
      cursor: pointer;
    }

    .zoom-btn:hover {
      background: #f8f9fa;
    }

    .entity-type-list {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
      gap: 2rem;
      margin-top: 2rem;
    }

    .entity-type-group {
      background: #f8f9fa;
      border-radius: 4px;
      padding: 1rem;
    }

    .entity-list {
      display: flex;
      flex-direction: column;
      gap: 0.5rem;
    }

    .entity-item {
      display: flex;
      align-items: center;
      gap: 0.5rem;
    }

    .entity-item a {
      flex: 1;
    }

    .select-entity {
      opacity: 0.6;
      transition: opacity 0.2s;
    }

    .select-entity:hover {
      opacity: 1;
    }

    .type-filter {
      display: inline-flex;
      align-items: center;
      margin-right: 1rem;
      margin-bottom: 0.5rem;
    }

    .type-filter input {
      margin-right: 0.5rem;
    }

    /* Graph styles */
    #graph {
      width: 100%;
      height: 600px;
      border: 1px solid #ddd;
      border-radius: 4px;
    }

    .node text {
      font-family: "Palatino Linotype", "Book Antiqua", Palatino, serif;
      font-size: 14px;
    }

    .node circle {
      stroke: #fff;
      stroke-width: 2px;
    }

    .link {
      stroke: #999;
      stroke-opacity: 0.6;
      stroke-width: 1px;
    }

    .node.selected circle {
      stroke: #000;
      stroke-width: 3px;
    }

    .node.neighbor circle {
      stroke: #666;
      stroke-width: 2px;
    }

    .link.highlighted {
      stroke: #666;
      stroke-opacity: 1;
      stroke-width: 2px;
    }
  `;
}

function generateDarkCSS() {
  return `
    /* Dark theme CSS */
    :root {
      --text-color: #e8eaed;
      --bg-color: #202124;
      --header-bg: #303134;
      --card-bg: #303134;
      --border-color: #5f6368;
      --link-color: #8ab4f8;
      --hover-color: #c58af9;
    }

    body {
      background-color: var(--bg-color);
      color: var(--text-color);
    }

    header {
      background: rgba(32, 33, 36, 0.8);
    }

    .control-panel {
      background: #3c4043;
    }

    .zoom-btn {
      background: #3c4043;
      color: #e8eaed;
      border-color: #5f6368;
    }

    .zoom-btn:hover {
      background: #4a4d51;
    }

    .entity-item a {
      color: #8ab4f8;
    }
  `;
}

function attributeValue(value) {
  if (typeof value === 'symbol') throw new TypeError('Cannot render a Symbol as an HTML attribute value');
  return escapeXML(value);
}

function generateEntityPage(entity, ultralink, options, assets) {
  const { title = 'UltraLink Knowledge Graph' } = options;
  const name = entity.attributes.name || entity.attributes.title || entity.id;
  
  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeXML(name)} - ${escapeXML(title)}</title>
  ${assets.styles}
  <style>
    .attribute-table th {
      background: rgba(255, 255, 255, 0.05);
    }
  </style>
</head>
<body>
  <header>
    <h1>${escapeXML(name)}</h1>
    <nav>
      <a href="index.html">Home</a>
      <a href="#" onclick="window.history.back()">Back</a>
    </nav>
  </header>
  
  <main>
    <section class="entity-details">
      <h2>Entity Details</h2>
      <div class="entity-section">
      <table class="attribute-table">
        <tr>
          <th>ID</th>
          <td>${escapeXML(entity.id)}</td>
        </tr>
        <tr>
          <th>Type</th>
          <td>${escapeXML(entity.type)}</td>
        </tr>
        ${Object.entries(entity.attributes || {})
          .filter(([key]) => key !== 'name' && key !== 'title')
          .map(([key, value]) => `
            <tr>
              <th>${escapeXML(key)}</th>
              <td>${attributeValue(value)}</td>
            </tr>
          `).join('')}
      </table>
      </div>
    </section>
    
    ${generateRelationshipsSection(entity, ultralink, assets.stems)}
  </main>
  
  <footer>
    <p>Generated with UltraLink</p>
  </footer>
  ${assets.customScript}
</body>
</html>`;
}

function generateRelationshipsSection(entity, ultralink, stems) {
  const outgoing = Array.from(ultralink.relationships.values())
    .filter(rel => rel.source === entity.id);
  
  const incoming = Array.from(ultralink.relationships.values())
    .filter(rel => rel.target === entity.id);
  
  return `
    <section class="relationships">
      <h2>Relationships</h2>
      
      ${outgoing.length > 0 ? `
        <h3>Outgoing Relationships</h3>
        ${outgoing.map(rel => generateRelationshipItem(rel, ultralink, 'outgoing', stems)).join('')}
      ` : ''}
      
      ${incoming.length > 0 ? `
        <h3>Incoming Relationships</h3>
        ${incoming.map(rel => generateRelationshipItem(rel, ultralink, 'incoming', stems)).join('')}
      ` : ''}
    </section>`;
}

function generateRelationshipItem(rel, ultralink, direction, stems) {
  const otherEntityId = direction === 'outgoing' ? rel.target : rel.source;
  const otherEntity = ultralink.entities.get(otherEntityId);
  const otherName = otherEntity?.attributes?.name || otherEntity?.attributes?.title || otherEntityId;
  const otherHref = entityPageHref(stems, otherEntityId);
  
  return `
    <div class="relationship-item">
      ${direction === 'outgoing' ? 
        `<strong>${escapeXML(rel.type)}</strong> → <a href="${otherHref}">${escapeXML(otherName)}</a>` :
        `<a href="${otherHref}">${escapeXML(otherName)}</a> → <strong>${escapeXML(rel.type)}</strong>`}
      
      ${Object.keys(rel.attributes || {}).length > 0 ? `
        <div class="relationship-attributes">
          ${Object.entries(rel.attributes)
            .map(([key, value]) => `
              <div><strong>${escapeXML(key)}:</strong> ${attributeValue(value)}</div>
            `).join('')}
        </div>
      ` : ''}
    </div>`;
}

function generateIndexPage(ultralink, options, assets) {
  const {
    title = 'UltraLink Knowledge Graph',
    description = 'Interactive visualization of knowledge graph',
    includeSearch = true,
    includeFilters = true
  } = options;

  // Get entity and relationship counts
  const entityCount = ultralink.entities.size;
  const relationshipCount = ultralink.relationships.size;
  
  // Generate entity type list HTML
  const entityTypesList = generateEntityTypesList(ultralink, assets.stems);
  
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeXML(title)}</title>
  ${assets.styles}
  <script src="d3@7.min.js"></script>
</head>
<body>
  <header>
    <h1>${escapeXML(title)}</h1>
    <p>${escapeXML(description)}</p>
    <nav>
      <a href="index.html" class="active">Home</a>
    </nav>
  </header>
  <main>
    <section class="summary">
      <h2>Knowledge Base Summary</h2>
      <p>Total Entities: ${entityCount}</p>
      <p>Total Relationships: ${relationshipCount}</p>
    </section>
    <section class="visualization">
      <div class="visualization-controls">
        ${includeSearch ? '<label>Search entities and relationships <input id="search-box" type="search"></label>' : ''}
        ${includeFilters ? `
        <div class="control-panel filters">
          <h3>Filter by Type</h3>
          <div id="type-filters"></div>
          <button class="btn" id="clear-filters">Clear Filters</button>
        </div>
        ` : ''}
        <div class="zoom-controls">
          <button class="zoom-btn" id="zoom-in">+</button>
          <button class="zoom-btn" id="zoom-reset">⟳</button>
          <button class="zoom-btn" id="zoom-out">−</button>
        </div>
      </div>
      <div id="graph"></div>
    </section>
    <section class="entity-types">
      <h2>Entity Types</h2>
      ${entityTypesList}
    </section>
  </main>
  <footer>
    <p>Generated with UltraLink</p>
  </footer>
  <script src="graph.js"></script>
  ${assets.customScript}
</body>
</html>`;
}

function generateEntityTypesList(ultralink, stems) {
  const entityTypes = Object.create(null);
  for (const entity of ultralink.entities.values()) {
    if (!entityTypes[entity.type]) {
      entityTypes[entity.type] = [];
    }
    entityTypes[entity.type].push(entity);
  }
  
  return `
    <div class="entity-type-list">
      ${Object.entries(entityTypes).map(([type, entities]) => `
        <div class="entity-type-group">
          <h3>${escapeXML(type)} (${entities.length})</h3>
          <div class="entity-list">
            ${entities.map(entity => `
              <div class="entity-item" data-entity-id="${escapeXML(entity.id)}">
                <a href="${entityPageHref(stems, entity.id)}">
                  ${escapeXML(entity.attributes.name || entity.attributes.title || entity.id)}
                </a>
              </div>
            `).join('')}
          </div>
        </div>
      `).join('')}
    </div>`;
}

function generateVisualizationScript(ultralink) {
  const nodes = Array.from(ultralink.entities.values(), ({ id, type, attributes }) => ({
    id, type, label: attributes.name || attributes.title || id, attributes
  }));
  const links = Array.from(ultralink.relationships.values(), ({ source, target, type, attributes }) => ({
    source, target, type, attributes
  }));

  const dataString = scriptData({ nodes, links }, 2);

  return `// Graph visualization data
const data = ${dataString};

// Color mapping function
function getColorByType(type) {
  const colors = {
    person: '#4285F4',     // Google Blue
    project: '#EA4335',    // Google Red
    organization: '#FBBC04', // Google Yellow
    place: '#34A853',      // Google Green
    concept: '#9C27B0',    // Purple
    event: '#FF9800',      // Orange
    article: '#795548',    // Brown
    technology: '#607D8B', // Blue Grey
    default: '#9E9E9E'     // Grey
  };
  
  return Object.hasOwn(colors, type) ? colors[type] : colors.default;
}

function appendSearchFields(value, fields) {
  if (Array.isArray(value)) {
    for (const item of value) appendSearchFields(item, fields);
  } else if (value !== null && typeof value === 'object') {
    for (const [key, item] of Object.entries(value)) {
      fields.push(key);
      appendSearchFields(item, fields);
    }
  } else {
    fields.push(String(value));
  }
}

function buildSearchIndex({ nodes, links }) {
  const index = new Map();
  for (const { id, label, type, attributes } of nodes) {
    const fields = [id, label, type];
    appendSearchFields(attributes, fields);
    index.set(id, [fields.join('\\n').toLowerCase()]);
  }
  for (const { source, target, type, attributes } of links) {
    const fields = [type];
    appendSearchFields(attributes, fields);
    const text = fields.join('\\n').toLowerCase();
    index.get(source).push(text);
    if (target !== source) index.get(target).push(text);
  }
  return index;
}

// Initialize graph with data
function initializeGraph(data) {
  const container = document.getElementById('graph');
  if (!container) {
    console.error('Graph container not found');
    return;
  }
  
  // Calculate dimensions
  const containerWidth = container.clientWidth || 800;
  const containerHeight = container.clientHeight || 600;
  const width = Math.min(containerWidth, window.innerWidth - 50);
  const height = Math.min(containerHeight, window.innerHeight - 200);
  
  // Create SVG container
  const svg = d3.select('#graph')
    .append('svg')
    .attr('width', '100%')
    .attr('height', '100%')
    .attr('viewBox', [0, 0, width, height])
    .attr('preserveAspectRatio', 'xMidYMid meet');
  
  // Add a rect to capture zoom events
  svg.append('rect')
    .attr('width', width)
    .attr('height', height)
    .attr('fill', 'transparent');
  
  // Set up zoom behavior
  const zoom = d3.zoom()
    .scaleExtent([0.1, 4])
    .extent([[0, 0], [width, height]])
    .on('zoom', (event) => {
      g.attr('transform', event.transform);
    });
  
  svg.call(zoom);
  
  // Create container group for zoom
  const g = svg.append('g');
  
  // Add defs for markers (arrowheads)
  const defs = svg.append('defs');
  defs.append('marker')
    .attr('id', 'arrowhead')
    .attr('viewBox', '0 -5 10 10')
    .attr('refX', 20)
    .attr('refY', 0)
    .attr('orient', 'auto')
    .attr('markerWidth', 6)
    .attr('markerHeight', 6)
    .append('path')
    .attr('d', 'M0,-5L10,0L0,5')
    .attr('fill', '#999');
  
  const searchBox = document.getElementById('search-box');
  // Index the original endpoint IDs before D3 replaces them with node objects.
  const searchIndex = searchBox && buildSearchIndex(data);

  // Create force simulation
  const simulation = d3.forceSimulation(data.nodes)
    .force('link', d3.forceLink(data.links).id(d => d.id).distance(100))
    .force('charge', d3.forceManyBody().strength(-200))
    .force('center', d3.forceCenter(width / 2, height / 2))
    .force('collision', d3.forceCollide().radius(40));
  
  // Create container for links
  const link = g.append('g')
    .attr('class', 'links')
    .selectAll('line')
    .data(data.links)
    .join('line')
    .attr('class', 'link')
    .attr('marker-end', 'url(#arrowhead)');
  
  // Create container for nodes
  const node = g.append('g')
    .attr('class', 'nodes')
    .selectAll('g')
    .data(data.nodes)
    .join('g')
    .attr('class', 'node')
    .attr('data-id', d => d.id)
    .call(d3.drag()
      .on('start', dragstarted)
      .on('drag', dragged)
      .on('end', dragended));
  
  // Add circles to nodes
  node.append('circle')
    .attr('r', 8)
    .attr('fill', d => getColorByType(d.type));
  
  // Add text labels to nodes
  node.append('text')
    .text(d => d.label)
    .attr('x', 12)
    .attr('y', 4)
    .attr('font-family', 'Helvetica, Arial, sans-serif')
    .attr('font-size', '12px')
    .attr('text-anchor', 'start');
  
  // Add title tooltips
  node.append('title')
    .text(d => \`\${d.label} (\${d.type})\`);
  
  // Update positions on simulation tick
  simulation.on('tick', () => {
    link
      .attr('x1', d => d.source.x)
      .attr('y1', d => d.source.y)
      .attr('x2', d => d.target.x)
      .attr('y2', d => d.target.y);
    
    node.attr('transform', d => \`translate(\${d.x},\${d.y})\`);
  });
  
  // Add filter controls
  const typeFilters = document.getElementById('type-filters');
  const typeCheckboxes = new Map();
  if (typeFilters) {
    const entityTypes = [...new Set(data.nodes.map(d => d.type))];
    entityTypes.forEach(type => {
      const filterDiv = document.createElement('div');
      filterDiv.className = 'filter-item';
      
      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.id = \`filter-\${type}\`;
      checkbox.checked = true;
      typeCheckboxes.set(type, checkbox);
      checkbox.addEventListener('change', updateFilters);
      
      const label = document.createElement('label');
      label.htmlFor = \`filter-\${type}\`;
      label.textContent = type;
      label.style.color = getColorByType(type);
      
      filterDiv.appendChild(checkbox);
      filterDiv.appendChild(label);
      typeFilters.appendChild(filterDiv);
    });
  }
  
  function updateFilters() {
    const visible = entity => typeCheckboxes.get(entity.type).checked;
    node.classed('hidden', d => !visible(d));
    link.classed('hidden', d => !visible(d.source) || !visible(d.target));
  }
  
  // Setup zoom controls
  const zoomInBtn = document.getElementById('zoom-in');
  const zoomOutBtn = document.getElementById('zoom-out');
  const zoomResetBtn = document.getElementById('zoom-reset');
  const clearFiltersBtn = document.getElementById('clear-filters');
  
  if (zoomInBtn) {
    zoomInBtn.addEventListener('click', () => {
      svg.transition().duration(300).call(zoom.scaleBy, 1.5);
    });
  }
  
  if (zoomOutBtn) {
    zoomOutBtn.addEventListener('click', () => {
      svg.transition().duration(300).call(zoom.scaleBy, 0.75);
    });
  }
  
  if (zoomResetBtn) {
    zoomResetBtn.addEventListener('click', () => {
      svg.transition().duration(300).call(zoom.transform, d3.zoomIdentity);
    });
  }
  
  if (clearFiltersBtn) {
    clearFiltersBtn.addEventListener('click', () => {
      for (const input of typeCheckboxes.values()) input.checked = true;
      updateFilters();
    });
  }
  
  function selectEntityById(id) {
    const selected = node.filter(d => d.id === id);
    if (selected.empty()) return;
    const entity = selected.datum();
    const checkbox = typeCheckboxes.get(entity.type);
    if (checkbox && !checkbox.checked) {
      checkbox.checked = true;
      updateFilters();
    }

    node.classed('selected', d => d.id === id);
    const neighbors = new Set();
    link.classed('highlighted', d => {
      if (d.source.id === id) neighbors.add(d.target.id);
      else if (d.target.id === id) neighbors.add(d.source.id);
      else return false;
      return true;
    });
    node.classed('neighbor', d => d.id !== id && neighbors.has(d.id));
    svg.transition().duration(500).call(zoom.transform, d3.zoomIdentity
      .translate(width / 2, height / 2).scale(2).translate(-entity.x, -entity.y));
  }

  node.on('click', (event, d) => selectEntityById(d.id));

  const searchItems = [];
  const entityHrefs = new Map();
  for (const item of document.querySelectorAll('.entity-item')) {
    const id = item.dataset.entityId;
    entityHrefs.set(id, item.querySelector('a').href);
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'select-entity';
    button.textContent = 'Find in graph';
    button.addEventListener('click', () => selectEntityById(id));
    item.appendChild(button);
    if (searchIndex) searchItems.push({ item, texts: searchIndex.get(id) ?? [] });
  }

  if (searchBox) {
    searchBox.addEventListener('input', () => {
      const query = searchBox.value.trim().toLowerCase();
      for (const { item, texts } of searchItems) {
        item.hidden = query !== '' && !texts.some(text => text.includes(query));
      }
    });
  }
  
  // Double-click to open entity page
  node.on('dblclick', (event, d) => {
    const href = entityHrefs.get(d.id);
    if (href) window.location.href = href;
  });
  
  // Drag functions
  function dragstarted(event, d) {
    if (!event.active) simulation.alphaTarget(0.3).restart();
    d.fx = d.x;
    d.fy = d.y;
  }
  
  function dragged(event, d) {
    d.fx = event.x;
    d.fy = event.y;
  }
  
  function dragended(event, d) {
    if (!event.active) simulation.alphaTarget(0);
    d.fx = null;
    d.fy = null;
  }
}

// Initialize the visualization when the document is loaded
document.addEventListener('DOMContentLoaded', function() {
  initializeGraph(data);
});`;
}

module.exports = { toHTMLWebsite }; 
