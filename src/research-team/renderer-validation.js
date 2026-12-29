const fs = require('fs');
const path = require('path');
const { escapeXML } = require('../lib/utils');
const { generateDashboard } = require('./dashboard');
const { createEnhancedResearchTeamDataset } = require('./dataset-llm');
const OutputValidator = require('./output-validator');

async function validateRenderers(root) {
  const outputDir = path.join(root, 'output/research-team');
  const dashboard = path.join(outputDir, 'dashboard');
  const reportDir = path.join(root, 'reports/validation');
  const validator = new OutputValidator(outputDir);
  const errors = [];

  try {
    generateDashboard(createEnhancedResearchTeamDataset(), dashboard, path.join(root, 'scripts/dashboard.js'));
    await validator.validateDashboard(dashboard);
  } catch (error) {
    errors.push(`Dashboard generation: ${error.message}`);
  }

  const details = await validator.validatePipeline();
  for (const test of details.tests) {
    if (!test.passed) errors.push(`${test.name}: ${test.details.error}`);
  }
  if (!details.summary.total) errors.push('No validation checks ran');
  const success = details.summary.failed === 0 && errors.length === 0;
  const report = {
    timestamp: new Date().toISOString(),
    renderers: { html: { success, errors, details } },
    summary: { total: 1, passed: success ? 1 : 0, failed: success ? 0 : 1 }
  };

  fs.mkdirSync(reportDir, { recursive: true });
  const base = path.join(reportDir, `validation-${Date.now()}`);
  fs.writeFileSync(base + '.json', JSON.stringify(report, null, 2));
  fs.writeFileSync(base + '.html', generateHTMLReport(report));
  console.log(`html renderer validation ${success ? 'passed' : 'failed'}`);
  for (const error of errors) console.error(error);
  console.log(`Reports saved to ${base}.json and ${base}.html`);
  return report;
}

/**
 * Generate HTML validation report
 */
function generateHTMLReport(report) {
  return `<!DOCTYPE html>
<html>
<head>
  <title>Renderer Validation Report</title>
  <style>
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      line-height: 1.6;
      max-width: 1200px;
      margin: 0 auto;
      padding: 20px;
    }
    .summary {
      background: #f5f5f5;
      padding: 20px;
      border-radius: 8px;
      margin-bottom: 30px;
    }
    .renderer {
      margin-bottom: 30px;
      padding: 20px;
      border: 1px solid #ddd;
      border-radius: 8px;
    }
    .success { color: #22c55e; }
    .failure { color: #ef4444; }
    .details {
      background: #f8f9fa;
      padding: 15px;
      border-radius: 4px;
      margin-top: 15px;
    }
    pre {
      background: #f1f5f9;
      padding: 10px;
      border-radius: 4px;
      overflow-x: auto;
    }
  </style>
</head>
<body>
  <h1>Renderer Validation Report</h1>
  <p>Generated: ${report.timestamp}</p>

  <div class="summary">
    <h2>Summary</h2>
    <p>Total Renderers: ${report.summary.total}</p>
    <p>Passed: <span class="success">${report.summary.passed}</span></p>
    <p>Failed: <span class="failure">${report.summary.failed}</span></p>
  </div>

  <h2>Renderer Details</h2>
  ${Object.entries(report.renderers).map(([name, validation]) => `
    <div class="renderer">
      <h3>${name} Renderer</h3>
      <p>Status: <span class="${validation.success ? 'success' : 'failure'}">
        ${validation.success ? 'PASSED' : 'FAILED'}
      </span></p>
      ${validation.errors.length > 0 ? `
        <div class="errors">
          <h4>Errors:</h4>
          <ul>
            ${validation.errors.map(error => `<li>${escapeXML(error)}</li>`).join('')}
          </ul>
        </div>
      ` : ''}
      ${validation.details ? `
        <div class="details">
          <h4>Validation Details:</h4>
          <pre>${escapeXML(JSON.stringify(validation.details, null, 2))}</pre>
        </div>
      ` : ''}
    </div>
  `).join('')}
</body>
</html>`;
}

module.exports = { validateRenderers };
