const { JSDOM } = require('jsdom');
const { safeLoad } = require('js-yaml');
const { UltraLink, Exporters } = require('../../src');

test('HTML keeps labels, attribute names, values and relationships as text', () => {
  const graph = new UltraLink();
  const first = '<draft> "a" & b';
  const label = 'Review <draft> & notes';
  graph.addEntity(first, 'type <draft>', { name: label, 'key <draft>': 'value <draft>' });
  graph.addEntity('second', 'constructor', { name: 'Other <draft>' });
  graph.addLink(first, 'second', 'reads <draft>', { 'edge <draft>': 'text <draft>' });
  const files = graph.toHTMLWebsite({ title: label, description: label });
  const index = new JSDOM(files['index.html']);
  const item = index.window.document.querySelector('.entity-item');
  expect(item.dataset.entityId).toBe(first);
  expect(index.window.document.title).toBe(label);
  expect(index.window.document.querySelector('draft')).toBeNull();
  const detailName = decodeURIComponent(item.querySelector('a').getAttribute('href'));
  const detail = new JSDOM(files[detailName]);
  const incoming = new JSDOM(files['second.html']);
  try {
    const document = detail.window.document;
    expect(document.querySelector('h1').textContent).toBe(label);
    for (const text of [first, 'type <draft>', 'key <draft>', 'value <draft>', 'edge <draft>',
      'text <draft>', 'Other <draft>', 'reads <draft>']) {
      expect(document.body.textContent).toContain(text);
    }
    expect(document.querySelector('draft')).toBeNull();
    expect(incoming.window.document.querySelector('draft')).toBeNull();
    const link = incoming.window.document.querySelector('.relationships a');
    expect(decodeURIComponent(link.getAttribute('href'))).toBe(detailName);
    expect(link.textContent).toBe(label);
    const fragment = Exporters.generateRelationshipHTML.call(graph, 'second');
    expect(fragment).toContain('reads &lt;draft&gt;');
    expect(fragment).not.toContain('<draft>');
  } finally {
    index.window.close();
    detail.window.close();
    incoming.window.close();
  }
});

test('flat, case-insensitive page allocation preserves both indexes and original YAML strings', () => {
  const graph = new UltraLink();
  const ids = ['index', 'INDEX', 'index-2', 'index-3', 'group/item', 'group\\item', 'group-item',
    '..', 'NUL', 'COM¹', 'aux .txt', 'Σ', 'ς', 'line\u2028break', 'a: b #c\n"next"', 'true', 'e\u0301', 'é', 'z'.repeat(280)];
  const type = 'notes: "in review" #1';
  for (const id of ids) graph.addEntity(id, type);
  graph.addLink('index', 'group/item', 'refers');
  const notes = graph.toObsidian();
  const pages = graph.toHTMLWebsite();
  expect(notes['index.md']).toContain('# UltraLink Knowledge Base');
  const stems = new Map();
  for (const [file, note] of Object.entries(notes)) {
    if (file === 'index.md') continue;
    expect(file).not.toMatch(/[\\/:<>"?*|#\[\]]|\.\.|^(?:nul|com¹|aux )\./i);
    expect(Buffer.byteLength(file)).toBeLessThanOrEqual(255);
    const id = JSON.parse(note.match(/^id: (.*)$/m)[1]);
    const frontmatter = safeLoad(note.match(/^---\n([\s\S]*?)\n---\n/)[1]);
    expect(frontmatter).toMatchObject({ id, type });
    expect(typeof frontmatter.created).toBe('string');
    expect(typeof frontmatter.modified).toBe('string');
    const stem = file.slice(0, -3);
    stems.set(id, stem);
    expect(notes['index.md']).toContain(`[[${stem}]]`);
    expect(pages[stem + '.html']).toBeDefined();
    expect(pages['index.html']).toContain(`href="${encodeURIComponent(stem)}.html"`);
  }
  expect([...stems.keys()]).toEqual(ids);
  expect(new Set(Object.keys(notes).map(file => file.normalize('NFKC').toUpperCase())).size).toBe(ids.length + 1);
  expect(Object.keys(pages).filter(key => key.endsWith('.html'))).toHaveLength(ids.length + 1);
  const source = stems.get('index');
  const target = stems.get('group/item');
  expect(notes[source + '.md']).toContain(`[[${target}|group/item]]`);
  expect(notes[target + '.md']).toContain(`[[${source}|index]]`);
  expect(pages[source + '.html']).toContain(`href="${target}.html"`);
  expect(pages[target + '.html']).toContain(`href="${source}.html"`);
});
