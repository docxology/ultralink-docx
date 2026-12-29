const path = require('path');
const { validateRenderers: validate } = require('../src/research-team/renderer-validation');

function validateRenderers() {
  return validate(path.join(__dirname, '..'));
}

if (require.main === module) {
  validateRenderers().then(report => {
    if (report.summary.failed) process.exitCode = 1;
  }).catch(error => {
    console.error('Error during validation:', error);
    process.exitCode = 1;
  });
}

module.exports = { validateRenderers };
