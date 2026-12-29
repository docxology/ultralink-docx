/**
 * UltraLink Database Export Example
 * 
 * Insert exported graph rows into an in-memory SQLite database using Node.js 22.13 or later.
 */

const { UltraLink } = require('../src');
const { DatabaseSync } = require('node:sqlite');

// Create a new UltraLink instance
const ultralink = new UltraLink();

// Create some entities
ultralink.addEntity('Alan Turing', 'person', {
  name: 'Alan Turing',
  birthDate: 'June 23, 1912',
  nationality: 'British',
  occupation: 'Mathematician'
});

ultralink.addEntity('John von Neumann', 'person', {
  name: 'John von Neumann',
  birthDate: 'December 28, 1903',
  nationality: 'Hungarian-American',
  occupation: 'Mathematician'
});

ultralink.addEntity('Computing Machine', 'concept', {
  name: 'Computing Machine',
  field: 'Computer Science',
  definition: 'A device that manipulates data according to a set of instructions.'
});

ultralink.addEntity('Princeton', 'place', {
  name: 'Princeton',
  location: 'New Jersey, USA',
  country: 'United States'
});

// Add links between entities
ultralink.addLink('Alan Turing', 'Computing Machine', 'pioneered');
ultralink.addLink('John von Neumann', 'Computing Machine', 'developed', { aspect: 'architecture' });
ultralink.addLink('John von Neumann', 'Princeton', 'worked_at', { years: '1930-1957' });

// Use the graph's object export and bind data as SQL parameters.
const { entities, relationships } = ultralink.toJSON({ asString: false });
const db = new DatabaseSync(':memory:');
try {
  db.exec(`
    CREATE TABLE entities (id TEXT PRIMARY KEY, type TEXT, attributes TEXT);
    CREATE TABLE relationships (
      source TEXT REFERENCES entities(id), target TEXT REFERENCES entities(id),
      type TEXT, attributes TEXT
    );
  `);
  const insertEntity = db.prepare('INSERT INTO entities VALUES (?, ?, ?)');
  for (const { id, type, attributes } of entities) {
    insertEntity.run(id, type, JSON.stringify(attributes));
  }
  const insertLink = db.prepare('INSERT INTO relationships VALUES (?, ?, ?, ?)');
  for (const { source, target, type, attributes } of relationships) {
    insertLink.run(source, target, type, JSON.stringify(attributes));
  }
  const links = db.prepare('SELECT source, target FROM relationships WHERE type = ?');
  console.log('Pioneered', links.all('pioneered'));
  console.log('Person', db.prepare('SELECT * FROM entities WHERE id = ?').get('Alan Turing'));
} finally {
  db.close();
}
