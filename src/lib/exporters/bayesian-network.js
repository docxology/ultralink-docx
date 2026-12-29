const { escapeXML } = require('../utils');

// Budget across an entire export, counting each serialized copy of a table.
// Priors and compact single rows cost only linear space in the graph.
const MAX_EXPANDED_ROWS = 65536;

const SYSTEM_DEPENDENCIES = new Map([
  ['Car', {
    engine_system: ['fuel_injection', 'engine_block', 'cooling_system'],
    electrical_system: ['battery', 'alternator'],
    hvac_system: ['electrical_system'],
    airbag_system: ['electrical_system'],
    brake_system: ['electrical_system']
  }],
  ['ResearchTeam', {
    project_success: ['researcher_productivity', 'team_collaboration', 'resource_availability'],
    publication_output: ['researcher_productivity', 'project_success']
  }],
  ['DesertEcosystem', {
    biodiversity: ['temperature', 'rainfall', 'soil_quality'],
    vegetation_cover: ['rainfall', 'soil_quality']
  }],
  ['ActiveInferenceLab', {
    model_performance: ['data_quality', 'computational_resources'],
    experiment_success: ['model_performance', 'data_quality'],
    algorithm_convergence: ['computational_resources', 'model_performance']
  }],
  ['USAHistory', {
    economic_growth: ['political_stability', 'technological_advancement'],
    social_change: ['economic_growth', 'political_stability'],
    international_relations: ['political_stability', 'economic_growth']
  }],
  ['NeurofeedbackResearch', {
    feedback_accuracy: ['brain_activity', 'signal_quality'],
    patient_progress: ['feedback_accuracy', 'treatment_adherence']
  }],
  ['HumanAnatomy', {
    system_health: ['organ_function', 'cellular_activity'],
    tissue_integrity: ['cellular_activity', 'metabolic_rate'],
    organ_function: ['cellular_activity', 'metabolic_rate']
  }]
]);

// The graph owns the live Maps. Older standalone exporters accepted a plain store.
function records(graph, key) {
  const map = graph[key];
  return map instanceof Map ? Array.from(map.values()) : Object.values(graph.store?.[key] || {});
}

function xmlText(value) {
  const text = String(value);
  // XML 1.0 forbids these code points even in character references. Refuse
  // malformed input rather than merging distinct names by removing characters.
  if (/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uD800-\uDFFF\uFFFE\uFFFF]/u.test(text)) {
    throw new TypeError('XMLBIF names and descriptions require XML 1.0 characters');
  }
  return escapeXML(text).replace(/\r/g, '&#13;');
}

class BayesianNetworkExporter {
  constructor(ultralink) {
    this.ultralink = ultralink;
  }

  /**
   * Generate a Bayesian network representation of the system
   * @param {Object} options - Export options
   * @param {string} options.outputFormat - Output format ('json' or 'bif')
   * @param {string} options.systemName - System name
   * @returns {string|Object} The Bayesian network representation
   */
  export(options = {}) {
    const { outputFormat = 'json', systemName } = options;
    const entities = records(this.ultralink, 'entities');
    const links = records(this.ultralink, 'relationships');
    const systemType = systemName || this._determineSystemType(entities, links);

    // A graph ID may already be represented by a system variable.
    const systemVariables = this._generateSystemVariables(systemType);
    const systemIds = new Set(systemVariables.map(variable => variable.name));
    const entityVariables = this._generateEntityVariables(entities.filter(entity => !systemIds.has(entity.id)));
    const variables = [...systemVariables, ...entityVariables];
    const relationships = this._generateRelationships(systemType, variables, links, outputFormat);

    if (outputFormat === 'json') {
      return {
        metadata: {
          type: systemType,
          timestamp: new Date().toISOString()
        },
        nodes: variables.map(v => ({
          id: v.name,
          type: v.type,
          outcomes: v.outcomes,
          comment: v.comment
        })),
        edges: relationships.flatMap(({ for: target, given, row, rows, constant }) => {
          if (!given.length) return [];
          const rounded = row.map(p => Number(p.toFixed(5)));
          const probabilities = Array.from({ length: rows }, () => rounded.slice());
          return given.map(source => ({
            source, target, probabilities, ...(constant && { constant: true })
          }));
        })
      };
    } else if (outputFormat === 'bif') {
      return this._generateBIF(systemType, variables, relationships);
    } else {
      throw new Error(`Unsupported output format: ${outputFormat}`);
    }
  }

  _determineSystemType(entities, relationships) {
    if (entities.length === 0) return 'Generic';

    // First try to get the system type from the first entity's type
    const firstEntity = entities[0];
    if (firstEntity && firstEntity.type) {
      const systemType = String(firstEntity.type).split('/')[0];
      if (SYSTEM_DEPENDENCIES.has(systemType)) {
        return systemType;
      }
    }

    // Try to determine from entity types and IDs
    const types = entities.map(e => String(e.type || '').toLowerCase());
    const ids = entities.map(e => String(e.id).toLowerCase());
    const allText = [...types, ...ids].join(' ');

    // Try to determine from relationships
    const relTypes = relationships.map(r => String(r.type || '').toLowerCase());
    const relText = relTypes.join(' ');

    // Check for specific system types
    if (allText.includes('researcher') || allText.includes('research') || allText.includes('team') ||
        relText.includes('collaborates') || relText.includes('researches')) {
      return 'ResearchTeam';
    }

    if (allText.includes('ecosystem') || allText.includes('desert') || allText.includes('species') ||
        relText.includes('lives_in') || relText.includes('feeds_on')) {
      return 'DesertEcosystem';
    }

    if (allText.includes('inference') || allText.includes('lab') || allText.includes('experiment') ||
        relText.includes('experiments') || relText.includes('analyzes')) {
      return 'ActiveInferenceLab';
    }

    if (allText.includes('history') || allText.includes('usa') || allText.includes('historical') ||
        relText.includes('precedes') || relText.includes('influences')) {
      return 'USAHistory';
    }

    if (allText.includes('neurofeedback') || allText.includes('brain') || allText.includes('patient') ||
        relText.includes('monitors') || relText.includes('treats')) {
      return 'NeurofeedbackResearch';
    }

    if (allText.includes('anatomy') || allText.includes('organ') || allText.includes('tissue') ||
        relText.includes('connects') || relText.includes('functions')) {
      return 'HumanAnatomy';
    }

    if (allText.includes('car') || allText.includes('engine') || allText.includes('vehicle') ||
        relText.includes('powers') || relText.includes('drives')) {
      return 'Car';
    }

    // If no specific system type is found, try to determine from the first entity's type
    if (firstEntity && firstEntity.type) {
      const baseType = String(firstEntity.type).split('/')[0];
      if (baseType && baseType !== 'entity') {
        return baseType;
      }
    }

    return 'Generic';
  }

  _generateSystemVariables(systemType) {
    const variables = [];
    
    // Common variables for all systems
    variables.push({
      name: 'system_state',
      type: 'state',
      outcomes: ['good', 'fair', 'poor'],
      comment: 'Overall system state'
    });
    
    // System-specific variables
    switch (systemType) {
      case 'Car':
        variables.push(
          {
            name: 'engine_system',
            type: 'condition',
            outcomes: ['normal', 'warning', 'critical'],
            comment: 'Engine system status'
          },
          {
            name: 'electrical_system',
            type: 'condition',
            outcomes: ['normal', 'warning', 'critical'],
            comment: 'Electrical system status'
          },
          {
            name: 'hvac_system',
            type: 'condition',
            outcomes: ['normal', 'warning', 'critical'],
            comment: 'HVAC system status'
          }
        );
        break;
        
      case 'ResearchTeam':
        variables.push(
          {
            name: 'researcher_productivity',
            type: 'performance',
            outcomes: ['high', 'medium', 'low'],
            comment: 'Individual researcher productivity'
          },
          {
            name: 'project_success',
            type: 'performance',
            outcomes: ['high', 'medium', 'low'],
            comment: 'Project success rate'
          },
          {
            name: 'team_collaboration',
            type: 'performance',
            outcomes: ['high', 'medium', 'low'],
            comment: 'Team collaboration effectiveness'
          }
        );
        break;
        
      case 'DesertEcosystem':
        variables.push(
          {
            name: 'temperature',
            type: 'condition',
            outcomes: ['normal', 'high', 'extreme'],
            comment: 'Desert temperature conditions'
          },
          {
            name: 'rainfall',
            type: 'condition',
            outcomes: ['adequate', 'low', 'drought'],
            comment: 'Rainfall levels'
          },
          {
            name: 'soil_quality',
            type: 'condition',
            outcomes: ['good', 'fair', 'poor'],
            comment: 'Soil quality status'
          }
        );
        break;
        
      case 'ActiveInferenceLab':
        variables.push(
          {
            name: 'experiment_success',
            type: 'performance',
            outcomes: ['high', 'medium', 'low'],
            comment: 'Experiment success rate'
          },
          {
            name: 'model_accuracy',
            type: 'performance',
            outcomes: ['high', 'medium', 'low'],
            comment: 'Model prediction accuracy'
          },
          {
            name: 'data_quality',
            type: 'condition',
            outcomes: ['good', 'fair', 'poor'],
            comment: 'Quality of collected data'
          }
        );
        break;
        
      case 'USAHistory':
        variables.push(
          {
            name: 'political_climate',
            type: 'state',
            outcomes: ['stable', 'tense', 'volatile'],
            comment: 'Political climate state'
          },
          {
            name: 'economic_conditions',
            type: 'state',
            outcomes: ['growth', 'stable', 'recession'],
            comment: 'Economic conditions'
          },
          {
            name: 'social_change',
            type: 'state',
            outcomes: ['progressive', 'moderate', 'conservative'],
            comment: 'Social change dynamics'
          }
        );
        break;
        
      case 'NeurofeedbackResearch':
        variables.push(
          {
            name: 'brain_activity',
            type: 'condition',
            outcomes: ['normal', 'elevated', 'suppressed'],
            comment: 'Brain activity patterns'
          },
          {
            name: 'feedback_effectiveness',
            type: 'performance',
            outcomes: ['high', 'medium', 'low'],
            comment: 'Neurofeedback effectiveness'
          },
          {
            name: 'patient_progress',
            type: 'performance',
            outcomes: ['good', 'moderate', 'limited'],
            comment: 'Patient progress status'
          }
        );
        break;
        
      case 'HumanAnatomy':
        variables.push(
          {
            name: 'organ_function',
            type: 'condition',
            outcomes: ['normal', 'impaired', 'critical'],
            comment: 'Organ functionality'
          },
          {
            name: 'system_health',
            type: 'condition',
            outcomes: ['healthy', 'stressed', 'failing'],
            comment: 'Overall system health'
          },
          {
            name: 'tissue_condition',
            type: 'condition',
            outcomes: ['normal', 'inflamed', 'damaged'],
            comment: 'Tissue condition status'
          }
        );
        break;
    }
    
    return variables;
  }

  _generateEntityVariables(entities) {
    return entities.map(entity => ({
      name: entity.id,
      type: 'discrete',
      outcomes: ['true', 'false'],
      comment: `State of entity ${entity.id}`
    }));
  }

  _generateRelationships(systemType, variables, links, outputFormat) {
    const byName = new Map(variables.map(variable => [variable.name, variable]));
    const parents = new Map();
    function addParent(child, parent) {
      if (!byName.has(child) || !byName.has(parent)) return;
      if (!parents.has(child)) parents.set(child, new Set());
      parents.get(child).add(byName.get(parent));
    }

    const dependencies = SYSTEM_DEPENDENCIES.get(systemType) || {};
    for (const [child, names] of Object.entries(dependencies)) {
      for (const name of names) addParent(child, name);
    }
    for (const { source, target } of links) addParent(target, source);

    // XMLBIF emits one table per child. JSON.stringify writes the same table
    // once per incoming edge, even though the edges share an array in memory.
    let remaining = MAX_EXPANDED_ROWS;
    return variables.map(variable => {
      const related = Array.from(parents.get(variable.name) || []);
      const given = related.map(parent => parent.name);
      const row = this._generateBaseProbabilities(variable);
      const copies = outputFormat === 'bif' ? 1 : given.length;
      let rows = 1;
      for (const parent of related) {
        rows *= parent.outcomes.length;
        if (rows * copies > remaining) {
          if (outputFormat === 'bif') {
            throw new RangeError(`BIF conditional tables exceed ${MAX_EXPANDED_ROWS} rows at ${variable.name}`);
          }
          // Each combination uses the same illustrative distribution.
          return { for: variable.name, given, row, rows: 1, constant: true };
        }
      }
      if (given.length) remaining -= rows * copies;
      return { for: variable.name, given, row, rows };
    });
  }

  _generateBaseProbabilities(variable) {
    // Generate base probabilities based on variable type
    const type = variable.type || 'default';
    let probabilities;
    
    switch (type.toLowerCase()) {
      case 'state':
        probabilities = [0.7, 0.2, 0.1]; // good, fair, poor
        break;
      case 'performance':
        probabilities = [0.6, 0.3, 0.1]; // high, medium, low
        break;
      case 'condition':
        probabilities = [0.8, 0.15, 0.05]; // normal, warning, critical
        break;
      case 'binary':
        probabilities = [0.9, 0.1]; // true, false
        break;
      default:
        // The graph supplies dependencies but no fitted probabilities.
        // Uniform weights keep the same graph reproducible in Full Blob.
        probabilities = Array(variable.outcomes.length).fill(1);
    }
    
    // Normalize probabilities to sum to 1
    const sum = probabilities.reduce((a, b) => a + b, 0);
    return probabilities.map(p => p / sum);
  }

  _generateBIF(systemName, variables, relationships) {
    // Generate BIF XML format
    const lines = [
      '<?xml version="1.0"?>',
      '<BIF VERSION="0.3">',
      '<NETWORK>',
      `<NAME>${xmlText(systemName)}</NAME>`,
      `<PROPERTY>description = Bayesian Network representing ${xmlText(systemName)} system components and their dependencies</PROPERTY>`,
      '',
      '<!-- Variables -->',
    ];
    
    // Add variables
    variables.forEach(variable => {
      lines.push(this._formatVariable(variable));
    });
    
    lines.push('');
    lines.push('<!-- Probability Distributions -->');
    
    // Add probability distributions
    relationships.forEach(relationship => {
      lines.push(this._formatDefinition(relationship));
    });
    
    lines.push('</NETWORK>');
    lines.push('</BIF>');
    
    return lines.join('\n');
  }

  _formatVariable(variable) {
    return `<VARIABLE TYPE="nature">
    <NAME>${xmlText(variable.name)}</NAME>
${variable.outcomes.map(outcome => `    <OUTCOME>${xmlText(outcome)}</OUTCOME>`).join('\n')}
    <PROPERTY>description = ${xmlText(variable.comment)}</PROPERTY>
</VARIABLE>`;
  }

  _formatDefinition(relationship) {
    const lines = [
      '<DEFINITION>',
      `    <FOR>${xmlText(relationship.for)}</FOR>`
    ];
    
    // Add given variables if any
    if (relationship.given && relationship.given.length > 0) {
      relationship.given.forEach(given => {
        lines.push(`    <GIVEN>${xmlText(given)}</GIVEN>`);
      });
    }
    
    const row = relationship.row.map(p => p.toFixed(5)).join(' ');
    lines.push(`    <TABLE>${Array(relationship.rows).fill(row).join(' ')}</TABLE>`);

    lines.push('</DEFINITION>');
    return lines.join('\n');
  }
}

module.exports = BayesianNetworkExporter; 