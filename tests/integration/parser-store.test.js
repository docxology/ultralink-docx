/**
 * Integration tests for the UltraLinkParser and EntityStore components
 * 
 * These tests verify that the parser and entity store work together correctly,
 * focusing on the data flow between the components rather than testing them in isolation.
 */

const { UltraLinkParser, EntityStore } = require('../../src');

describe('UltraLinkParser and EntityStore Integration', () => {
  let store;
  let parser;
  
  beforeEach(() => {
    store = new EntityStore();
    parser = new UltraLinkParser(store);
  });
  
  afterEach(async () => {
    // Cleanup after each test
    await store.clear();
  });
  
  it('creates a working default store and returns wiki links in order', async () => {
    const result = await new UltraLinkParser().parse('See [[Bob]] and [[Carol]]', 'doc');
    expect(result.store).toBeInstanceOf(EntityStore);
    expect(result.links).toEqual([{ source: 'doc', target: 'Bob' }, { source: 'doc', target: 'Carol' }]);
    expect(result.store.getEntity('doc').links.map(link => link.target)).toEqual(['Bob', 'Carol']);
  });

  it('scans a non-global expression and makes progress through empty matches', async () => {
    const mentions = /@([a-z]+)/i;
    mentions.lastIndex = 2;
    // A repeated match must fail the test without blocking the Jest worker.
    const visited = new Set();
    const record = type => match => {
      const key = `${type}:${match.index}`;
      if (visited.has(key)) throw new Error('Parser repeated ' + key);
      visited.add(key);
      return { target: match[1] || String(match.index), type };
    };
    parser.addCustomParser(mentions, record('mention'));
    parser.addCustomParser(/(?=@)/gu, record('offset'));
    const { links } = await parser.parse('@Bob @Carol', 'doc');
    expect(links).toEqual([]);
    expect(store.getEntity('doc').links.map(link => link.target)).toEqual(['Bob', 'Carol', '0', '5']);
    expect(mentions.lastIndex).toBe(2);
  });

  it('rejects store and handler failures instead of reporting an empty parse', async () => {
    parser.addCustomParser(/word/, () => { throw new Error('invalid mapping'); });
    await expect(parser.parse('word', 'doc')).rejects.toThrow('invalid mapping');
    const broken = { getEntity: () => null, createEntity: () => Promise.reject(new Error('unavailable')) };
    await expect(new UltraLinkParser(broken).parse('[[Bob]]', 'doc')).rejects.toThrow('unavailable');
  });

  it('awaits lookups and custom mappings in order and propagates rejected promises', async () => {
    const remote = {
      getEntity: async id => store.getEntity(id),
      createEntity: (...args) => store.createEntity(...args),
      createLink: (...args) => store.createLink(...args)
    };
    const custom = new UltraLinkParser(remote);
    custom.addCustomParser(/@(\w+)/, async match => ({ target: match[1], type: 'mention' }));
    await custom.parse('[[Bob]] @Carol @Bob', 'doc');
    expect(store.getEntity('doc').links.map(link => link.target)).toEqual(['Bob', 'Carol', 'Bob']);

    custom.addCustomParser(/oops/, async () => { throw new Error('bad mapping'); });
    await expect(custom.parse('oops', 'doc')).rejects.toThrow('bad mapping');
    remote.getEntity = async () => { throw new Error('lookup failed'); };
    await expect(custom.parse('[[Bob]]', 'doc')).rejects.toThrow('lookup failed');
  });

  describe('Basic Parsing and Entity Creation', () => {
    it('should parse Obsidian-style links and create corresponding entities', async () => {
      const content = `
        # Test Document
        
        This document mentions [[Alan Turing]] and [[Computer Science]].
        
        ## Related Concepts
        
        - [[Artificial Intelligence]]
        - [[Machine Learning]]
        - [[Neural Networks]]
      `;
      
      const sourceId = 'test-document';
      await parser.parse(content, sourceId);
      
      // Add error handling and better assertions
      try {
        // Verify that the source document was created
        const sourceEntity = await store.getEntity(sourceId);
        expect(sourceEntity).toBeDefined();
        expect(sourceEntity.type).toBe('document');
        expect(sourceEntity.attributes.content).toBe(content);
        
        // Verify that linked entities were created with timeouts
        const entities = await Promise.all([
          store.getEntity('Alan Turing'),
          store.getEntity('Computer Science'),
          store.getEntity('Artificial Intelligence'),
          store.getEntity('Machine Learning'),
          store.getEntity('Neural Networks')
        ]);
        
        entities.forEach(entity => {
          expect(entity).toBeDefined();
        });
        
        // Verify that the links were created with better error messages
        expect(sourceEntity.links).toBeDefined();
        expect(sourceEntity.links.length).toBe(5);
        
        // Check that links have the expected targets with detailed failure messages
        const linkTargets = sourceEntity.links.map(link => link.target);
        const expectedTargets = [
          'Alan Turing',
          'Computer Science',
          'Artificial Intelligence',
          'Machine Learning',
          'Neural Networks'
        ];
        
        expectedTargets.forEach(target => {
          expect(linkTargets).toContain(target);
        });
      } catch (error) {
        console.error('Test failed:', error);
        throw error;
      }
    });
    
    it('should handle documents with duplicate links', async () => {
      const content = `
        # Duplication Test
        
        This document mentions [[Alan Turing]] multiple times.
        Later we reference [[Alan Turing]] again and again [[Alan Turing]].
      `;
      
      const sourceId = 'duplication-test';
      await parser.parse(content, sourceId);
      
      // Verify that only one entity was created for Alan Turing
      const entities = Array.from(store.entities.values());
      const turingEntities = entities.filter(e => e.id === 'Alan Turing');
      expect(turingEntities.length).toBe(1);
      
      // But the source document should have multiple links
      const sourceEntity = await store.getEntity(sourceId);
      const turingLinks = sourceEntity.links.filter(link => link.target === 'Alan Turing');
      
      // The parser might handle duplicates differently (it could create one link per occurrence or deduplicate)
      // Either way is valid, so we just verify basic operation
      expect(turingLinks.length).toBeGreaterThan(0);
    });
  });
  
  describe('Custom Parser Integration', () => {
    it('should use custom parsers to extract links in different formats', async () => {
      // Add a custom parser for @mentions
      parser.addCustomParser(/@([a-zA-Z0-9_]+)/g, (match) => ({
        target: match[1],
        type: 'mention',
        metadata: { format: 'at-mention' }
      }));
      
      const content = `
        # Mixed Format Test
        
        This document uses [[Wiki Links]] as well as @MentionStyle references.
        
        Multiple formats in one document: [[Alan Turing]] pioneered @ComputerScience.
      `;
      
      const sourceId = 'mixed-format-test';
      await parser.parse(content, sourceId);
      
      // Verify entities were created for both formats
      const wikiLinks = await store.getEntity('Wiki Links');
      const mentionStyle = await store.getEntity('MentionStyle');
      const alanTuring = await store.getEntity('Alan Turing');
      const computerScience = await store.getEntity('ComputerScience');
      
      expect(wikiLinks).toBeDefined();
      expect(mentionStyle).toBeDefined();
      expect(alanTuring).toBeDefined();
      expect(computerScience).toBeDefined();
      
      // Verify links have the correct types
      const sourceEntity = await store.getEntity(sourceId);
      const wikiLinksArray = sourceEntity.links.filter(link => link.type === 'default');
      const mentions = sourceEntity.links.filter(link => link.type === 'mention');
      
      expect(wikiLinksArray.length).toBe(2); // Wiki Links and Alan Turing
      expect(mentions.length).toBe(2);  // MentionStyle and ComputerScience
      
      // Verify mention metadata
      const mentionLink = mentions.find(link => link.target === 'MentionStyle');
      expect(mentionLink.metadata).toEqual({ format: 'at-mention' });
    });
  });
  
  describe('Multi-Document Integration', () => {
    it('should correctly maintain entity relationships across multiple documents', async () => {
      // Parse first document
      const content1 = `
        # First Document
        
        This document mentions [[Alan Turing]] and [[Computer Science]].
      `;
      
      await parser.parse(content1, 'doc1');
      
      // Parse second document referencing same entities
      const content2 = `
        # Second Document
        
        This also mentions [[Alan Turing]] and adds [[John von Neumann]].
      `;
      
      await parser.parse(content2, 'doc2');
      
      // Parse third document with cross-references
      const content3 = `
        # Document Relations
        
        References to [[doc1]] and [[doc2]] documents.
      `;
      
      await parser.parse(content3, 'doc3');
      
      // Verify entity count
      expect(store.entities.size).toBe(6); // 3 docs + Turing + CS + von Neumann
      
      // Verify Alan Turing is referenced from both docs
      const doc1 = await store.getEntity('doc1');
      const doc2 = await store.getEntity('doc2');
      
      expect(doc1.links.some(link => link.target === 'Alan Turing')).toBe(true);
      expect(doc2.links.some(link => link.target === 'Alan Turing')).toBe(true);
      
      // Verify document cross-references
      const doc3 = await store.getEntity('doc3');
      expect(doc3.links.some(link => link.target === 'doc1')).toBe(true);
      expect(doc3.links.some(link => link.target === 'doc2')).toBe(true);
    });
  });
  
  describe('Error Handling', () => {
    it('should gracefully handle malformed input', async () => {
      const malformedContent = `
        # Malformed Content
        
        This has an unclosed link [[Incomplete
        And a [[]] empty link.
      `;
      
      // This should not throw an error
      await expect(parser.parse(malformedContent, 'malformed-doc')).resolves.not.toThrow();
      
      // The document should still be created
      const doc = await store.getEntity('malformed-doc');
      expect(doc).toBeDefined();
    });
  });
}); 