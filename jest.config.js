const { createConfig } = require('@openedx/frontend-build');

const config = createConfig('jest', {
  setupFilesAfterEnv: [
    '<rootDir>/src/setupTest.js',
  ],
  moduleNameMapper: {
    '@src/(.*)': '<rootDir>/src/$1',
  },
});

// wouter ships only ES modules. Let Jest transform it, as the base config already
// does for @edx/@openedx, so tests can render the real <Link> and <Router>.
// Assigned rather than merged: createConfig concatenates arrays, and the base
// pattern alone would still ignore wouter.
config.transformIgnorePatterns = [
  '/node_modules/(?!@(open)?edx|wouter/)',
];

module.exports = config;
