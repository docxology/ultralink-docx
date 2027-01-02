const { parseStringPromise } = require('xml2js');
const { inflateSync } = require('node:zlib');
const fs = require('node:fs');
const path = require('node:path');
const { JSDOM } = require('jsdom');
const sharp = require('sharp');
const { UltraLink, Visualizers } = require('../../src');
const { createFallbackPNG, generateFallbackVisualization } = require('../../src/lib/exporters/visualization-helpers');
const { generateSystemSVG } = require('../../src/lib/exporters/system-template-visualizer');
const { withNativeRenderer } = require('../utils/native-example-renderer');

const name = 'A <draft> & "B"';
const label = 'notes </script> & <draft>';
const data = {
  entities: [
    { id: 'a', name, type: 'note "A"', attributes: { 'status <draft>': label } },
    { id: label, type: 'item' }
  ],
  relationships: [{ source: 'a', target: label, type: 'reads <draft>', directed: true }]
};

test('legacy Bayesian JSON labels uniform placeholder probabilities', () => {
  const graph = new UltraLink();
  graph.addEntity('source', 'item');
  graph.addEntity('target', 'item');
  graph.addLink('source', 'target', 'influences', { strength: 0.5 });

  const { nodes } = Visualizers.toBayesianNetwork.call(graph);
  expect(nodes.source.cpt).toEqual({ true: 0.5, false: 0.5 });
  expect(nodes.target.cpt).toEqual(nodes.source.cpt);
  expect(nodes.source.cptSynthetic).toBe(true);
  expect(nodes.target.cptSynthetic).toBe(false);

  const withoutParameters = Visualizers.toBayesianNetwork.call(graph, { includeParameters: false });
  expect(withoutParameters.nodes.source.cpt).toEqual({});
  expect(withoutParameters.nodes.target.cptSynthetic).toBeUndefined();
});

test.each([0, 1])('legacy Bayesian serialization preserves strength %s', strength => {
  const graph = new UltraLink();
  graph.addEntity('source', 'item');
  graph.addEntity('target', 'item');
  graph.addLink('source', 'target', 'influences', { strength });

  const { nodes } = Visualizers.toBayesianNetwork.call(graph);
  expect(nodes.target.cpt).toEqual({ true: strength, false: 1 - strength });
  expect(nodes.target.cptSynthetic).toBe(false);

  const bif = Visualizers.toBayesianNetwork.call(graph, { format: 'bif' });
  expect(bif).toContain(`probability (target) {\n  table ${strength} ${1 - strength};\n}`);
});

test('strict visualization rejects an unsupported format', async () => {
  const graph = new UltraLink();
  await expect(graph.toVisualization({ format: 'unsupported', throwOnError: true }))
    .rejects.toThrow('Unsupported visualization format: unsupported');
});

test('the unsupported-format fallback exposes its status outside the filename list', async () => {
  const files = await new UltraLink().toVisualization({ format: 'unsupported' });
  expect(files.fallback).toBe(true);
  expect(Object.keys(files)).toEqual(['graph.txt']);
});

test.each(['d3', 'cytoscape'])('%s marks a fallback for an unserializable label', async format => {
  const graph = new UltraLink();
  graph.addEntity('node', 'item', { name: 1n });
  const files = await graph.toVisualization({ format });
  expect(files.fallback).toBe(true);
  expect(Object.keys(files)).toEqual([`graph-${format}.html`]);
});

test('SVG escapes labels, types, attributes and both edge directions exactly once', async () => {
  const svg = Visualizers.toVisualization({
    ...data, relationships: [...data.relationships, { source: label, target: 'a', type: 'see <draft>' }]
  }, { format: 'svg', layout: 'grid' });
  expect(svg).not.toContain('<draft>');
  const { svg: document } = await parseStringPromise(svg);
  const [graph] = document.g;
  expect(graph.g[0].$['aria-label']).toBe(name + ' (note "A")');
  expect(graph.g[0].g[0].text.map(text => text._)).toContain('status <draft>: ' + label);
  expect(graph.line.map(edge => edge.title[0])).toEqual([
    name + ' reads <draft> ' + label, label + ' see <draft> ' + name
  ]);
});

test.each(['d3', 'cytoscape'])('%s keeps serialized data inside the script and uses text tooltips', async format => {
  const options = { format, layout: 'grid', throwOnError: true };
  const graph = new UltraLink();
  graph.addEntity('note', 'item', { name: label });
  const outputs = [Visualizers.toVisualization(data, options), await graph.toVisualization(options)];
  for (const files of outputs) {
    const page = files[`graph-${format}.html`];
    expect(page).toContain('\\u003c/script>');
    expect(page).not.toContain('<draft>');
    expect(page).not.toMatch(/tooltip\.(?:html\(|innerHTML)/);
  }
  const page = outputs[0][format + '.html'];
  const embedded = JSON.parse(page.match(/const data = (.*);/)[1]);
  expect(embedded.nodes[1].id).toBe(label);
  expect(page).toContain(format === 'd3' ? "append('strong').text(" : 'name.textContent');
});

test('D3 displays graph text literally when a reader opens a tooltip', () => {
  const page = Visualizers.toVisualization(data, { format: 'd3', layout: 'grid' })['d3.html'];
  const dom = new JSDOM(page, { runScripts: 'outside-only', pretendToBeVisual: true });
  const { window } = dom;
  try {
    const d3 = path.resolve(require.resolve('d3'), '../../dist/d3.min.js');
    window.eval(fs.readFileSync(d3, 'utf8'));
    window.eval(window.document.querySelector('script:not([src])').textContent);
    const nodes = window.document.querySelectorAll('#graph g.node');
    expect(nodes).toHaveLength(2);
    for (const [index, expected] of [name, label].entries()) {
      nodes[index].dispatchEvent(new window.MouseEvent('mouseover'));
      const tooltip = window.document.querySelector('.tooltip');
      expect(tooltip.querySelector('strong').textContent).toBe(expected);
      expect(tooltip.querySelector('draft')).toBeNull();
    }
  } finally {
    window.close();
  }
});

test('Cytoscape displays graph text literally when a reader opens a tooltip', () => {
  const page = Visualizers.toVisualization(data, { format: 'cytoscape', layout: 'grid' })['cytoscape.html'];
  const dom = new JSDOM(page, { runScripts: 'outside-only' });
  const { window } = dom;
  let graph;
  try {
    // Use the locked local event implementation without a canvas or a CDN.
    const cytoscape = jest.requireActual('cytoscape');
    window.cytoscape = ({ elements }) => {
      graph = cytoscape({ headless: true, elements: JSON.parse(JSON.stringify(elements)) });
      return graph;
    };
    window.eval(window.document.querySelector('script:not([src])').textContent);
    const tooltip = window.document.querySelector('.tooltip');
    for (const [id, expected] of [['a', name], [label, label]]) {
      const node = graph.getElementById(id);
      node.emit({ type: 'mouseover', position: { x: 1, y: 2 }, renderedPosition: { x: 1, y: 2 } });
      expect(tooltip.style.display).toBe('block');
      expect(tooltip.querySelector('strong').textContent).toBe(expected);
      expect(tooltip.querySelector('draft')).toBeNull();
      expect(tooltip.textContent).toContain('Connections: 1');
      node.emit('mouseout');
      expect(tooltip.style.display).toBe('none');
    }
  } finally {
    graph?.destroy();
    window.close();
  }
});

test('PNG passes a selected system template to the renderer and honors an explicit opt-out', async () => {
  const graph = new UltraLink();
  graph.addEntity('graph-only', 'point');
  const options = { format: 'png', systemName: 'CaR', layout: 'grid', throwOnError: true };
  expect(generateSystemSVG('CaR', null, 1200, 900)).toContain('Automotive System Model');
  expect(generateSystemSVG('unknown', null, 1200, 900)).toContain('Knowledge Graph System');
  const files = await graph.toVisualization({ ...options, useSystemTemplate: true });
  expect(files['graph.png']).toEqual(files['graph-grid.png']);
  expect(files.fallback).toBeUndefined();
  expect(sharp.mock.calls[0][0].toString()).toContain('Automotive System Model');
  await graph.toVisualization({ ...options, useSystemTemplate: false });
  const input = sharp.mock.calls.at(-1)[0].toString();
  expect(input).toContain('graph-only');
  expect(input).not.toContain('Automotive System Model');
});

test('an empty PNG graph identifies the sample substitution even in strict mode', async () => {
  const files = await new UltraLink().toVisualization({
    format: 'png', layout: 'grid', throwOnError: true
  });
  expect(files.fallback).toBe(true);
  expect(Object.keys(files)).toEqual(['graph.png', 'graph-grid.png']);
  expect(sharp.mock.calls.at(-1)[0].toString()).toContain('Sample default visualization');
});

test('failed rendering returns decodable pixels and propagates errors in strict mode', async () => {
  const graph = new UltraLink();
  const fail = () => { throw new Error('renderer unavailable'); };
  const options = { format: 'png', layout: 'grid' };
  sharp.mockImplementationOnce(fail);
  const files = await graph.toVisualization(options);
  expect(files.fallback).toBe(true);
  expect(Object.keys(files)).toEqual(['graph.png', 'graph-grid.png']);
  for (const png of [files['graph.png'], await createFallbackPNG(), generateFallbackVisualization('png', 'Example')]) {
    expect(png.readBigUInt64BE(0)).toBe(0x89504e470d0a1a0an);
    expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1, 1]);
    expect(inflateSync(png.subarray(41, 41 + png.readUInt32BE(33)))).toEqual(Buffer.alloc(5));
  }
  sharp.mockImplementationOnce(fail);
  await expect(graph.toVisualization({ ...options, throwOnError: true })).rejects.toThrow('renderer unavailable');
});

test('native PNG generation leaves the working directory intact and selects the red canvas palette', async () => {
  await withNativeRenderer(async (root, runNode) => {
    const before = fs.readdirSync(root);
    await runNode('-e', `
      const assert = require('node:assert/strict');
      const { UltraLink, Visualizers } = require('./src');
      const sharp = require(process.argv[1]);
      (async () => {
        const graph = new UltraLink();
        graph.addEntity('a', 'person');
        const files = await graph.toVisualization({ format: 'png', layout: 'grid', throwOnError: true });
        const meta = await sharp(files['graph.png']).metadata();
        assert.deepEqual([meta.format, meta.width, meta.height], ['png', 800, 600]);
        const template = await graph.toVisualization({
          format: 'png', layout: 'grid', systemName: 'Car', useSystemTemplate: true, throwOnError: true
        });
        const summary = await sharp(template['graph.png']).metadata();
        assert.deepEqual([summary.format, summary.width, summary.height], ['png', 800, 600]);
        assert(!template['graph.png'].equals(files['graph.png']));
        const red = Visualizers.toVisualization(graph.toJSON({ asString: false }),
          { format: 'png', layout: 'grid', colorScheme: 'red', width: 100, height: 100 });
        const pixel = await sharp(red).extract({ left: 50, top: 50, width: 1, height: 1 }).removeAlpha().raw().toBuffer();
        assert.deepEqual([...pixel], [211, 47, 47]);
      })().catch(error => { console.error(error); process.exitCode = 1; });
    `, require.resolve('sharp'));
    expect(fs.readdirSync(root)).toEqual(before);
  });
});
