/**
 * UltraLink Exporters
 * 
 * This file serves as the central entry point for all exporters.
 * It imports and re-exports each individual exporter to maintain the
 * same API surface while providing better code organization.
 */

const BayesianNetworkExporter = require('./bayesian-network');
const RxInferExporter = require('./rxinfer');
const { generateRelationshipHTML } = require('./utils/relationship-html');

// Retain the original module members, including toVisualization.toGridSVG,
// for callers that already use the nested form.
function asFormat(name, formats) {
  return Object.assign((graph, options) => formats[name](graph, options), formats);
}

// Intercept only plain calls. Construction, prototypes and instanceof still
// use the original class, including for subclasses of the public exporter.
function asExporter(Exporter) {
  return new Proxy(Exporter, {
    apply(Target, receiver, [graph, options]) {
      return new Target(graph).export(options);
    }
  });
}

module.exports = {
  toJSON: asFormat('toJSON', require('./json')),
  toCSV: asFormat('toCSV', require('./csv')),
  toGraphML: asFormat('toGraphML', require('./graphml')),
  toObsidian: asFormat('toObsidian', require('./obsidian')),
  toHTMLWebsite: asFormat('toHTMLWebsite', require('./html-website')),
  toKIF: asFormat('toKIF', require('./kif')),
  toVisualization: asFormat('toVisualization', require('./visualization')),
  toBayesianNetwork: asExporter(BayesianNetworkExporter),
  toFullBlob: asFormat('toFullBlob', require('./full-blob')),
  toRxInfer: asExporter(RxInferExporter),
  generateRelationshipHTML
};
