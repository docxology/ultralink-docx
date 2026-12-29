const fs = require('fs');
const path = require('path');
const { escapeXML } = require('../lib/utils');
const { createEnhancedResearchTeamDataset } = require('./dataset-llm');

// Repo-root-relative output locations (module lives at <root>/src/research-team)
const BASE_OUTPUT_DIR = path.join(__dirname, '../../output/research-team');
const LOGS_DIR = path.join(__dirname, '../../logs/research-team');

function outputSilos(outputDir) {
  return {
    raw: path.join(outputDir, 'raw'),
    graph: path.join(outputDir, 'graph'),
    documents: path.join(outputDir, 'docs'),
    knowledge: path.join(outputDir, 'knowledge'),
    visuals: path.join(outputDir, 'visuals'),
    temporal: path.join(outputDir, 'temporal')
  };
}

function createLogger(logDir) {
  return message => {
    const line = `[${new Date().toISOString()}] ${message}\n`;
    fs.appendFileSync(path.join(logDir, 'pipeline.log'), line);
    console.log(line);
  };
}

// HTML Template for research team visualization
const generateHtml = (data) => `
<!DOCTYPE html>
<html>
<head>
  <title>Research Team Analysis</title>
  <style>
    body { font-family: Arial, sans-serif; margin: 20px; }
    .entity { border: 1px solid #ddd; padding: 15px; margin: 10px 0; border-radius: 5px; }
    .vector-viz { background: #f5f5f5; padding: 10px; }
    .temporal { color: #666; }
    .llm-insight { background: #e1f5fe; padding: 10px; margin: 5px 0; }
  </style>
</head>
<body>
  <h1>Research Team Knowledge Graph</h1>
  ${data.entities.map(entity => `
    <div class="entity">
      <h2>${escapeXML(entity.id)}</h2>
      <p>Type: ${escapeXML(entity.type)}</p>
      ${entity.attributes.vector ? `
        <div class="vector-viz">
          <h3>Vector Embedding</h3>
          <pre>${escapeXML(JSON.stringify(entity.attributes.vector, null, 2))}</pre>
        </div>
      ` : ''}
      ${entity.attributes.llm_insights ? `
        <div class="llm-insight">
          <h3>LLM Insights</h3>
          <pre>${escapeXML(JSON.stringify(entity.attributes.llm_insights, null, 2))}</pre>
        </div>
      ` : ''}
    </div>
  `).join('')}
</body>
</html>`;

// GraphViz DOT template for graph visualization
const generateDot = (ultralink) => `
digraph ResearchTeam {
  rankdir=LR;
  node [shape=box, style=rounded];
  ${Array.from(ultralink.entities.values(), ({ id, type }) =>
    `${JSON.stringify(id)} [label=${JSON.stringify(`${id}\n(${type})`)}];`
  ).join('\n  ')}
  ${Array.from(ultralink.relationships.values(), ({ source, target, type }) =>
    `${JSON.stringify(source)} -> ${JSON.stringify(target)} [label=${JSON.stringify(type)}];`
  ).join('\n  ')}
}`;

async function runPipeline({ outputDir = BASE_OUTPUT_DIR, logDir = LOGS_DIR } = {}) {
  const silos = outputSilos(outputDir);
  for (const dir of [logDir, ...Object.values(silos)]) fs.mkdirSync(dir, { recursive: true });
  const log = createLogger(logDir);
  try {
    log('Starting Research Team Pipeline');
    
    // Create the enhanced dataset
    log('Creating enhanced research team dataset');
    const ultralink = createEnhancedResearchTeamDataset();
    
    // 1. Raw Data Exports
    log('Generating raw data exports');
    
    // JSON Export
    const jsonOutput = ultralink.toJSON({ asString: false });
    fs.writeFileSync(
      path.join(silos.raw, 'research-team.json'),
      JSON.stringify(jsonOutput, null, 2)
    );
    
    // CSV Export
    const csvOutput = ultralink.toCSV();
    for (const filename of ['entities.csv', 'relationships.csv']) {
      fs.writeFileSync(path.join(silos.raw, filename), csvOutput[filename]);
    }

    // 2. Graph Exports
    log('Generating graph exports');
    
    // GraphML Export
    const graphmlOutput = ultralink.toGraphML();
    fs.writeFileSync(
      path.join(silos.graph, 'research-team.graphml'),
      graphmlOutput
    );
    
    // DOT Export for visualization
    const dotOutput = generateDot(ultralink);
    fs.writeFileSync(
      path.join(silos.graph, 'research-team.dot'),
      dotOutput
    );
    
    // 3. Document Exports
    log('Generating document exports');
    
    // HTML Export
    const htmlOutput = generateHtml(jsonOutput);
    fs.writeFileSync(
      path.join(silos.documents, 'research-team.html'),
      htmlOutput
    );
    
    // 4. Knowledge Base Export
    log('Generating knowledge base');
    
    // Obsidian Export
    const obsidianOutput = ultralink.toObsidian();
    const obsidianDir = path.join(silos.knowledge, 'obsidian');
    if (!fs.existsSync(obsidianDir)) {
      fs.mkdirSync(obsidianDir);
    }
    
    for (const [filename, content] of Object.entries(obsidianOutput)) {
      fs.writeFileSync(
        path.join(obsidianDir, filename),
        content
      );
    }
    
    // 5. Temporal Analysis Exports
    log('Generating temporal analysis');
    
    // Timeline Export
    const timeline = {
      events: jsonOutput.metadata.temporal_analysis.knowledge_evolution,
      metadata: {
        start_date: '2021-Q1',
        end_date: '2023-Q4'
      }
    };
    
    fs.writeFileSync(
      path.join(silos.temporal, 'timeline.json'),
      JSON.stringify(timeline, null, 2)
    );
    
    // Generate temporal HTML view
    const timelineHtml = `
    <!DOCTYPE html>
    <html>
    <head>
      <title>Research Evolution Timeline</title>
      <style>
        .timeline { margin: 20px; padding: 20px; }
        .event { border-left: 2px solid #666; padding: 10px; margin: 10px 0; }
      </style>
    </head>
    <body>
      <div class="timeline">
        ${timeline.events.map(event => `
          <div class="event">
            <h3>${escapeXML(event.timeframe)}</h3>
            <p>Impact Score: ${escapeXML(event.impact_score)}</p>
            <ul>
              ${event.key_developments.map(dev => `<li>${escapeXML(dev)}</li>`).join('')}
            </ul>
          </div>
        `).join('')}
      </div>
    </body>
    </html>`;
    
    fs.writeFileSync(
      path.join(silos.temporal, 'timeline.html'),
      timelineHtml
    );
    
    // 6. Generate shell script for creating visualizations
    // This script will use external tools to generate PNG and PDF outputs
    const visualizationScript = `#!/bin/bash
# Generate PNG from DOT
dot -Tpng "${path.join(silos.graph, 'research-team.dot')}" -o "${path.join(silos.visuals, 'research-team-graph.png')}"

# Generate PDF from HTML (requires wkhtmltopdf)
wkhtmltopdf "${path.join(silos.documents, 'research-team.html')}" "${path.join(silos.documents, 'research-team.pdf')}"
wkhtmltopdf "${path.join(silos.temporal, 'timeline.html')}" "${path.join(silos.temporal, 'timeline.pdf')}"

# Generate PNG from HTML (requires wkhtmltoimage)
wkhtmltoimage "${path.join(silos.documents, 'research-team.html')}" "${path.join(silos.visuals, 'research-team.png')}"
wkhtmltoimage "${path.join(silos.temporal, 'timeline.html')}" "${path.join(silos.visuals, 'timeline.png')}"
`;
    
    fs.writeFileSync(
      path.join(outputDir, 'generate-visuals.sh'),
      visualizationScript,
      { mode: 0o755 }
    );
    
    log('Pipeline completed successfully');
    log('To generate visual outputs (PNG, PDF), run the generate-visuals.sh script');
    
  } catch (error) {
    log(`Error in pipeline: ${error.message}`);
    log(error.stack);
    throw error;
  }
}
module.exports = {
  runPipeline,
  generateHtml,
  generateDot,
  OUTPUT_SILOS: outputSilos(BASE_OUTPUT_DIR)
};