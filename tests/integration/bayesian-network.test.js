const { parseStringPromise } = require('xml2js');
const { JSDOM } = require('jsdom');
const UltraLink = require('../../src/ultralink');
const BayesianNetworkExporter = require('../../src/lib/exporters/bayesian-network');
const { createCarDataset } = require('../fixtures/Systems/Car/car');
const { createResearchTeamDataset } = require('../fixtures/Systems/ResearchTeam/research-team');
const { createDesertEcosystemDataset } = require('../fixtures/Systems/DesertEcosystem/desert-ecosystem');
const { createActiveInferenceLabDataset } = require('../fixtures/Systems/ActiveInferenceLab/active-inference-lab');
const { createUSAHistoryDataset } = require('../fixtures/Systems/USAHistory/usa-history');
const { createNeurofeedbackResearchDataset } = require('../fixtures/Systems/NeurofeedbackResearch/neurofeedback-research');
const { createHumanAnatomyDataset } = require('../fixtures/Systems/HumanAnatomy/human-anatomy');

// Offline XMLBIF 0.3 content models, restricted to the discrete networks
// written here. Parsing XML alone accepts unknown elements and attributes.
function checkXMLBIF(xml) {
  const dom = new JSDOM(xml, { contentType: 'application/xml' });
  try {
    const root = dom.window.document.documentElement;
    expect(root.tagName).toBe('BIF');
    const grammar = new Map([
      ['BIF', /^NETWORK$/],
      ['NETWORK', /^NAME PROPERTY( VARIABLE)+( DEFINITION)+$/],
      ['VARIABLE', /^NAME( OUTCOME)+ PROPERTY$/],
      ['DEFINITION', /^FOR( GIVEN)* TABLE$/]
    ]);
    for (const node of dom.window.document.querySelectorAll('*')) {
      const attributes = Object.fromEntries(Array.from(node.attributes, attr => [attr.name, attr.value]));
      const name = node.tagName;
      if (name === 'BIF') expect(attributes).toEqual({ VERSION: '0.3' });
      else if (name === 'VARIABLE') expect(attributes).toEqual({ TYPE: 'nature' });
      else expect(attributes).toEqual({});
      if (grammar.has(name)) {
        expect(Array.from(node.children, child => child.tagName).join(' ')).toMatch(grammar.get(name));
        for (const child of node.childNodes) {
          if (child.nodeType === 3 || child.nodeType === 4) expect(child.textContent.trim()).toBe('');
        }
      } else {
        expect(['NAME', 'PROPERTY', 'OUTCOME', 'FOR', 'GIVEN', 'TABLE']).toContain(name);
        expect(node.children).toHaveLength(0);
      }
    }
  } finally {
    dom.window.close();
  }
}

function sharedParents(count, children) {
  const graph = new UltraLink();
  for (let i = 0; i < count; i++) graph.addEntity('p' + i, 'item');
  for (let j = 0; j < children; j++) {
    graph.addEntity('c' + j, 'item');
    for (let i = 0; i < count; i++) graph.addLink('p' + i, 'c' + j, 'feeds');
  }
  return graph;
}

describe('Bayesian Network Generation', () => {
  const systems = {
    Car: createCarDataset,
    ResearchTeam: createResearchTeamDataset,
    DesertEcosystem: createDesertEcosystemDataset,
    ActiveInferenceLab: createActiveInferenceLabDataset,
    USAHistory: createUSAHistoryDataset,
    NeurofeedbackResearch: createNeurofeedbackResearchDataset,
    HumanAnatomy: createHumanAnatomyDataset
  };

  const systemSpecificTests = {
    Car: ['engine_system', 'electrical_system', 'hvac_system'],
    ResearchTeam: ['researcher_productivity', 'project_success', 'team_collaboration'],
    DesertEcosystem: ['temperature', 'rainfall', 'soil_quality'],
    ActiveInferenceLab: ['experiment_success', 'model_accuracy', 'data_quality'],
    USAHistory: ['political_climate', 'economic_conditions', 'social_change'],
    NeurofeedbackResearch: ['brain_activity', 'feedback_effectiveness', 'patient_progress'],
    HumanAnatomy: ['organ_function', 'system_health', 'tissue_condition']
  };

  test('exports graph dependencies once per parent, including in Full Blob', () => {
    const graph = new UltraLink();
    for (const id of ['alice', 'bob', 'constructor']) graph.addEntity(id, 'person');
    graph.addLink('alice', 'bob', 'knows');
    graph.addLink('alice', 'bob', 'mentors');
    graph.addLink('constructor', 'bob', 'helps');
    for (const output of [graph.toBayesianNetwork(), JSON.parse(graph.toFullBlob({ throwOnError: true }).bayesian.json)]) {
      expect(output.metadata.type).toBe('person');
      expect(output.nodes.map(node => node.id)).toEqual(['system_state', 'alice', 'bob', 'constructor']);
      expect(output.edges.map(edge => [edge.source, edge.target])).toEqual([['alice', 'bob'], ['constructor', 'bob']]);
      expect(output.edges[0].probabilities).toEqual(Array(4).fill([0.5, 0.5]));
      expect(output.edges).toEqual(graph.toBayesianNetwork().edges);
    }
  });

  test('detects types in legacy standalone stores and uses live maps when present', () => {
    const store = {
      entities: { first: { id: 'first', type: 'person' }, second: { id: 'second', type: 'person' } },
      relationships: { link: { source: 'first', target: 'second', type: 'knows' } }
    };
    const legacy = new BayesianNetworkExporter({ store }).export();
    expect(legacy.metadata.type).toBe('person');
    expect(legacy.edges).toEqual([expect.objectContaining({ source: 'first', target: 'second' })]);
    const graph = new UltraLink();
    graph.store = store;
    graph.addEntity('current', 'item');
    expect(graph.toBayesianNetwork().nodes.map(node => node.id)).toEqual(['system_state', 'current']);
    graph.clear();
    expect(graph.toBayesianNetwork().nodes.map(node => node.id)).toEqual(['system_state']);
  });

  test('only the selected system supplies default dependencies', async () => {
    const graph = new UltraLink();
    graph.addEntity('battery', 'item');
    graph.addEntity('electrical_system', 'item');
    const generic = { systemName: 'Generic' };
    const asBIF = { ...generic, outputFormat: 'bif' };
    const endpoints = output => output.edges.map(({ source, target }) => [source, target]);
    const embedded = () => JSON.parse(graph.toFullBlob({ throwOnError: true }).bayesian.json);
    expect(graph.toBayesianNetwork(generic).edges).toEqual([]);
    expect(graph.toBayesianNetwork(asBIF)).not.toContain('<GIVEN>');
    expect(embedded().edges).toEqual([]);

    const car = { systemName: 'Car' };
    expect(endpoints(graph.toBayesianNetwork(car))).toEqual([
      ['battery', 'electrical_system'], ['electrical_system', 'hvac_system']
    ]);
    const { BIF } = await parseStringPromise(graph.toBayesianNetwork({ ...car, outputFormat: 'bif' }));
    const defs = BIF.NETWORK[0].DEFINITION;
    expect(defs.find(def => def.FOR[0] === 'electrical_system').GIVEN).toEqual(['battery']);

    graph.addLink('electrical_system', 'battery', 'charges');
    const reversed = [['electrical_system', 'battery']];
    expect(endpoints(graph.toBayesianNetwork(generic))).toEqual(reversed);
    expect(endpoints(embedded())).toEqual(reversed);
    const { BIF: actual } = await parseStringPromise(graph.toBayesianNetwork(asBIF));
    expect(actual.NETWORK[0].DEFINITION.filter(def => def.GIVEN)).toEqual([
      expect.objectContaining({ FOR: ['battery'], GIVEN: ['electrical_system'] })
    ]);
  });

  test('the empty graph has one XMLBIF 0.3 nature variable and one prior', async () => {
    const xml = new UltraLink().toBayesianNetwork({ outputFormat: 'bif' });
    checkXMLBIF(xml);
    const { BIF } = await parseStringPromise(xml);
    const [network] = BIF.NETWORK;
    expect(network.NAME).toEqual(['Generic']);
    expect(network.VARIABLE).toHaveLength(1);
    expect(network.VARIABLE[0].PROPERTY).toEqual(['description = Overall system state']);
    expect(network.DEFINITION).toEqual([{ FOR: ['system_state'], TABLE: ['0.70000 0.20000 0.10000'] }]);
  });

  test('serializes each system parent and exactly one table per variable', async () => {
    const graph = new UltraLink();
    graph.addEntity('project_success', 'metric');
    graph.addEntity('r & d', 'person');
    graph.addLink('r & d', 'project_success', 'researches');
    const output = graph.toBayesianNetwork();
    expect(output.metadata.type).toBe('ResearchTeam');
    const parents = ['researcher_productivity', 'team_collaboration', 'r & d'];
    expect(output.edges.filter(edge => edge.target === 'project_success').map(edge => edge.source)).toEqual(parents);

    const xml = graph.toBayesianNetwork({ outputFormat: 'bif' });
    checkXMLBIF(xml);
    const { BIF } = await parseStringPromise(xml);
    const [network] = BIF.NETWORK;
    const names = network.VARIABLE.map(variable => variable.NAME[0]);
    expect(new Set(names).size).toBe(names.length);
    expect(network.DEFINITION.map(def => def.FOR[0])).toEqual(names);
    const project = network.DEFINITION.find(def => def.FOR[0] === 'project_success');
    expect(project.GIVEN).toEqual(parents);
    expect(project.TABLE[0].split(' ')).toHaveLength(3 * 3 * 2 * 3);
  });

  test('round trips XML metacharacters in network and variable names', async () => {
    const graph = new UltraLink();
    graph.addEntity('A & B', 'item');
    graph.addEntity('<draft>', 'item');
    graph.addLink('A & B', '<draft>', 'references');
    const { BIF } = await parseStringPromise(graph.toBayesianNetwork({ outputFormat: 'bif', systemName: 'R&D <notes>' }));
    const [network] = BIF.NETWORK;
    expect(network.NAME).toEqual(['R&D <notes>']);
    expect(network.DEFINITION.find(def => def.FOR[0] === '<draft>').GIVEN).toEqual(['A & B']);
  });

  test('preserves carriage returns and rejects names XML 1.0 cannot encode', async () => {
    const graph = new UltraLink();
    graph.addEntity('line\r🙂', 'item');
    const bif = { outputFormat: 'bif' };
    const { BIF } = await parseStringPromise(graph.toBayesianNetwork(bif));
    expect(BIF.NETWORK[0].VARIABLE[1].NAME).toEqual(['line\r🙂']);
    graph.addEntity('bad\u0000id', 'item');
    expect(() => graph.toBayesianNetwork(bif)).toThrow(/XML 1.0/);
    expect(graph.toBayesianNetwork().nodes.map(node => node.id)).toContain('bad\u0000id');
  });

  test('charges the JSON row budget once per incoming edge across children', () => {
    // 12 x 4,096 rows fit once. The second identical child needs a compact table.
    const graph = sharedParents(12, 2);
    const direct = graph.toBayesianNetwork();
    const embedded = JSON.parse(graph.toFullBlob({ throwOnError: true }).bayesian.json);
    for (const { edges } of [JSON.parse(JSON.stringify(direct)), embedded]) {
      expect(edges).toHaveLength(24);
      expect(edges.slice(0, 12).every(edge =>
        edge.target === 'c0' && edge.probabilities.length === 4096 && !edge.constant)).toBe(true);
      expect(edges.slice(12).every(edge =>
        edge.target === 'c1' && edge.probabilities.length === 1 && edge.constant)).toBe(true);
    }
  });

  test.each([16, 17])('serializes every edge of a shared %i-parent graph', count => {
    // Fail on one child before building a larger graph if expansion regresses.
    const probe = sharedParents(count, 1).toBayesianNetwork();
    expect(probe.edges[0].constant).toBe(true);
    const graph = sharedParents(count, 52);
    const direct = graph.toBayesianNetwork();
    expect(direct.edges).toHaveLength(count * 52);
    expect(direct.edges.every(edge => edge.constant && edge.probabilities.length === 1)).toBe(true);
    const json = JSON.stringify(direct);
    const packed = graph.toFullBlob({ throwOnError: true, compressed: true });
    for (const text of [json, JSON.parse(packed).bayesian.json]) {
      expect(text.length).toBeLessThan(200000);
      const { nodes, edges } = JSON.parse(text);
      expect(nodes).toHaveLength(1 + count + 52);
      expect(edges).toHaveLength(count * 52);
      expect(edges.every((edge, i) =>
        edge.source === 'p' + (i % count) && edge.target === 'c' + Math.floor(i / count) &&
        edge.constant && JSON.stringify(edge.probabilities) === '[[0.5,0.5]]')).toBe(true);
    }
  });

  test('XMLBIF counts each conditional table once and refuses incomplete expansions', () => {
    const bif = { outputFormat: 'bif' };
    const xml = sharedParents(16, 1).toBayesianNetwork(bif);
    const values = xml.match(/<FOR>c0<\/FOR>[\s\S]*?<TABLE>([^<]+)<\/TABLE>/)[1];
    expect(values.split(' ')).toHaveLength(65536 * 2);
    expect(() => sharedParents(16, 2).toBayesianNetwork(bif)).toThrow(/65536 rows at c1/);
    expect(() => sharedParents(17, 1).toBayesianNetwork(bif)).toThrow(/65536 rows at c0/);
  });

  test('keeps high fan-in graphs bounded without losing JSON dependencies', () => {
    const graph = new UltraLink();
    graph.addEntity('summary', 'item');
    for (let i = 0; i < 40; i++) {
      graph.addEntity(String(i), 'item');
      graph.addLink(String(i), 'summary', 'contributes');
    }
    const { edges } = graph.toBayesianNetwork();
    expect(edges).toHaveLength(40);
    expect(edges.every(edge => edge.constant && edge.probabilities.length === 1)).toBe(true);
    expect(() => graph.toBayesianNetwork({ outputFormat: 'bif' })).toThrow(RangeError);
  });

  // Test each system
  Object.entries(systems).forEach(([systemName, createDatasetFn]) => {
    describe(`${systemName} System`, () => {
      let ultralink;
      let bifOutput;
      let jsonOutput;

      beforeEach(() => {
        ultralink = createDatasetFn();

        // Generate outputs
        bifOutput = ultralink.toBayesianNetwork({ outputFormat: 'bif', systemName });
        jsonOutput = ultralink.toBayesianNetwork({ outputFormat: 'json', systemName });
      });

      test('should generate valid BIF XML structure', () => {
        expect(bifOutput).toMatch(/^<\?xml.*\?>/);
        expect(bifOutput).toMatch(/<BIF.*VERSION="0\.3".*>/);
        expect(bifOutput).toMatch(/<NETWORK>/);
        expect(bifOutput).toMatch(/<\/NETWORK>/);
        expect(bifOutput).toMatch(/<\/BIF>/);
      });

      test('should include system name and description', () => {
        expect(bifOutput).toMatch(new RegExp(`<NAME>${systemName}</NAME>`));
        expect(bifOutput).toMatch(/<PROPERTY>description = .*<\/PROPERTY>/);
      });

      test('should define variables with proper structure', () => {
        const variableMatches = bifOutput.match(/<VARIABLE TYPE="nature">/g);
        expect(variableMatches).toBeTruthy();
        expect(variableMatches.length).toBeGreaterThan(0);

        // Each variable should have name and outcomes
        expect(bifOutput).toMatch(/<NAME>.*<\/NAME>/);
        expect(bifOutput).toMatch(/<OUTCOME>.*<\/OUTCOME>/);
      });

      test('should include probability distributions', () => {
        const definitionMatches = bifOutput.match(/<DEFINITION>/g);
        expect(definitionMatches).toBeTruthy();
        expect(definitionMatches.length).toBeGreaterThan(0);

        // Each definition should have FOR and TABLE elements
        expect(bifOutput).toMatch(/<FOR>.*<\/FOR>/);
        expect(bifOutput).toMatch(/<TABLE>.*<\/TABLE>/);
      });

      test('each XMLBIF table has one normalized row per parent combination', async () => {
        const { BIF } = await parseStringPromise(bifOutput);
        const [network] = BIF.NETWORK;
        const outcomes = new Map(network.VARIABLE.map(v => [v.NAME[0], v.OUTCOME.length]));
        expect(network.DEFINITION.map(def => def.FOR[0])).toEqual([...outcomes.keys()]);
        for (const definition of network.DEFINITION) {
          const width = outcomes.get(definition.FOR[0]);
          const parents = definition.GIVEN || [];
          const rows = parents.reduce((size, parent) => size * outcomes.get(parent), 1);
          const values = definition.TABLE[0].trim().split(/\s+/).map(Number);
          expect(values).toHaveLength(rows * width);
          expect(values.every(p => Number.isFinite(p) && p >= 0 && p <= 1)).toBe(true);
          let maxError = 0;
          for (let start = 0; start < values.length; start += width) {
            const sum = values.slice(start, start + width).reduce((total, p) => total + p, 0);
            maxError = Math.max(maxError, Math.abs(sum - 1));
          }
          expect(maxError).toBeLessThan(0.00001);
        }
      });

      test('should include system-specific variables', () => {
        const expectedVariables = systemSpecificTests[systemName];
        expectedVariables.forEach(variable => {
          expect(bifOutput).toMatch(new RegExp(`<VARIABLE.*?<NAME>${variable}</NAME>.*?</VARIABLE>`, 's'));
        });
      });

      test('JSON and XMLBIF agree on every distinct parent, including every live link', async () => {
        const { BIF } = await parseStringPromise(bifOutput);
        const pairs = BIF.NETWORK[0].DEFINITION.flatMap(def =>
          (def.GIVEN || []).map(source => [source, def.FOR[0]]));
        expect(jsonOutput.edges.map(edge => [edge.source, edge.target])).toEqual(pairs);
        const unique = new Set(pairs.map(pair => JSON.stringify(pair)));
        expect(unique.size).toBe(pairs.length);
        for (const { source, target } of ultralink.relationships.values()) {
          expect(unique.has(JSON.stringify([source, target]))).toBe(true);
        }
      });

      test('should include entity variables', () => {
        const entityMatches = bifOutput.match(/<VARIABLE TYPE="nature">.*?<\/VARIABLE>/gs);
        expect(entityMatches).toBeTruthy();
        expect(entityMatches.length).toBeGreaterThanOrEqual(ultralink.entities.size);
      });

      test('should have valid JSON format', () => {
        expect(jsonOutput).toHaveProperty('metadata');
        expect(jsonOutput).toHaveProperty('nodes');
        expect(jsonOutput).toHaveProperty('edges');
        expect(jsonOutput.metadata).toHaveProperty('type', systemName);
        expect(jsonOutput.metadata).toHaveProperty('timestamp');
        expect(jsonOutput.nodes.length).toBeGreaterThan(0);
      });
    });
  });
}); 