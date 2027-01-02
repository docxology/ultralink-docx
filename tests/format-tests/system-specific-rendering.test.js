/**
 * System-Specific Rendering Tests
 * 
 * This file contains tests that verify system-specific rendering
 * for all export formats, with special focus on placeholder-based renderers.
 */

const { expect } = require('chai');
const { parseStringPromise } = require('xml2js');
const {
  generatePlaceholderBIF, generatePlaceholderCompressedBlob
} = require('../../examples/render-examples');

const UltraLink = require('../../src/ultralink');
const { createProjectCollaborationDataset } = require('../fixtures/Systems/ProjectCollaboration/project-collaboration');
const { createDesertEcosystemDataset } = require('../fixtures/Systems/DesertEcosystem/desert-ecosystem');
const { createResearchTeamDataset } = require('../fixtures/Systems/ResearchTeam/research-team');

// Import the systems we want to test
const SYSTEMS = {
  ProjectCollaboration: createProjectCollaborationDataset,
  DesertEcosystem: createDesertEcosystemDataset,
  ResearchTeam: createResearchTeamDataset
};

const BAYESIAN_VARIABLES = {
  ProjectCollaboration: ['system_state'],
  DesertEcosystem: ['system_state', 'temperature', 'rainfall', 'soil_quality'],
  ResearchTeam: ['system_state', 'researcher_productivity', 'project_success', 'team_collaboration']
};

describe('System-Specific Rendering', () => {
  // Test placeholder BIF generation
  describe('BIF Placeholder Generation', () => {
    Object.keys(SYSTEMS).forEach(systemName => {
      it(`should generate a named BIF placeholder for ${systemName}`, () => {
        const bif = generatePlaceholderBIF(systemName);
        
        // The BIF should include the system name
        expect(bif).to.include(`<n>${systemName}</n>`);
        
        // ProjectCollaboration uses the generic BIF template.
        if (systemName === 'ProjectCollaboration') {
          expect(bif).to.include('<n>variable_a</n>');
          expect(bif).to.include('<n>variable_e</n>');
        } else if (systemName === 'DesertEcosystem') {
          expect(bif).to.include('<n>temperature</n>');
          expect(bif).to.include('<n>rainfall</n>');
          expect(bif).to.include('<n>species_abundance</n>');
        } else if (systemName === 'ResearchTeam') {
          expect(bif).to.include('<n>team_size</n>');
          expect(bif).to.include('<n>funding_level</n>');
          expect(bif).to.include('<n>publication_impact</n>');
        }
        
        // Should include proper XML structure
        expect(bif).to.include('<?xml version="1.0"?>');
        expect(bif).to.include('<BIF VERSION="0.3">');
        expect(bif).to.include('<NETWORK>');
        expect(bif).to.include('</NETWORK>');
        expect(bif).to.include('</BIF>');
        
        // Should include variable definitions
        expect(bif).to.include('<VARIABLE TYPE="discrete">');
        expect(bif).to.include('<OUTCOME>');
        
        // Should include probability distributions
        expect(bif).to.include('<DEFINITION>');
        expect(bif).to.include('<FOR>');
        expect(bif).to.include('<TABLE>');
      });
    });
  });
  
  // Test compressed blob placeholder generation
  describe('Compressed Blob Placeholder Generation', () => {
    Object.keys(SYSTEMS).forEach(systemName => {
      it(`should generate system-specific compressed blob placeholder for ${systemName}`, () => {
        const blob = generatePlaceholderCompressedBlob(systemName);
        
        // Verify it's a buffer with reasonable size
        expect(Buffer.isBuffer(blob)).to.be.true;
        expect(blob.length).to.be.greaterThan(100);
        
        // Convert starting portion to string to check header
        const headerStr = blob.slice(0, 'ULTRALINK-COMPRESSED-PLACEHOLDER'.length).toString();
        expect(headerStr).to.equal('ULTRALINK-COMPRESSED-PLACEHOLDER');
        
        // Try to extract and parse the JSON data part
        const nullByteIndex = blob.indexOf(0, 'ULTRALINK-COMPRESSED-PLACEHOLDER'.length);
        const secondNullByteIndex = blob.indexOf(0, nullByteIndex + 1);
        const systemNameFromBlob = blob.slice(nullByteIndex + 1, secondNullByteIndex).toString();
        
        // Check if the system name is included
        expect(systemNameFromBlob).to.equal(systemName);
        
        // Parse the JSON part
        try {
          const jsonPart = blob.slice(secondNullByteIndex + 1).toString();
          const parsed = JSON.parse(jsonPart);
          
          // Check the metadata
          expect(parsed.metadata).to.be.an('object');
          expect(parsed.metadata.system).to.equal(systemName);
          
          // Check system-specific template data
          expect(parsed.systemTemplate).to.be.an('object');
          expect(parsed.systemTemplate.entities).to.be.an('array');
          expect(parsed.systemTemplate.relationships).to.be.an('array');
          
          // Check system-specific entities
          if (systemName === 'ProjectCollaboration') {
            const entityIds = parsed.systemTemplate.entities.map(e => e.id);
            expect(entityIds).to.include('emilie');
            expect(entityIds).to.include('sam');
          } else if (systemName === 'DesertEcosystem') {
            const entityIds = parsed.systemTemplate.entities.map(e => e.id);
            expect(entityIds).to.include('saguaro');
            expect(entityIds).to.include('kangaroo-rat');
          } else if (systemName === 'ResearchTeam') {
            const entityIds = parsed.systemTemplate.entities.map(e => e.id);
            expect(entityIds).to.include('alice-chen');
            expect(entityIds).to.include('bob-smith');
          }
        } catch (error) {
          // If JSON parsing fails, the test should fail
          expect.fail(`Failed to parse JSON part: ${error.message}`);
        }
      });
    });
  });
  
  // Test the actual exporter separately from the example placeholders.
  describe('Bayesian Network Exports', () => {
    Object.entries(SYSTEMS).forEach(([systemName, createDatasetFn]) => {
      const variables = BAYESIAN_VARIABLES[systemName];

      it(`should generate valid Bayesian network JSON for ${systemName}`, () => {
        const ultralink = createDatasetFn();
        const jsonOutput = ultralink.toBayesianNetwork({ outputFormat: 'json', systemName });

        expect(jsonOutput).to.be.an('object');
        expect(jsonOutput.metadata).to.include({ type: systemName });
        expect(jsonOutput.nodes).to.be.an('array');
        expect(jsonOutput.nodes.map(node => node.id)).to.include.members(variables);
        expect(jsonOutput.edges).to.be.an('array');
      });

      it(`should generate valid BIF XML for ${systemName}`, async () => {
        const ultralink = createDatasetFn();
        const bifOutput = ultralink.toBayesianNetwork({ outputFormat: 'bif', systemName });

        expect(bifOutput).to.be.a('string').and.include('<?xml version="1.0"?>');
        const { BIF } = await parseStringPromise(bifOutput);
        expect(BIF.$.VERSION).to.equal('0.3');
        const [network] = BIF.NETWORK;
        expect(network.NAME).to.deep.equal([systemName]);
        expect(network.VARIABLE.map(variable => variable.NAME[0])).to.include.members(variables);
        expect(network.DEFINITION.map(definition => definition.FOR[0])).to.include.members(variables);
        for (const variable of network.VARIABLE) {
          expect(variable.$.TYPE).to.equal('nature');
          expect(variable.PROPERTY[0]).to.match(/^description = /);
          expect(variable.OUTCOME).to.be.a('array').that.is.not.empty;
        }
        for (const definition of network.DEFINITION) {
          const probabilities = definition.TABLE[0].trim().split(/\s+/).map(Number);
          expect(probabilities.every(p => Number.isFinite(p) && p >= 0 && p <= 1)).to.be.true;
        }
      });
    });

    it('uses the Generic BIF network when no system is specified for an empty graph', async () => {
      const { BIF } = await parseStringPromise(new UltraLink().toBayesianNetwork({ outputFormat: 'bif' }));
      expect(BIF.NETWORK[0].NAME).to.deep.equal(['Generic']);
    });
  });

  describe('Standard Export Formats', () => {
    Object.entries(SYSTEMS).forEach(([systemName, createDatasetFn]) => {
      it(`should export valid JSON for ${systemName}`, () => {
        const ultralink = createDatasetFn();
        const json = ultralink.toJSON({ asString: false });
        expect(json).to.be.an('object');
        expect(json.entities).to.be.an('array');
        expect(json.relationships).to.be.an('array');
        
        // Check system-specific entities
        const entityIds = json.entities.map(e => e.id);
        if (systemName === 'ProjectCollaboration') {
          expect(entityIds).to.include('emilie');
          expect(entityIds).to.include('sam');
          expect(entityIds).to.include('peter');
        } else if (systemName === 'DesertEcosystem') {
          expect(entityIds).to.include('saguaro');
          expect(entityIds).to.include('kangaroo_rat');
        } else if (systemName === 'ResearchTeam') {
          expect(entityIds).to.include('alice-chen');
          expect(entityIds).to.include('bob-smith');
        }
      });
      
      it(`should export valid GraphML for ${systemName}`, () => {
        const ultralink = createDatasetFn();
        const graphml = ultralink.toGraphML();
        expect(graphml).to.be.a('string');
        expect(graphml).to.include('<?xml version="1.0" encoding="UTF-8"?>');
        expect(graphml).to.include('<graphml');
        expect(graphml).to.include('<graph');
        expect(graphml).to.include('<node id="');
        
        // Check system-specific entities
        if (systemName === 'ProjectCollaboration') {
          expect(graphml).to.include('<node id="emilie"');
          expect(graphml).to.include('<node id="sam"');
        } else if (systemName === 'DesertEcosystem') {
          expect(graphml).to.include('<node id="saguaro"');
          expect(graphml).to.include('<node id="kangaroo_rat"');
        } else if (systemName === 'ResearchTeam') {
          expect(graphml).to.include('<node id="alice-chen"');
          expect(graphml).to.include('<node id="bob-smith"');
        }
      });
      
      it(`should export valid CSV files for ${systemName}`, () => {
        const ultralink = createDatasetFn();
        const csv = ultralink.toCSV();
        expect(csv).to.be.an('object');
        expect(csv.entities).to.be.a('string');
        expect(csv.relationships).to.be.a('string');
        
        // Entities CSV should have a header row and data rows
        const entityLines = csv.entities.trim().split('\n');
        expect(entityLines.length).to.be.greaterThan(1);
        
        // Relationships CSV should have a header row
        const relationshipLines = csv.relationships.trim().split('\n');
        expect(relationshipLines.length).to.be.greaterThan(0);
        
        // Check system-specific data in the CSVs
        if (systemName === 'ProjectCollaboration') {
          expect(csv.entities).to.include('emilie');
          expect(csv.entities).to.include('sam');
        } else if (systemName === 'DesertEcosystem') {
          expect(csv.entities).to.include('saguaro');
          expect(csv.entities).to.include('kangaroo_rat');
        } else if (systemName === 'ResearchTeam') {
          expect(csv.entities).to.include('alice-chen');
          expect(csv.entities).to.include('bob-smith');
        }
      });
      
      it(`should export valid Obsidian files for ${systemName}`, () => {
        const ultralink = createDatasetFn();
        const obsidian = ultralink.toObsidian();
        expect(obsidian).to.be.an('object');
        
        // Check system-specific Obsidian files
        if (systemName === 'ProjectCollaboration') {
          expect(obsidian).to.have.property('emilie.md');
          expect(obsidian).to.have.property('sam.md');
          expect(obsidian['emilie.md']).to.include('# Emilie');
          expect(obsidian['sam.md']).to.include('# Sam');
        } else if (systemName === 'DesertEcosystem') {
          expect(obsidian).to.have.property('saguaro.md');
          expect(obsidian).to.have.property('kangaroo_rat.md');
        } else if (systemName === 'ResearchTeam') {
          expect(obsidian).to.have.property('alice-chen.md');
          expect(obsidian).to.have.property('bob-smith.md');
        }
      });
      
      it(`should export valid KIF for ${systemName}`, () => {
        const ultralink = createDatasetFn();
        const kif = ultralink.toKIF();
        expect(kif).to.be.a('string');
        expect(kif).to.include(';; UltraLink Knowledge Interchange Format (KIF) Export');
        
        // Check system-specific content
        if (systemName === 'ProjectCollaboration') {
          expect(kif).to.include('(instance emilie Person)');
          expect(kif).to.include('(instance sam Person)');
        } else if (systemName === 'DesertEcosystem') {
          expect(kif).to.include('(instance saguaro Plant)');
          expect(kif).to.include('(instance kangaroo_rat Animal)');
        } else if (systemName === 'ResearchTeam') {
          expect(kif).to.include('(instance alice-chen Person)');
          expect(kif).to.include('(instance bob-smith Person)');
        }
      });
      
      it(`should export valid HTML website structure for ${systemName}`, () => {
        const ultralink = createDatasetFn();
        const htmlWebsite = ultralink.toHTMLWebsite({
          title: `${systemName} - UltraLink Knowledge Graph`,
          description: `Interactive exploration of the ${systemName} knowledge graph`
        });
        expect(htmlWebsite).to.be.an('object');
        expect(htmlWebsite).to.have.property('index.html');
        expect(htmlWebsite).to.have.property('styles.css');
        
        // Index should include the system name
        expect(htmlWebsite['index.html']).to.include(systemName);
        
        // Check system-specific pages
        if (systemName === 'ProjectCollaboration') {
          expect(htmlWebsite).to.have.property('emilie.html');
          expect(htmlWebsite).to.have.property('sam.html');
          expect(htmlWebsite['emilie.html']).to.include('Emilie');
        } else if (systemName === 'DesertEcosystem') {
          expect(htmlWebsite).to.have.property('saguaro.html');
          expect(htmlWebsite).to.have.property('kangaroo_rat.html');
          expect(htmlWebsite['saguaro.html']).to.include('Saguaro');
        } else if (systemName === 'ResearchTeam') {
          expect(htmlWebsite).to.have.property('alice-chen.html');
          expect(htmlWebsite).to.have.property('bob-smith.html');
          expect(htmlWebsite['alice-chen.html']).to.include('Alice Chen');
        }
      });
    });
  });
}); 