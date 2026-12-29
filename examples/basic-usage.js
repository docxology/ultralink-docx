/**
 * UltraLink Basic Usage Example
 * 
 * This example demonstrates the basic functionality of the UltraLink system.
 */

const { UltraLink, UltraLinkParser } = require('../src');

// Create a new UltraLink instance
const ultralink = new UltraLink();

// Create some entities
ultralink.addEntity('Alan Turing', 'person', {
  name: 'Alan Turing',
  birthDate: 'June 23, 1912',
  deathDate: 'June 7, 1954',
  nationality: 'British',
  occupation: 'Mathematician, computer scientist, logician, cryptanalyst',
  bio: 'Alan Mathison Turing OBE FRS was an English mathematician, computer scientist, logician, cryptanalyst, philosopher, and theoretical biologist. Turing was highly influential in the development of theoretical computer science, providing a formalization of the concepts of algorithm and computation with the Turing machine, which can be considered a model of a general-purpose computer. Turing is widely considered to be the father of theoretical computer science and artificial intelligence.'
});

ultralink.addEntity('Cambridge', 'place', {
  name: 'Cambridge',
  location: 'East of England',
  country: 'United Kingdom',
  population: '124,000',
  description: 'Cambridge is a university city and the county town of Cambridgeshire, England, on the River Cam approximately 55 miles (89 km) north of London.'
});

ultralink.addEntity('Computing Machine', 'concept', {
  name: 'Computing Machine',
  field: 'Computer Science',
  definition: 'A device that manipulates data according to a set of instructions.',
  description: 'The concept of a computing machine was formalized by Alan Turing with his theoretical Turing machine, which remains a central object of study in theory of computation.'
});

// Add links between entities
ultralink.addLink('Alan Turing', 'Cambridge', 'studied_at', { years: '1931-1934' });
ultralink.addLink('Alan Turing', 'Computing Machine', 'pioneered');
ultralink.addLink('Computing Machine', 'Alan Turing', 'pioneered_by');

// Parse a text document with Obsidian-style links
const documentContent = `
# The Birth of Computer Science

[[Alan Turing]] is widely regarded as the father of theoretical computer science.
During his time at [[Cambridge]], he developed foundational concepts of computation.
His work on the [[Computing Machine]] laid the groundwork for modern computers.

Other notable figures include [[John von Neumann]] and [[Claude Shannon]].
`;

async function main() {
  const parser = new UltraLinkParser();
  parser.addCustomParser(/@([a-zA-Z0-9_]+)/, match => ({
    target: match[1], type: 'mention', metadata: { format: 'at-mention' }
  }));
  await parser.parse(documentContent, 'The Birth of Computer Science');
  const { store } = await parser.parse('See @AlanTuring and @JohnVonNeumann.', 'Social Post');

  // The parser has its own store. Add missing entities before linking them,
  // keeping the original attributes of people and places already in the graph.
  for (const entity of store.entities.values()) {
    if (!ultralink.getEntity(entity.id)) {
      ultralink.addEntity(entity.id, entity.type, entity.attributes);
    }
  }
  for (const entity of store.entities.values()) {
    for (const link of entity.links) {
      ultralink.addLink(entity.id, link.target, link.type, link.metadata);
    }
  }

  const notes = ultralink.toObsidian();
  for (const file of ['Alan Turing.md', 'Computing Machine.md', 'The Birth of Computer Science.md', 'Social Post.md']) {
    console.log(notes[file]);
  }
  console.log('Study history', ultralink.findRelationships({ type: 'studied_at' }));
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
