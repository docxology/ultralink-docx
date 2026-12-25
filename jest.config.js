module.exports = {
  transform: {
    '^.+\\.js$': ['babel-jest']
  },
  transformIgnorePatterns: [
    'node_modules/(?!(chai|d3|d3-array|d3-force|d3-hierarchy|d3-selection|d3-zoom|jsdom|@exodus/bytes|bcp-47|bcp-47-match|character-entities|parse5|parse5-parser-stream|is-alphabetical|is-alphanumerical|is-decimal|entities|sharp|cytoscape|internmap|delaunator)/)'
  ],
  testEnvironment: 'node',
  moduleFileExtensions: ['js', 'json'],
  setupFilesAfterEnv: ['<rootDir>/jest.setup.js'],
  testTimeout: 30000,
  verbose: true,
  collectCoverage: true,
  coverageDirectory: '<rootDir>/coverage',
  coverageReporters: ['text', 'lcov'],
  moduleNameMapper: {
    '^d3$': '<rootDir>/node_modules/d3/dist/d3.min.js',
    '^d3-(.*)$': '<rootDir>/node_modules/d3-$1/dist/d3-$1.min.js'
  }
}; 