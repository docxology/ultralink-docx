/**
 * Relationship HTML utility
 * 
 * This module provides utility functions for rendering relationships as HTML.
 */

const { escapeXML } = require('../../utils');
const { entityFileStems, entityPageHref } = require('./entity-files');

/**
 * Generate HTML for entity relationships
 * @param {Object} graph - UltraLink graph (or bind it as the receiver)
 * @param {string} entityId - Entity ID to generate relationships for
 * @returns {string} HTML representation of relationships
 */
function generateRelationshipHTML(graph, entityId) {
  if (arguments.length === 1) {
    entityId = graph;
    graph = this;
  }
  // Get outgoing and incoming relationships for the entity
  const stems = entityFileStems(graph.entities);
  const relationships = Array.from(graph.relationships.values());
  const outgoing = relationships.filter(rel => rel && rel.source === entityId);
  const incoming = relationships.filter(rel => rel && rel.target === entityId);
  
  let html = '';
  
  // Generate outgoing relationships HTML
  if (outgoing.length > 0) {
    html += '<h3>Outgoing Relationships</h3>\n';
    html += '<ul class="relationship-list">\n';
    
    for (const rel of outgoing) {
      const targetEntity = graph.entities.get(rel.target);
      const targetName = targetEntity ? 
        (targetEntity.attributes && (targetEntity.attributes.name || targetEntity.attributes.title) || rel.target) : 
        rel.target;
      
      html += '<li class="relationship-item">';
      html += `<a href="${entityPageHref(stems, rel.target)}">${escapeXML(targetName)}</a> <strong>${escapeXML(rel.type)}</strong>`;
      
      // Add relationship attributes if present
      if (rel.attributes && Object.keys(rel.attributes).length > 0) {
        html += '<div class="relationship-attributes">';
        for (const [key, value] of Object.entries(rel.attributes)) {
          html += `<small><strong>${escapeXML(key)}:</strong> ${escapeXML(value)}</small> `;
        }
        html += '</div>';
      }
      
      html += '</li>';
    }
    
    html += '</ul>';
  }
  
  // Generate incoming relationships HTML
  if (incoming.length > 0) {
    html += '<h3>Incoming Relationships</h3>\n';
    html += '<ul class="relationship-list">\n';
    
    for (const rel of incoming) {
      const sourceEntity = graph.entities.get(rel.source);
      const sourceName = sourceEntity ? 
        (sourceEntity.attributes && (sourceEntity.attributes.name || sourceEntity.attributes.title) || rel.source) : 
        rel.source;
      
      html += '<li class="relationship-item">';
      html += `<a href="${entityPageHref(stems, rel.source)}">${escapeXML(sourceName)}</a> <strong>${escapeXML(rel.type)}</strong> →`;
      
      // Add relationship attributes if present
      if (rel.attributes && Object.keys(rel.attributes).length > 0) {
        html += '<div class="relationship-attributes">';
        for (const [key, value] of Object.entries(rel.attributes)) {
          html += `<small><strong>${escapeXML(key)}:</strong> ${escapeXML(value)}</small> `;
        }
        html += '</div>';
      }
      
      html += '</li>';
    }
    
    html += '</ul>';
  }
  
  return html;
}

module.exports = {
  generateRelationshipHTML
}; 