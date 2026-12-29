/**
 * Allocate one flat, portable basename per entity. Use the same allocation
 * for pages and links, including when a cleaned name is already taken.
 */
function entityFileStems(entities) {
  // Fold compatibility forms (including superscript device numbers) for
  // comparisons only. Keep the original spelling for ordinary filenames.
  const keyFor = value => value.normalize('NFKC').toUpperCase().toLowerCase();
  const stems = new Map();
  const used = new Set(['index']);
  const nextSuffix = new Map();
  for (const { id } of entities.values()) {
    let base = String(id).normalize('NFC')
      .replace(/[^\p{L}\p{N}_. -]+/gu, '-').replace(/^[. ]+|[. ]+$/g, '').replace(/\.{2,}/g, '-');
    if (!base || Buffer.byteLength(base.normalize('NFD')) > 220) base = 'entity';
    if (/^(?:con|prn|aux|nul|com[1-9]|lpt[1-9]) *(?:\.|$)/.test(keyFor(base))) base = '_' + base;
    const key = keyFor(base);
    let stem = base;
    let suffix = nextSuffix.get(key) || 2;
    while (used.has(keyFor(stem))) stem = `${base}-${suffix++}`;
    nextSuffix.set(key, suffix);
    used.add(keyFor(stem));
    stems.set(id, stem);
  }
  return stems;
}

function entityPageHref(stems, id) {
  return `${encodeURIComponent(stems.get(id))}.html`;
}

module.exports = { entityFileStems, entityPageHref };
