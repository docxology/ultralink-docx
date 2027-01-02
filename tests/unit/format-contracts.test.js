const { parseStringPromise } = require('xml2js');
const { UltraLink, Exporters } = require('../../src');

function sample() {
  const graph = new UltraLink();
  graph.addEntity('start', 'point', { type: 'custom node', d2: 'taken' });
  graph.addEntity('finish', 'point');
  graph.addLink('start', 'finish', 'path', { type: 'custom edge', relationship_type: 'trail' });
  return graph;
}

test('public exporter functions accept a graph as the first argument', async () => {
  const graph = sample();
  for (const exporter of Object.values(Exporters)) expect(typeof exporter).toBe('function');
  expect(Exporters.toJSON(graph, { asString: false }).entities).toHaveLength(2);
  expect(Exporters.toCSV(graph)['entities.csv']).toContain('start,point');
  expect(Exporters.toGraphML(graph)).toBe(graph.toGraphML());
  expect(Exporters.toHTMLWebsite(graph)['start.html']).toContain('finish.html');
  expect(Exporters.toObsidian(graph)['start.md']).toContain('[[finish]]');
  expect(Exporters.toKIF(graph)).toContain('(path start finish)');
  expect(Exporters.toBayesianNetwork(graph).edges[0]).toMatchObject({ source: 'start', target: 'finish' });
  expect(Exporters.toRxInfer(graph)).toContain('@model');
  expect(new Exporters.toBayesianNetwork(graph).export().edges[0].source).toBe('start');
  expect(new Exporters.toRxInfer(graph).export()).toContain('@model');
  expect(Exporters.toFullBlob(graph).json.entities).toHaveLength(2);
  const files = await Exporters.toVisualization(graph, { format: 'svg', layout: 'grid', throwOnError: true });
  expect(files['graph.svg']).toContain('start');
});

test('existing nested export methods and constructed exporter identities still work', () => {
  const graph = sample();
  for (const name of ['toJSON', 'toCSV', 'toGraphML', 'toObsidian', 'toHTMLWebsite', 'toKIF', 'toVisualization', 'toFullBlob']) {
    expect(typeof Exporters[name][name]).toBe('function');
  }
  expect(Exporters.toCSV.toCSV(graph)).toEqual(Exporters.toCSV(graph));
  expect(Exporters.toVisualization.toGridSVG(graph)).toContain('<svg');
  for (const Exporter of [Exporters.toBayesianNetwork, Exporters.toRxInfer]) {
    expect(new Exporter(graph)).toBeInstanceOf(Exporter);
    class CustomExporter extends Exporter {}
    expect(new CustomExporter(graph)).toBeInstanceOf(CustomExporter);
  }
  const html = Exporters.generateRelationshipHTML(graph, 'start');
  expect(html).toContain('finish.html');
  expect(html).toBe(Exporters.generateRelationshipHTML.call(graph, 'start'));
});

test('CSV preserves conflicting attributes without shadowing ordinary headers', () => {
  const graph = new UltraLink();
  graph.addEntity('start', 'point', { type: 'node attribute', 'attribute.type': 'existing header' });
  graph.addEntity('finish', 'point');
  graph.addLink('start', 'finish', 'path', { type: 'edge attribute', source: 'source attribute' });

  const csv = Exporters.toCSV(graph);
  expect(csv['entities.csv'].split('\n')).toEqual([
    'id,type,attribute.type.2,attribute.type',
    'start,point,node attribute,existing header',
    'finish,point,,'
  ]);
  expect(csv['relationships.csv'].split('\n')).toEqual([
    'source,target,type,attribute.type,attribute.source',
    'start,finish,path,edge attribute,source attribute'
  ]);
  expect(csv.entities).toBe(csv['entities.csv']);
  expect(csv.relationships).toBe(csv['relationships.csv']);
});

test('GraphML preserves both structural and user type values with distinct IDs', async () => {
  const { graphml } = await parseStringPromise(sample().toGraphML());
  const keys = graphml.key.map(key => key.$);
  expect(new Set(keys.map(key => key.id)).size).toBe(keys.length);
  const [graph] = graphml.graph;
  for (const [scope, builtIn, structural, custom] of [
    ['node', 'type', 'point', 'custom node'],
    ['edge', 'relationship_type', 'path', 'custom edge']
  ]) {
    const data = graph[scope][0].data;
    const attribute = keys.find(key => key.for === scope && key['attr.name'] === 'type' && key.id !== builtIn);
    expect(data.find(item => item.$.key === builtIn)._).toBe(structural);
    expect(data.find(item => item.$.key === attribute.id)._).toBe(custom);
  }
});

// Read the emitted subset of ground atomic KIF sentences. Consume the whole
// line and distinguish quoted strings, constants and literal values.
function readFacts(text) {
  const facts = [];
  for (const line of text.split('\n')) {
    if (!line || line.startsWith(';;')) continue;
    const form = /^\(([A-Za-z][A-Za-z0-9_-]*)( .+)\)$/.exec(line);
    if (!form || /^(not|and|or|forall|exists|if|then|else|true|false)$/i.test(form[1])) {
      throw new Error('Expected an atomic predicate in ' + line);
    }
    const [, predicate, args] = form;
    const term = / ("(?:[^"\\]|\\.)*"|[A-Za-z][A-Za-z0-9_-]*|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)/y;
    const values = [];
    while (term.lastIndex < args.length) {
      const match = term.exec(args);
      if (!match) throw new Error('Invalid KIF term in ' + line);
      const word = match[1];
      values.push(/^[A-Za-z]/.test(word) && !['true', 'false'].includes(word)
        ? { symbol: word } : JSON.parse(word));
    }
    facts.push([predicate, ...values]);
  }
  return facts;
}

function checkFacts(graph, expected) {
  const direct = graph.toKIF({ includeMeta: false, includeFunctions: false, includeRules: false });
  expect(readFacts(direct)).toEqual(expected);
  // Full Blob includes the default example rules. Read only the graph facts.
  const embedded = graph.toFullBlob({ throwOnError: true }).kif;
  const start = embedded.indexOf(';; Entities and their attributes');
  expect(start).toBeGreaterThan(0);
  expect(readFacts(embedded.slice(start))).toEqual(expected);
}

test('KIF keeps custom type attributes alongside structural types', () => {
  const symbol = name => ({ symbol: name });
  checkFacts(sample(), [
    ['instance', symbol('start'), symbol('Point')],
    ['type', symbol('start'), 'custom node'],
    ['d2', symbol('start'), 'taken'],
    ['instance', symbol('finish'), symbol('Point')],
    ['path', symbol('start'), symbol('finish')],
    ['type-path', symbol('start'), symbol('finish'), 'custom edge'],
    ['relationship_type-path', symbol('start'), symbol('finish'), 'trail']
  ]);
});

test('KIF keeps compound terms, predicate arity and literal values in direct and embedded facts', () => {
  const graph = new UltraLink();
  graph.addEntity('My (Note)', 'note type', {
    'display name': 'A "draft"', not: 'true', optional: undefined, absent: { toJSON: () => undefined }
  });
  graph.addEntity('42', 'item');
  graph.addLink('My (Note)', '42', 'works with', { 'tag (one)': true, optional: undefined });
  graph.addLink('42', 'My (Note)', 'works with', { 'tag (one)': false });
  graph.addLink('My (Note)', '42', 'not');
  graph.addLink('My (Note)', '42', 'FORALL');
  checkFacts(graph, [
    ['instance', 'My (Note)', 'Note type'],
    ['ul-attr-display_20_name', 'My (Note)', 'A "draft"'],
    ['ul-attr-not', 'My (Note)', 'true'],
    ['instance', '42', { symbol: 'Item' }],
    ['ul-rel-works_20_with', 'My (Note)', '42'],
    ['ul-edge-tag_20__28_one_29_-works_20_with', 'My (Note)', '42', true],
    ['ul-rel-works_20_with', '42', 'My (Note)'],
    ['ul-edge-tag_20__28_one_29_-works_20_with', '42', 'My (Note)', false],
    ['ul-rel-not', 'My (Note)', '42'],
    ['ul-rel-FORALL', 'My (Note)', '42']
  ]);
});

test('KIF symbols distinguish literal spellings, reserved names, roles and compound field boundaries', () => {
  const graph = new UltraLink();
  graph.addEntity('a', 'item', { same: 'a', instance: 'tag' });
  graph.addEntity('b', 'item');
  for (const label of ['works with', 'works-with', 'works_with', 'works(with)', 'ul-rel-works_20_with', 'same', 'instance']) {
    graph.addLink('a', 'b', label);
  }
  graph.addLink('a', 'b', 'r', { 'tag-via': 1 });
  graph.addLink('a', 'b', 'via-r', { tag: 2 });

  const a = { symbol: 'a' };
  const b = { symbol: 'b' };
  checkFacts(graph, [
    ['instance', a, { symbol: 'Item' }], ['same', a, 'a'], ['ul-attr-instance', a, 'tag'],
    ['instance', b, { symbol: 'Item' }],
    ['ul-rel-works_20_with', a, b], ['works-with', a, b], ['works_with', a, b],
    ['ul-rel-works_28_with_29_', a, b], ['ul-rel-ul_2d_rel_2d_works_5f_20_5f_with', a, b],
    ['ul-rel-same', a, b], ['ul-rel-instance', a, b],
    ['r', a, b], ['tag-via-r', a, b, 1],
    ['via-r', a, b], ['ul-edge-tag-via_2d_r', a, b, 2]
  ]);
});
