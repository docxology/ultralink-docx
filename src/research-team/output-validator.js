const fs = require('fs');
const path = require('path');
const assert = require('assert').strict;
const xml2js = require('xml2js');
const { Readable } = require('node:stream');
const csvParser = require('csv-parser');

function validateVector(vector) {
  assert(Array.isArray(vector.embedding) && vector.embedding.length, 'Vector embedding should be a non-empty array');
  assert(typeof vector.cluster === 'string', 'Vector cluster should be a string');
  assert(Number.isFinite(vector.centroid_distance), 'Centroid distance should be a number');
}

function validateLinks(entities, links) {
  assert(Array.isArray(entities) && entities.length, 'Expected research entities');
  assert(Array.isArray(links) && links.length, 'Expected research relationships');
  const ids = new Set(entities.map(entity => entity.id));
  for (const link of links) {
    assert(link.type && ids.has(link.source) && ids.has(link.target), 'Expected typed links between known entities');
  }
}

class OutputValidator {
  constructor(outputDir) {
    this.outputDir = outputDir;
    this.results = {
      total: 0,
      passed: 0,
      failed: 0,
      tests: []
    };
  }

  addResult(name, passed, details = {}) {
    this.results.total++;
    if (passed) this.results.passed++;
    else this.results.failed++;
    
    this.results.tests.push({
      name,
      passed,
      details,
      timestamp: new Date().toISOString()
    });
  }

  async validatePipeline() {
    const file = name => path.join(this.outputDir, name);
    await this.validateJSON(file('raw/research-team.json'));
    await this.validateCSV(file('raw/entities.csv'));
    await this.validateCSV(file('raw/relationships.csv'));
    await this.validateGraphML(file('graph/research-team.graphml'));
    await this.validateHTML(file('docs/research-team.html'));
    await this.validateObsidian(file('knowledge/obsidian'));
    await this.validateTimeline(file('temporal/timeline.json'));
    return this.generateReport();
  }

  async validateDashboard(dirPath) {
    try {
      const html = await fs.promises.readFile(path.join(dirPath, 'index.html'), 'utf8');
      assert(html.includes('id="network-viz"') && html.includes('id="entity-details"'), 'Missing dashboard views');
      assert(html.includes('src="dashboard.js"') && html.includes('href="styles.css"'), 'Missing dashboard assets');
      for (const file of ['dashboard.js', 'styles.css']) {
        assert((await fs.promises.stat(path.join(dirPath, file))).size > 0, 'Empty ' + file);
      }
      const match = html.match(/window\.researchData = (.*);/);
      assert(match, 'Expected embedded dashboard data');
      const { entities, links } = JSON.parse(match[1]);
      validateLinks(entities, links);
      this.addResult('Dashboard Validation', true, { entityCount: entities.length, linkCount: links.length });
    } catch (error) {
      this.addResult('Dashboard Validation', false, { error: error.message });
    }
  }

  async validateJSON(filePath) {
    try {
      const content = await fs.promises.readFile(filePath, 'utf8');
      const data = JSON.parse(content);
      
      // Validate structure
      validateLinks(data.entities, data.relationships);
      assert(data.metadata, 'Metadata should exist');
      
      // Validate required metadata
      assert(data.metadata.temporal_analysis, 'Should have temporal analysis');
      assert(data.metadata.graph_metrics, 'Should have graph metrics');
      assert(data.metadata.cluster_analysis, 'Should have cluster analysis');
      
      // Validate metadata structure
      assert(data.metadata.graph_metrics.density >= 0, 'Graph density should be non-negative');
      assert(Array.isArray(data.metadata.cluster_analysis), 'Cluster analysis should be an array');
      assert(Array.isArray(data.metadata.temporal_analysis.knowledge_evolution), 'Knowledge evolution should be an array');
      
      // Validate entity structure
      for (const entity of data.entities) {
        assert(entity.id, 'Entity should have ID');
        assert(entity.type, 'Entity should have type');
        assert(entity.attributes, 'Entity should have attributes');
        
        // Validate vector data if present
        if (entity.attributes.vector) validateVector(entity.attributes.vector);

        // Validate LLM insights if present
        if (entity.attributes.llm_insights) {
          assert(Array.isArray(entity.attributes.llm_insights.key_findings), 'Key findings should be an array');
          for (const finding of entity.attributes.llm_insights.key_findings) {
            assert(finding.confidence >= 0 && finding.confidence <= 1, 'Confidence should be between 0 and 1');
          }
        }
      }

      this.addResult('JSON Validation', true, {
        entityCount: data.entities.length,
        metadataKeys: Object.keys(data.metadata),
        entityTypes: [...new Set(data.entities.map(e => e.type))],
        vectorClusters: [...new Set(data.entities
          .filter(e => e.attributes.vector)
          .map(e => e.attributes.vector.cluster))]
      });
    } catch (error) {
      this.addResult('JSON Validation', false, {
        error: error.message
      });
    }
  }

  async validateGraphML(filePath) {
    try {
      const content = await fs.promises.readFile(filePath, 'utf8');
      const parser = new xml2js.Parser();
      const result = await parser.parseStringPromise(content);
      
      // Validate GraphML structure
      assert(result.graphml, 'Should be valid GraphML');
      assert(result.graphml.graph, 'Should contain graph element');
      
      // Validate nodes and edges
      const graph = result.graphml.graph[0];
      assert(graph.node, 'Should have nodes');
      assert(graph.edge, 'Should have edges');
      
      // Validate key definitions
      assert(result.graphml.key, 'Should have key definitions');
      const keys = result.graphml.key;
      const keyIds = keys.map(k => k.$.id);
      
      assert.equal(new Set(keyIds).size, keyIds.length, 'GraphML key IDs should be unique');
      assert(keyIds.includes('type') && keyIds.includes('relationship_type'), 'Missing structural type keys');
      const vector = keys.find(({ $ }) => $.for === 'node' && $['attr.name'] === 'vector');
      assert(vector, 'Should have a node vector key');
      let vectorCount = 0;
      for (const node of graph.node) {
        assert(node.$.id, 'Node should have ID');
        assert(node.data?.some(item => item.$.key === 'type' && item._), 'Missing node type');
        const data = node.data.find(item => item.$.key === vector.$.id);
        if (data) {
          validateVector(JSON.parse(data._));
          vectorCount++;
        }
      }
      assert(vectorCount, 'Expected at least one vector');
      for (const edge of graph.edge) {
        assert(edge.$.source && edge.$.target, 'Missing edge endpoints');
        assert(edge.data?.some(item => item.$.key === 'relationship_type' && item._), 'Missing edge type');
      }

      this.addResult('GraphML Validation', true, {
        nodeCount: graph.node.length,
        edgeCount: graph.edge.length,
        attributeKeys: keyIds,
        vectorCount
      });
    } catch (error) {
      this.addResult('GraphML Validation', false, {
        error: error.message
      });
    }
  }

  async validateCSV(filePath) {
    const edges = path.basename(filePath) === 'relationships.csv';
    const name = edges ? 'Relationship CSV Validation' : 'CSV Validation';
    try {
      const content = await fs.promises.readFile(filePath);
      const rows = [];
      for await (const row of Readable.from([content]).pipe(csvParser({ strict: true }))) {
        rows.push(row);
      }
      assert(rows.length, 'Expected CSV data rows');
      const header = Object.keys(rows[0]);
      const required = edges ? ['source', 'target', 'type'] : ['id', 'type', 'vector', 'llm_insights'];
      for (const field of required) assert(header.includes(field), `Missing CSV column ${field}`);
      for (const row of rows) {
        assert(row.type, 'Missing CSV type');
        if (edges) {
          assert(row.source && row.target, 'Missing CSV endpoint');
        } else {
          assert(row.id, 'Missing CSV ID');
          if (row.vector) validateVector(JSON.parse(row.vector));
          if (row.llm_insights) assert(Array.isArray(JSON.parse(row.llm_insights).key_findings), 'Missing key findings');
        }
      }
      if (!edges) {
        assert(rows.some(row => row.vector) && rows.some(row => row.llm_insights), 'Missing research attributes');
      }
      this.addResult(name, true, {
        columnCount: header.length,
        rowCount: rows.length,
        uniqueTypes: [...new Set(rows.map(row => row.type))]
      });
    } catch (error) {
      this.addResult(name, false, { error: error.message });
    }
  }

  async validateObsidian(dirPath) {
    try {
      const files = (await fs.promises.readdir(dirPath)).filter(file => file.endsWith('.md'));
      assert(files.includes('index.md') && files.length > 1, 'Expected an index and entity notes');
      const names = new Set(files.map(file => file.slice(0, -3)));
      const validations = await Promise.all(files.map(async file => {
        const content = await fs.promises.readFile(path.join(dirPath, file), 'utf8');
        const sections = [...content.matchAll(/^## (.+)$/gm)].map(match => match[1]);
        const links = [...content.matchAll(/\[\[([^\]|]+)(?:\|[^\]]*)?\]\]/g)].map(match => match[1]);
        assert(/^# .+/m.test(content), `Missing title in ${file}`);
        assert(links.every(name => names.has(name)), `Broken note link in ${file}`);
        if (file === 'index.md') {
          assert(sections.includes('Entities'), 'Missing index entity list');
          const listed = new Set(links);
          for (const name of names) assert(name === 'index' || listed.has(name), `Unlisted note ${name}`);
        } else {
          assert(content.startsWith('---\n') && /^id: .+/m.test(content) && /^type: .+/m.test(content),
            `Missing frontmatter in ${file}`);
          for (const heading of ['Metadata', 'Attributes', 'Relationships']) {
            assert(sections.includes(heading), `Missing ${heading} in ${file}`);
          }
        }
        return {
          file, valid: true, sections, linkCount: links.length,
          hasVectorData: content.includes('**vector**:'),
          hasLLMInsights: content.includes('**llm_insights**:')
        };
      }));
      this.addResult('Obsidian Validation', true, {
        fileCount: files.length, validations, allValid: true,
        averageLinkCount: validations.reduce((sum, item) => sum + item.linkCount, 0) / files.length
      });
    } catch (error) {
      this.addResult('Obsidian Validation', false, { error: error.message, allValid: false });
    }
  }

  async validateHTML(filePath) {
    try {
      const content = await fs.promises.readFile(filePath, 'utf8');
      
      // Basic structure validation
      assert(content.includes('<!DOCTYPE html>'), 'Should be HTML5');
      assert(content.includes('<title>'), 'Should have title');

      
      // Style validation
      const hasStyles = content.includes('<style>');
      const styleContent = content.match(/<style>(.*?)<\/style>/s)?.[1] || '';
      
      // Content validation
      const entityCount = (content.match(/<div class="entity">/g) || []).length;
      const vectorVizCount = (content.match(/<div class="vector-viz">/g) || []).length;
      const llmInsightCount = (content.match(/<div class="llm-insight">/g) || []).length;

      assert(entityCount && vectorVizCount && llmInsightCount, 'Missing entity, vector or insight sections');
      this.addResult('HTML Validation', true, {
        size: content.length,
        hasStyles,
        styleRules: styleContent.split('}').length - 1,
        entityCount,
        vectorVizCount,
        llmInsightCount,
        hasResponsiveDesign: styleContent.includes('@media')
      });
    } catch (error) {
      this.addResult('HTML Validation', false, {
        error: error.message
      });
    }
  }

  async validateTimeline(filePath) {
    try {
      const content = await fs.promises.readFile(filePath, 'utf8');
      const data = JSON.parse(content);
      
      // Structure validation
      assert(Array.isArray(data.events) && data.events.length, 'Should have timeline events');
      assert(data.metadata, 'Should have timeline metadata');
      assert(data.metadata.start_date, 'Should have start date');
      assert(data.metadata.end_date, 'Should have end date');
      
      // Event validation
      for (const event of data.events) {
        assert(event.timeframe, 'Event should have timeframe');
        assert(Array.isArray(event.key_developments), 'Event should have key developments');
        assert(typeof event.impact_score === 'number', 'Event should have impact score');
        assert(event.impact_score >= 0 && event.impact_score <= 1, 'Impact score should be between 0 and 1');
      }
      
      // Timeline analysis
      const timeframes = data.events.map(e => e.timeframe);
      const impactScores = data.events.map(e => e.impact_score);
      const developmentCounts = data.events.map(e => e.key_developments.length);

      this.addResult('Timeline Validation', true, {
        eventCount: data.events.length,
        timeRange: `${data.metadata.start_date} to ${data.metadata.end_date}`,
        timeframes,
        averageImpact: impactScores.reduce((a, b) => a + b, 0) / impactScores.length,
        maxImpact: Math.max(...impactScores),
        averageDevelopments: developmentCounts.reduce((a, b) => a + b, 0) / developmentCounts.length
      });
    } catch (error) {
      this.addResult('Timeline Validation', false, {
        error: error.message
      });
    }
  }

  generateReport() {
    return {
      summary: {
        total: this.results.total,
        passed: this.results.passed,
        failed: this.results.failed,
        successRate: `${((this.results.passed / (this.results.total || 1)) * 100).toFixed(2)}%`
      },
      tests: this.results.tests
    };
  }
}

module.exports = OutputValidator; 