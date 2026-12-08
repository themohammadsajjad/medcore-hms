module.exports = {
  testEnvironment: 'node',
  testMatch: ['**/tests/unit/**/*.test.ts'],
  transform: {
    '^.+\\.tsx?$': [
      'ts-jest',
      {
        tsconfig: {
          module: 'CommonJS',
          jsx: 'react-jsx',
        },
      },
    ],
  },
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/$1',
  },
  collectCoverageFrom: ['lib/**/*.ts', 'types/**/*.ts', 'services/**/*.ts'],
  coverageDirectory: 'coverage',
  coverageThreshold: { global: { statements: 80, branches: 80, functions: 80, lines: 80 } },
  coverageReporters: ['text', 'html', 'lcov'],
  clearMocks: true,
};
