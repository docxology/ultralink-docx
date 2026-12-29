/**
 * UltraLink Integrity Checking Example
 * 
 * This example demonstrates how to use the integrity checking functionality.
 */

const { EntityStore } = require('../src');
const { IntegrityChecker } = require('../src/integrity/checker');

const store = new EntityStore();
const checker = new IntegrityChecker(store);

// Create some valid entities
store.createEntity('Alan Turing', 'person', {
  name: 'Alan Turing',
  birthDate: 'June 23, 1912',
  nationality: 'British',
  occupation: 'Mathematician'
});

store.createEntity('Cambridge', 'institution', {
  name: 'University of Cambridge',
  location: 'Cambridge, UK',
  founded: 1209
});

store.createEntity('Princeton', 'institution', {
  name: 'Princeton University',
  location: 'Princeton, New Jersey, USA',
  founded: 1746
});

// Create valid relationships
store.createLink('Alan Turing', 'Cambridge', 'studied_at', {
  years: '1931-1934',
  degree: 'Bachelor of Arts in Mathematics'
});

store.createLink('Alan Turing', 'Princeton', 'studied_at', {
  years: '1936-1938',
  degree: 'PhD in Mathematics'
});

console.log(checker.checkAll().getReport());

// A record imported without endpoint validation can have a missing target.
const person = store.getEntity('Alan Turing');
person.addLink('Oxford', 'visited');
const incomplete = checker.checkLinkTargets();
console.log(incomplete.getReport());

// Add the missing record and check the entire store again.
store.createEntity('Oxford', 'place', { name: 'Oxford', country: 'United Kingdom' });
const repaired = checker.checkAll();
console.log(repaired.getReport());
if (!repaired.valid) process.exitCode = 1;
