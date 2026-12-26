// Graph visualization data
const data = {
  "nodes": [
    {
      "id": "alice",
      "type": "researcher",
      "label": "Alice Chen",
      "attributes": {
        "name": "Alice Chen",
        "role": "Principal Investigator",
        "department": "Biology",
        "email": "alice.chen@example.edu",
        "publications": 42
      }
    },
    {
      "id": "bob",
      "type": "researcher",
      "label": "Bob Smith",
      "attributes": {
        "name": "Bob Smith",
        "role": "Postdoc",
        "department": "Biology",
        "email": "bob.smith@example.edu",
        "publications": 18
      }
    },
    {
      "id": "desert-ecology",
      "type": "project",
      "label": "Desert Ecology Study",
      "attributes": {
        "name": "Desert Ecology Study",
        "title": "Desert Ecology Study",
        "startDate": "2023-01-15",
        "budget": 150000,
        "status": "Active"
      }
    },
    {
      "id": "climate-impact",
      "type": "project",
      "label": "Climate Impact Assessment",
      "attributes": {
        "name": "Climate Impact Assessment",
        "title": "Climate Impact Assessment",
        "startDate": "2022-08-10",
        "budget": 220000,
        "status": "Active"
      }
    }
  ],
  "links": [
    {
      "source": "alice",
      "target": "desert-ecology",
      "type": "leads",
      "attributes": {
        "startDate": "2023-01-15",
        "role": "Principal Investigator"
      }
    },
    {
      "source": "alice",
      "target": "climate-impact",
      "type": "contributes_to",
      "attributes": {
        "startDate": "2022-10-01",
        "role": "Consultant"
      }
    },
    {
      "source": "bob",
      "target": "desert-ecology",
      "type": "works_on",
      "attributes": {
        "startDate": "2023-02-01",
        "role": "Data Analyst"
      }
    },
    {
      "source": "bob",
      "target": "alice",
      "type": "reports_to",
      "attributes": {
        "startDate": "2023-02-01"
      }
    }
  ]
};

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
  
  return colors[type] || colors.default;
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
    index.set(id, [fields.join('\n').toLowerCase()]);
  }
  for (const { source, target, type, attributes } of links) {
    const fields = [type];
    appendSearchFields(attributes, fields);
    const text = fields.join('\n').toLowerCase();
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
    .text(d => `${d.label} (${d.type})`);
  
  // Update positions on simulation tick
  simulation.on('tick', () => {
    link
      .attr('x1', d => d.source.x)
      .attr('y1', d => d.source.y)
      .attr('x2', d => d.target.x)
      .attr('y2', d => d.target.y);
    
    node.attr('transform', d => `translate(${d.x},${d.y})`);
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
      checkbox.id = `filter-${type}`;
      checkbox.checked = true;
      typeCheckboxes.set(type, checkbox);
      checkbox.addEventListener('change', updateFilters);
      
      const label = document.createElement('label');
      label.htmlFor = `filter-${type}`;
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
});