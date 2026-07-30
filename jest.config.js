{
  "preset": "ts-jest",
  "testEnvironment": "node",
  "roots": ["<rootDir>"],
  "testMatch": ["**/tests/**/*.test.ts"],
  "transform": {
    "^.+\\.tsx?$": [
      "ts-jest",
      {
        "tsconfig": "tsconfig.test.json"
      }
    ]
  },
  "collectCoverageFrom": [
    "src/**/*.ts",
    "modules/**/*.ts",
    "!**/*.test.ts",
    "!**/*.spec.ts",
    "!**/node_modules/**",
    "!**/vendor/**",
    "!**/dist/**"
  ],
  "coverageDirectory": "coverage",
  "coverageReporters": ["text", "lcov", "html"],
  "coverageThreshold": {
    "global": {
      "branches": 70,
      "functions": 80,
      "lines": 80,
      "statements": 80
    }
  },
  "moduleNameMapper": {
    "^@/(.*)$": "<rootDir>/src/$1",
    "^@domain/(.*)$": "<rootDir>/src/domain/$1",
    "^@application/(.*)$": "<rootDir>/src/application/$1",
    "^@infrastructure/(.*)$": "<rootDir>/src/infrastructure/$1",
    "^@interface/(.*)$": "<rootDir>/src/interface/$1",
    "^@modules/(.*)$": "<rootDir>/modules/$1",
    "^@shared/(.*)$": "<rootDir>/shared/$1",
    "^@config/(.*)$": "<rootDir>/config/$1",
    "^@tests/(.*)$": "<rootDir>/tests/$1"
  },
  "setupFilesAfterEnv": ["<rootDir>/tests/_helpers/setup.ts"],
  "testTimeout": 30000,
  "verbose": true,
  "silent": false,
  "clearMocks": true,
  "resetMocks": true,
  "restoreMocks": true
}
