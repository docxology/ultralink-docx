const fs = require('node:fs');
const path = require('node:path');
const { JSDOM } = require('jsdom');
const { UltraLink } = require('../../src');
const { createEnhancedResearchTeamDataset } = require('../../src/research-team/dataset-llm');
const { createResearchTeamDataset, createResearchTeamSubset } = require('../../src/research-team/dataset');
const { runPipeline, generateDot, generateHtml } = require('../../src/research-team/pipeline');
const { generateDashboard } = require('../../src/research-team/dashboard');
const OutputValidator = require('../../src/research-team/output-validator');
const { withNativeRenderer } = require('../utils/native-example-renderer');

const client = require.resolve('../../scripts/dashboard.js');

test('research-team DOT and HTML exports preserve quoted labels and punctuation', () => {
  const label = 'Plan "A" \\ draft';
  const graph = new UltraLink();
  graph.addEntity(label, 'notes & plans');
  graph.addEntity('index', 'item');
  graph.addLink(label, 'index', 'follows "review"');

  const dot = generateDot(graph);
  expect(dot).toContain('"Plan \\"A\\" \\\\ draft" -> "index" [label="follows \\"review\\""];');
  expect(dot).toContain('[label="Plan \\"A\\" \\\\ draft\\n(notes & plans)"];');

  const { window } = new JSDOM(generateHtml(graph.toJSON({ asString: false })));
  try {
    expect(window.document.querySelector('.entity h2').textContent).toBe(label);
    expect(window.document.querySelector('.entity p').textContent).toBe('Type: notes & plans');
  } finally {
    window.close();
  }
});

test.each(['projects', 'publications'])('%s retains the applicable edges in source order', aspect => {
  const full = createResearchTeamDataset();
  const subset = createResearchTeamSubset(aspect);
  const tuples = links => Array.from(links, ({ source, target, type }) => [source, target, type]);
  const expected = [...full.relationships.values()].filter(link =>
    subset.entities.has(link.source) && subset.entities.has(link.target) &&
    (aspect === 'projects' || link.type === 'authored'));
  expect(expected.length).toBeGreaterThan(0);
  expect(tuples(subset.relationships.values())).toEqual(tuples(expected));
});

test('pipeline artifacts match their exporters and validation fails when an output is missing', async () => {
  await withNativeRenderer(async (root, runNode) => {
    const outputDir = path.join(root, 'output/research-team');
    await runPipeline({ outputDir, logDir: path.join(root, 'logs') });
    const read = file => fs.readFileSync(path.join(outputDir, file), 'utf8');
    const data = JSON.parse(read('raw/research-team.json'));
    const graph = createEnhancedResearchTeamDataset();
    expect(data.entities).toHaveLength(graph.entities.size);
    expect(data.relationships).toHaveLength(graph.relationships.size);
    expect(JSON.parse(read('temporal/timeline.json')).events).toEqual(data.metadata.temporal_analysis.knowledge_evolution);
    expect(read('docs/research-team.html')).toContain('machine-learning-theory');
    const csv = graph.toCSV();
    for (const file of ['entities.csv', 'relationships.csv']) expect(read('raw/' + file)).toBe(csv[file]);
    const dot = read('graph/research-team.dot');
    expect(dot.match(/ -> /g)).toHaveLength(graph.relationships.size);
    expect(dot).toContain('"alice-chen" -> "computer-vision-project" [label="leads"];');
    const notes = fs.readdirSync(path.join(outputDir, 'knowledge/obsidian'));
    expect(notes.sort()).toEqual(Object.keys(graph.toObsidian()).sort());
    expect(notes.some(file => file.endsWith('.md.md'))).toBe(false);

    // Use a separate report directory, including for the actual CLI exit code.
    fs.mkdirSync(path.join(root, 'scripts'));
    for (const script of ['dashboard.js', 'validate-renderers.js']) {
      fs.copyFileSync(path.join(__dirname, '../../scripts', script), path.join(root, 'scripts', script));
    }
    const reportDir = path.join(root, 'reports/validation');
    function report() {
      const file = fs.readdirSync(reportDir).find(name => name.endsWith('.json'));
      return JSON.parse(fs.readFileSync(path.join(reportDir, file), 'utf8'));
    }
    await runNode('scripts/validate-renderers.js');
    const passed = report();
    expect(passed.summary).toEqual({ total: 1, passed: 1, failed: 0 });
    expect(passed.renderers.html.details.summary).toMatchObject({ total: 8, failed: 0 });
    fs.renameSync(reportDir, path.join(root, 'valid-reports'));
    fs.renameSync(path.join(outputDir, 'raw/relationships.csv'), path.join(root, 'saved.csv'));
    await expect(runNode('scripts/validate-renderers.js')).rejects.toMatchObject({ code: 1 });
    const failed = report();
    expect(failed.summary).toEqual({ total: 1, passed: 0, failed: 1 });
    expect(failed.renderers.html.errors).toEqual([expect.stringContaining('Relationship CSV Validation')]);
    const html = fs.readdirSync(reportDir).find(name => name.endsWith('.html'));
    expect(fs.readFileSync(path.join(reportDir, html), 'utf8')).toContain('Relationship CSV Validation');
  });
});

test('validator rejects malformed nested data, broken note links and empty dashboard links', async () => {
  await withNativeRenderer(async root => {
    const graph = createEnhancedResearchTeamDataset();
    const validator = new OutputValidator(root);
    const write = (file, text) => {
      const destination = path.join(root, file);
      fs.writeFileSync(destination, text);
      return destination;
    };
    graph.getEntity('machine-learning-theory').attributes.vector.embedding = 'not a vector';
    await validator.validateGraphML(write('test.graphml', graph.toGraphML()));
    await validator.validateCSV(write('entities.csv', graph.toCSV()['entities.csv']));
    for (const [file, text] of Object.entries(graph.toObsidian())) write(file, text);
    fs.appendFileSync(path.join(root, 'index.md'), '\n- [[missing]]\n');
    await validator.validateObsidian(root);
    graph.relationships.clear();
    generateDashboard(graph, root, client);
    await validator.validateDashboard(root);
    const report = validator.generateReport();
    expect(report.summary).toMatchObject({ total: 4, failed: 4 });
    expect(report.tests.map(test => test.details.error)).toEqual([
      expect.stringContaining('embedding'), expect.stringContaining('embedding'),
      expect.stringContaining('Broken note link'), expect.stringContaining('relationships')
    ]);
  });
});

test('dashboard connects the D3 lines without mutating the explorer endpoint IDs', async () => {
  await withNativeRenderer(async root => {
    const graph = createEnhancedResearchTeamDataset();
    graph.addLink('alice-chen', 'bob-smith', 'reviews <draft>', { comment: 'notes </script>' });
    generateDashboard(graph, root, client);
    const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
    const data = JSON.parse(html.match(/window\.researchData = (.*);/)[1]);
    expect(data.links).toEqual(graph.toJSON({ asString: false }).relationships);
    expect(html).not.toContain('notes </script>');
    const dom = new JSDOM(html, { runScripts: 'outside-only', pretendToBeVisual: true });
    try {
      const { window } = dom;
      await new Promise(resolve => window.addEventListener('load', resolve, { once: true }));
      window.researchData = data;
      // Exercise just the network and explorer with local D3. No CDN or Plotly required.
      const d3 = path.resolve(require.resolve('d3'), '../../dist/d3.min.js');
      window.eval(fs.readFileSync(d3, 'utf8'));
      window.eval(fs.readFileSync(path.join(root, 'dashboard.js'), 'utf8'));
      window.initializeNetwork();
      window.initializeEntityExplorer();
      const lines = window.document.querySelectorAll('#network-viz line');
      expect(lines).toHaveLength(graph.relationships.size);
      expect(lines[0].__data__.source.id).toBe(data.links[0].source);
      expect(lines[0].__data__.target.id).toBe(data.links[0].target);
      expect(Number.isFinite(lines[0].__data__.source.x)).toBe(true);
      for (const [id, expected] of [['alice-chen', 'reviews <draft> → bob-smith'], ['bob-smith', 'reviews <draft> ← alice-chen']]) {
        window.document.querySelector(`[data-id="${id}"]`).click();
        expect(window.document.querySelector('.entity-links').textContent).toContain(expected);
        expect(window.document.querySelector('draft')).toBeNull();
      }
    } finally {
      dom.window.close();
    }
  });
});

test('dashboard initialization supports the supplied clusters and the last timeline frame', async () => {
  await withNativeRenderer(async root => {
    const graph = createEnhancedResearchTeamDataset();
    generateDashboard(graph, root, client);
    const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
    const dom = new JSDOM(html, { runScripts: 'outside-only', pretendToBeVisual: true });
    try {
      const { window } = dom;
      const { document } = window;
      const errors = [];
      window.addEventListener('error', event => errors.push(event.message));
      const loaded = new Promise(resolve => window.addEventListener('load', resolve, { once: true }));
      const d3 = path.resolve(require.resolve('d3'), '../../dist/d3.min.js');
      window.eval(fs.readFileSync(d3, 'utf8'));
      // Plotly is a CDN asset. Supply just the chart/event interface locally.
      window.Plotly = { newPlot: jest.fn(element => { element.on = jest.fn(); }) };
      window.eval(document.querySelector('script:not([src])').textContent);
      window.eval(fs.readFileSync(path.join(root, 'dashboard.js'), 'utf8'));
      await loaded;
      expect(errors).toEqual([]);
      expect(window.Plotly.newPlot).toHaveBeenCalledTimes(3);
      expect(document.querySelectorAll('.entity-item')).toHaveLength(graph.entities.size);
      const clusters = graph.metadata.cluster_analysis;
      const circles = document.querySelectorAll('#cluster-network circle');
      expect(circles).toHaveLength(clusters.length);
      for (const [index, cluster] of clusters.entries()) {
        circles[index].dispatchEvent(new window.MouseEvent('click'));
        const info = document.querySelector('#cluster-info').textContent;
        expect(info).toContain(cluster.name);
        expect(info).toContain(cluster.coherence.toFixed(3));
        expect(info).not.toContain('Key Themes');
        expect(document.querySelectorAll('#cluster-members .member-item')).toHaveLength(cluster.members.length);
      }
      const timeline = graph.metadata.temporal_analysis.knowledge_evolution;
      const slider = document.getElementById('timeline-slider');
      for (const [value, event] of [['0', timeline[0]], ['100', timeline.at(-1)]]) {
        slider.value = value;
        slider.dispatchEvent(new window.Event('input'));
        expect(document.getElementById('timeline-details').textContent).toContain(event.timeframe);
      }
      expect(errors).toEqual([]);
    } finally {
      dom.window.close();
    }
  });
});
