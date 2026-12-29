const path = require('node:path');
const { withNativeRenderer } = require('../utils/native-example-renderer');

test.each([
  ['basic-usage.js', ['# Alan Turing', '[[Cambridge]]', '# Social Post', '### mention', 'studied_at']],
  ['database-export.js', ['Pioneered', 'Alan Turing', 'Computing Machine', 'Mathematician']],
  ['integrity-checking.js', ['Link target does not exist', 'Oxford', 'Integrity Check Result: PASSED']]
])('%s runs from a clean working directory', async (file, expected) => {
  await withNativeRenderer(async (_, runNode) => {
    const { stdout } = await runNode(path.join(__dirname, '../../examples', file));
    for (const text of expected) expect(stdout).toContain(text);
    expect(stdout).not.toMatch(/^undefined$/m);
    if (file === 'integrity-checking.js') {
      expect(stdout.trim()).toMatch(/PASSED\n0 errors, 0 warnings$/);
    }
  });
});
