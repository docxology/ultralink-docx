/**
 * KIF Exporter
 * 
 * Export UltraLink data to Knowledge Interchange Format (KIF).
 */

/**
 * Converts knowledge base to KIF format
 * @param {Object} ultralink - The UltraLink instance
 * @param {Object} options - Export options
 * @param {boolean} options.includeMeta - Whether to include meta-knowledge (default: true)
 * @param {boolean} options.includeFunctions - Whether to include function definitions (default: true)
 * @param {boolean} options.includeRules - Whether to include rule definitions (default: true)
 * @returns {string} KIF string
 */
function toKIF(ultralink, options = {}) {
  const {
    includeMeta = true,
    includeFunctions = true,
    includeRules = true
  } = options;
  
  const timestamp = new Date().toISOString();
  let kif = `;; UltraLink Knowledge Interchange Format (KIF) Export\n`;
  kif += `;; Generated: ${timestamp}\n`;
  
  // Add meta-knowledge
  if (includeMeta) {
    kif += `\n;; Meta-knowledge\n`;
    kif += `(= (creationDate UltraLinkExport) "${timestamp}")\n`;
    kif += `(= (entityCount UltraLinkExport) ${ultralink.entities.size})\n`;
    kif += `(= (relationshipCount UltraLinkExport) ${ultralink.relationships.size})\n`;
  }
  
  // Add function definitions
  if (includeFunctions) {
    kif += `\n;; Functions\n`;
    kif += `(deffunction relationshipCount (?x) (length ?kb.relationships))\n`;
  }
  
  // Add rule definitions
  if (includeRules) {
    kif += `\n;; Rules\n`;
    
    // Example rule for inferring attributes based on entity type
    kif += `(defrule entity-attributes-rule\n`;
    kif += `    "A rule to infer additional attributes for entities based on their type"\n`;
    kif += `    (instance ?entity ?type)\n`;
    kif += `    =>\n`;
    kif += `    (if (eq ?type Person)\n`;
    kif += `        then (assert (isAgent ?entity true))))\n`;
    
    // Example rule for adaptation relationships
    kif += `\n(forall (?x ?y)\n`;
    kif += `    (=> (and (adapts_to ?x ?y) (> (efficiency-adapts_to ?x ?y) 0.8))\n`;
    kif += `        (well-adapted ?x ?y)))\n`;
  }
  
  const predicate = createPredicateNamer();

  // Add entities and their attributes
  kif += `\n;; Entities and their attributes\n`;
  for (const entity of ultralink.entities.values()) {
    const id = formatTerm(entity.id);
    const type = entity.type.charAt(0).toUpperCase() + entity.type.slice(1);
    kif += `(instance ${id} ${formatTerm(type)})\n`;
    kif += attributeFacts(entity.attributes, id, predicate);
    kif += '\n';
  }

  kif += `;; Relationships\n`;
  for (const rel of ultralink.relationships.values()) {
    const endpoints = `${formatTerm(rel.source)} ${formatTerm(rel.target)}`;
    kif += `(${predicate('rel', rel.type)} ${endpoints})\n`;
    kif += attributeFacts(rel.attributes, endpoints, predicate, rel.type);
    kif += '\n';
  }

  return kif;
}

// Use a conservative set of bare KIF words. Operator and quantifier names
// have syntax of their own, even when they look like ordinary identifiers.
const RESERVED = new Set([
  'not', 'and', 'or', 'xor', 'implies', 'iff', 'forall', 'exists', 'if', 'then', 'else', 'cond',
  'quote', 'unquote', 'listof', 'setof', 'setofall', 'kappa', 'lambda', 'the', 'that',
  'holds', 'value', 'apply', 'equal', 'distinct', 'true', 'false', 'nil',
  'defobject', 'deffunction', 'defrelation', 'deflogical', 'defrule', 'defining-axiom',
  'conservative-axiom', 'assert', 'eq'
]);

function isSymbol(text) {
  return /^[A-Za-z][A-Za-z0-9_-]*$/.test(text) && !RESERVED.has(text.toLowerCase());
}

function formatTerm(value) {
  const text = String(value);
  return isSymbol(text) ? text : JSON.stringify(text);
}

// A predicate must be a symbol. Preserve unambiguous familiar spellings
// and reserve ul- for encoded names. Escape underscores and hyphens too so
// neither a literal escape nor a boundary between key and type can collide.
function createPredicateNamer() {
  const claimed = new Map(['instance', 'creationDate', 'entityCount', 'relationshipCount']
    .map(name => [name, null]));
  function encode(part) {
    return String(part).replace(/[^A-Za-z0-9]/gu, ch => '_' + ch.codePointAt(0).toString(16) + '_');
  }
  return (kind, ...parts) => {
    const name = parts.join('-');
    if (isSymbol(name) && !name.startsWith('ul-')) {
      const identity = JSON.stringify([kind, ...parts]);
      if (!claimed.has(name)) claimed.set(name, identity);
      if (claimed.get(name) === identity) return name;
    }
    return ['ul', kind, ...parts.map(encode)].join('-');
  };
}

function attributeFacts(attributes, subjects, predicate, relationshipType) {
  let facts = '';
  for (const [key, value] of Object.entries(attributes || {})) {
    if (key === 'type' || value === undefined) continue;
    const text = typeof value === 'object' ? JSON.stringify(value) : value;
    if (text === undefined) continue;
    const atom = JSON.stringify(text);
    if (atom === undefined) throw new TypeError(`Unsupported KIF attribute: ${key}`);
    const name = relationshipType === undefined
      ? predicate('attr', key)
      : predicate('edge', key, relationshipType);
    facts += `(${name} ${subjects} ${atom})\n`;
  }
  return facts;
}

module.exports = { toKIF };
