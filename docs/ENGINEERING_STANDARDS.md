# Engineering Standards Document
## Hermes AI Operating System

**Version:** 1.0.0  
**Status:** Foundation Phase  
**Last Updated:** 2024  
**Owner:** Engineering Team  

---

## 1. Introduction

This document establishes the engineering standards for the Hermes AI Operating System. All engineers contributing to this codebase must adhere to these standards to ensure consistency, maintainability, and quality at scale.

These standards are inspired by best practices from Stripe, Vercel, Linear, OpenAI, Supabase, and Neon.

---

## 2. Technology Stack

### 2.1 Core Technologies

| Layer | Technology | Version | Rationale |
|-------|------------|---------|-----------|
| Runtime | Node.js | 20 LTS | Performance, async I/O, ecosystem |
| Language | TypeScript | 5.x | Type safety, developer experience |
| Framework | NestJS | 10.x | Clean architecture, modularity, testing |
| Database | PostgreSQL | 16+ | ACID compliance, advanced features |
| Cache | Redis | 7.x | Performance, data structures |
| Message Queue | NATS JetStream | 2.x | Cloud-native, performance |
| API Gateway | Kong | 3.x | Plugin ecosystem, performance |

### 2.2 Development Tools

| Purpose | Tool | Version |
|---------|------|---------|
| Package Manager | pnpm | 8.x |
| Linting | ESLint | 8.x |
| Formatting | Prettier | 3.x |
| Type Checking | tsc | 5.x |
| Testing | Jest | 29.x |
| E2E Testing | Playwright | 1.x |
| API Documentation | OpenAPI/Swagger | 3.0 |
| Containerization | Docker | 24.x |
| Orchestration | Kubernetes | 1.28+ |

---

## 3. Code Organization

### 3.1 Repository Structure

```
hermes/
├── apps/                   # Application services
│   ├── identity-service/
│   ├── core-service/
│   ├── agent-service/
│   └── workflow-service/
├── packages/               # Shared libraries
│   ├── common/             # Common utilities
│   ├── domain/             # Domain primitives
│   ├── events/             # Event schemas
│   └── sdk/                # Client SDKs
├── infrastructure/         # Infrastructure as code
│   ├── terraform/
│   ├── kubernetes/
│   └── docker/
├── docs/                   # Documentation
├── scripts/                # Build and deployment scripts
└── tools/                  # Development tools
```

### 3.2 Service Structure (Clean Architecture)

Each service follows Clean Architecture:

```
identity-service/
├── src/
│   ├── domain/                     # Enterprise business rules
│   │   ├── entities/               # Business objects with behavior
│   │   ├── value-objects/          # Immutable objects defined by attributes
│   │   ├── repositories/           # Repository interfaces (ports)
│   │   └── events/                 # Domain events
│   ├── application/                # Application business rules
│   │   ├── use-cases/              # Application logic (use cases)
│   │   ├── services/               # Application services
│   │   ├── dtos/                   # Data transfer objects
│   │   └── interfaces/             # Input/output ports
│   ├── infrastructure/             # External concerns
│   │   ├── persistence/            # Database implementations
│   │   ├── messaging/              # Message queue implementations
│   │   ├── external/               # Third-party integrations
│   │   └── config/                 # Configuration loaders
│   └── interface/                  # Adapters
│       ├── http/                   # REST controllers
│       ├── grpc/                   # gRPC services
│       └── events/                 # Event handlers
├── test/
│   ├── unit/
│   ├── integration/
│   └── e2e/
├── migrations/
├── Dockerfile
├── package.json
└── README.md
```

### 3.3 File Naming Conventions

| Type | Convention | Example |
|------|------------|---------|
| Classes | PascalCase | `UserService`, `UserRepository` |
| Interfaces | PascalCase with I prefix | `IUserRepository` |
| Use Cases | PascalCase with action | `CreateUser`, `AuthenticateUser` |
| DTOs | PascalCase with suffix | `CreateUserDto`, `UserResponseDto` |
| Entities | PascalCase singular | `User`, `Organization` |
| Value Objects | PascalCase | `Email`, `PasswordHash` |
| Controllers | PascalCase with Controller suffix | `AuthController` |
| Modules | PascalCase with Module suffix | `AuthModule` |
| Test files | `{filename}.spec.ts` | `user.service.spec.ts` |
| Utility files | camelCase | `dateUtils.ts`, `stringHelpers.ts` |

---

## 4. Coding Standards

### 4.1 TypeScript Configuration

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "commonjs",
    "lib": ["ES2022"],
    "outDir": "./dist",
    "rootDir": "./src",
    "strict": true,
    "noImplicitAny": true,
    "strictNullChecks": true,
    "strictFunctionTypes": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noImplicitReturns": true,
    "noFallthroughCasesInSwitch": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "resolveJsonModule": true,
    "declaration": true,
    "declarationMap": true,
    "sourceMap": true,
    "experimentalDecorators": true,
    "emitDecoratorMetadata": true,
    "strictPropertyInitialization": false
  },
  "include": ["src/**/*"],
  "exclude": ["node_modules", "dist", "test"]
}
```

### 4.2 ESLint Configuration

```javascript
// .eslintrc.js
module.exports = {
  parser: '@typescript-eslint/parser',
  parserOptions: {
    project: 'tsconfig.json',
    tsconfigRootDir: __dirname,
    sourceType: 'module',
  },
  plugins: ['@typescript-eslint/eslint-plugin', 'import'],
  extends: [
    'plugin:@typescript-eslint/recommended',
    'plugin:@typescript-eslint/recommended-requiring-type-checking',
    'plugin:prettier/recommended',
  ],
  root: true,
  env: {
    node: true,
    jest: true,
  },
  ignorePatterns: ['.eslintrc.js', 'webpack.config.js', 'dist', 'coverage'],
  rules: {
    '@typescript-eslint/interface-name-prefix': 'off',
    '@typescript-eslint/explicit-function-return-type': 'error',
    '@typescript-eslint/explicit-module-boundary-types': 'error',
    '@typescript-eslint/no-explicit-any': 'error',
    '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
    'import/order': [
      'error',
      {
        groups: ['builtin', 'external', 'internal', 'parent', 'sibling', 'index'],
        'newlines-between': 'always',
      },
    ],
  },
};
```

### 4.3 Code Style Rules

#### 4.3.1 General Principles

1. **Be Explicit**: Avoid implicit type conversions
2. **Fail Fast**: Validate inputs early
3. **Prefer Immutability**: Use `readonly` and const
4. **Single Responsibility**: One class, one purpose
5. **Dependency Injection**: Inject dependencies, don't create them

#### 4.3.2 Function Guidelines

```typescript
// ✅ Good: Clear signature, explicit types
async function createUser(
  dto: CreateUserDto,
  tenantId: string
): Promise<User> {
  // Implementation
}

// ❌ Bad: Implicit any, unclear purpose
async function create(data, id) {
  // Implementation
}
```

#### 4.3.3 Error Handling

```typescript
// ✅ Good: Custom error classes
export class DomainError extends Error {
  constructor(
    message: string,
    public readonly code: string,
    public readonly statusCode: number = 500
  ) {
    super(message);
    this.name = 'DomainError';
  }
}

export class NotFoundError extends DomainError {
  constructor(resource: string, id: string) {
    super(`${resource} with id ${id} not found`, 'NOT_FOUND', 404);
  }
}

// Usage in use case
async execute(dto: CreateUserDto): Promise<User> {
  const existing = await this.userRepository.findByEmail(dto.email);
  if (existing) {
    throw new ConflictError('User already exists', 'USER_EXISTS');
  }
  // ...
}
```

#### 4.3.4 Async/Await Patterns

```typescript
// ✅ Good: Proper error handling with try-catch
async function getUserWithProfile(userId: string): Promise<UserProfile> {
  try {
    const user = await this.userRepository.findById(userId);
    const profile = await this.profileRepository.findByUserId(userId);
    return { ...user, profile };
  } catch (error) {
    if (error instanceof NotFoundError) {
      throw error;
    }
    this.logger.error({ userId, error }, 'Failed to fetch user profile');
    throw new InternalServerError('Failed to fetch user profile');
  }
}

// ✅ Good: Parallel execution when independent
async function getUserData(userId: string): Promise<UserData> {
  const [user, profile, settings] = await Promise.all([
    this.userRepository.findById(userId),
    this.profileRepository.findByUserId(userId),
    this.settingsRepository.findByUserId(userId),
  ]);
  return { user, profile, settings };
}
```

#### 4.3.5 Logging Standards

```typescript
// ✅ Good: Structured logging with context
@Injectable()
export class UserService {
  private readonly logger = new Logger(UserService.name);

  async createUser(dto: CreateUserDto, correlationId: string): Promise<User> {
    this.logger.log(
      { dto, correlationId },
      'Creating new user'
    );

    try {
      const user = await this.userRepository.create(dto);
      
      this.logger.log(
        { userId: user.id, correlationId },
        'User created successfully'
      );
      
      return user;
    } catch (error) {
      this.logger.error(
        { dto, error, correlationId },
        'Failed to create user'
      );
      throw error;
    }
  }
}
```

---

## 5. Testing Standards

### 5.1 Testing Pyramid

```
        /\
       /  \      E2E Tests (10%)
      /----\     - Critical user journeys
     /      \    - Real browser/API tests
    /--------\   
   /          \  Integration Tests (20%)
  /------------\ - Service interactions
 /              \- Database integration
/----------------\ Unit Tests (70%)
- Use cases, services, utilities
- Fast, isolated, deterministic
```

### 5.2 Unit Testing Guidelines

```typescript
// ✅ Good: Isolated unit test with mocks
describe('CreateUserUseCase', () => {
  let useCase: CreateUserUseCase;
  let userRepository: MockType<IUserRepository>;
  let passwordService: MockType<IPasswordService>;
  let eventPublisher: MockType<IEventPublisher>;

  beforeEach(() => {
    userRepository = createMock<IUserRepository>();
    passwordService = createMock<IPasswordService>();
    eventPublisher = createMock<IEventPublisher>();
    
    useCase = new CreateUserUseCase(
      userRepository,
      passwordService,
      eventPublisher
    );
  });

  it('should create a user and publish domain event', async () => {
    const dto: CreateUserDto = {
      email: 'test@example.com',
      password: 'SecurePass123!',
      firstName: 'Test',
      lastName: 'User',
    };

    const hashedPassword = 'hashed_password';
    passwordService.hash.mockResolvedValue(hashedPassword);
    
    const createdUser: User = {
      id: 'uuid',
      ...dto,
      passwordHash: hashedPassword,
      createdAt: new Date(),
    };
    userRepository.create.mockResolvedValue(createdUser);

    const result = await useCase.execute(dto);

    expect(result).toEqual(expect.objectContaining({
      id: 'uuid',
      email: dto.email,
    }));
    expect(passwordService.hash).toHaveBeenCalledWith(dto.password);
    expect(userRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({ email: dto.email })
    );
    expect(eventPublisher.publish).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'user.created' })
    );
  });

  it('should throw ConflictError if user already exists', async () => {
    const dto: CreateUserDto = { /* ... */ };
    userRepository.findByEmail.mockResolvedValue({ id: 'existing' } as User);

    await expect(useCase.execute(dto)).rejects.toThrow(ConflictError);
  });
});
```

### 5.3 Integration Testing Guidelines

```typescript
// ✅ Good: Integration test with test containers
describe('UserRepository Integration', () => {
  let postgresContainer: PostgreSqlContainer;
  let dataSource: DataSource;
  let repository: UserRepository;

  beforeAll(async () => {
    postgresContainer = await new PostgreSqlContainer()
      .withDatabase('test_db')
      .withUsername('test')
      .withPassword('test')
      .start();

    dataSource = new DataSource({
      type: 'postgres',
      host: postgresContainer.getHost(),
      port: postgresContainer.getPort(),
      database: postgresContainer.getDatabase(),
      username: postgresContainer.getUsername(),
      password: postgresContainer.getPassword(),
      entities: [User],
      synchronize: true,
    });

    await dataSource.initialize();
    repository = new UserRepository(dataSource);
  });

  afterAll(async () => {
    await dataSource.destroy();
    await postgresContainer.stop();
  });

  beforeEach(async () => {
    await dataSource.query('TRUNCATE TABLE users CASCADE');
  });

  it('should create and find a user', async () => {
    const userData = {
      email: 'test@example.com',
      passwordHash: 'hashed',
      firstName: 'Test',
      lastName: 'User',
    };

    const created = await repository.create(userData);
    expect(created.id).toBeDefined();
    expect(created.email).toBe(userData.email);

    const found = await repository.findById(created.id);
    expect(found).toEqual(created);
  });
});
```

### 5.4 Test Coverage Requirements

| Metric | Minimum | Target |
|--------|---------|--------|
| Lines | 80% | 90% |
| Functions | 80% | 90% |
| Branches | 70% | 85% |
| Statements | 80% | 90% |

### 5.5 Test File Organization

```
src/
├── domain/
│   └── entities/
│       ├── user.entity.ts
│       └── user.entity.spec.ts
├── application/
│   └── use-cases/
│       ├── create-user.use-case.ts
│       └── create-user.use-case.spec.ts
└── infrastructure/
    └── persistence/
        ├── user.repository.ts
        └── user.repository.integration.spec.ts
```

---

## 6. Security Standards

### 6.1 Authentication & Authorization

```typescript
// ✅ Good: JWT validation middleware
@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly jwtService: JwtService,
    private readonly reflector: Reflector
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const token = this.extractTokenFromHeader(request);

    if (!token) {
      throw new UnauthorizedError('Missing authentication token');
    }

    try {
      const payload = await this.jwtService.verifyAsync(token, {
        secret: process.env.JWT_SECRET,
      });

      // Set tenant context for RLS
      request['tenantId'] = payload.tenant_id;
      request['userId'] = payload.sub;
      request['roles'] = payload.roles;
      
      return true;
    } catch (error) {
      throw new UnauthorizedError('Invalid authentication token');
    }
  }
}
```

### 6.2 Input Validation

```typescript
// ✅ Good: Class-validator DTO with strict rules
export class CreateUserDto {
  @IsEmail({}, { message: 'Invalid email format' })
  @MaxLength(255)
  email: string;

  @IsString()
  @MinLength(12)
  @Matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/, {
    message: 'Password must contain uppercase, lowercase, number, and special character',
  })
  password: string;

  @IsString()
  @MinLength(1)
  @MaxLength(100)
  firstName: string;

  @IsString()
  @MinLength(1)
  @MaxLength(100)
  lastName: string;
}
```

### 6.3 SQL Injection Prevention

```typescript
// ✅ Good: Parameterized queries
// Using TypeORM query builder
const users = await this.dataSource
  .getRepository(User)
  .createQueryBuilder('user')
  .where('user.email = :email', { email })
  .andWhere('user.organization_id = :orgId', { orgId: tenantId })
  .getMany();

// ❌ Bad: String concatenation (NEVER DO THIS)
const users = await this.dataSource.query(
  `SELECT * FROM users WHERE email = '${email}'` // VULNERABLE!
);
```

### 6.4 Secrets Management

```typescript
// ✅ Good: Environment variables via config service
@Injectable()
export class ConfigService {
  private readonly config: ConfigType<typeof configuration>;

  constructor(@Inject(configuration.KEY) config: ConfigType<typeof configuration>) {
    this.config = config;
  }

  get databaseUrl(): string {
    return this.config.database.url;
  }

  get jwtSecret(): string {
    return this.config.auth.jwtSecret;
  }
}

// Configuration loaded from environment
export const configuration = registerAs('config', () => ({
  database: {
    url: process.env.DATABASE_URL,
  },
  auth: {
    jwtSecret: process.env.JWT_SECRET,
  },
}));
```

---

## 7. API Design Standards

### 7.1 REST Conventions

```typescript
// ✅ Good: RESTful resource endpoints
@Controller('api/v1/users')
export class UsersController {
  @Get()
  async list(@Query() query: ListUsersDto): Promise<PaginatedResponse<User>> {
    // GET /api/v1/users?page=1&limit=20
  }

  @Get(':id')
  async getById(@Param('id') id: string): Promise<UserResponse> {
    // GET /api/v1/users/{id}
  }

  @Post()
  async create(@Body() dto: CreateUserDto): Promise<UserResponse> {
    // POST /api/v1/users
  }

  @Patch(':id')
  async update(
    @Param('id') id: string,
    @Body() dto: UpdateUserDto
  ): Promise<UserResponse> {
    // PATCH /api/v1/users/{id}
  }

  @Delete(':id')
  async remove(@Param('id') id: string): Promise<void> {
    // DELETE /api/v1/users/{id}
  }
}
```

### 7.2 Response Format

```typescript
// ✅ Good: Consistent response structure
{
  "data": { /* resource or array */ },
  "meta": {
    "pagination": {
      "page": 1,
      "limit": 20,
      "total": 100,
      "totalPages": 5
    }
  },
  "links": {
    "self": "/api/v1/users?page=1",
    "next": "/api/v1/users?page=2",
    "prev": null
  }
}

// Error response
{
  "error": {
    "code": "USER_NOT_FOUND",
    "message": "User with id abc-123 not found",
    "details": [],
    "correlationId": "uuid"
  }
}
```

### 7.3 HTTP Status Codes

| Code | Usage |
|------|-------|
| 200 | Successful GET, PUT, PATCH |
| 201 | Successful POST (resource created) |
| 204 | Successful DELETE (no content) |
| 400 | Bad request (validation error) |
| 401 | Unauthorized (missing/invalid auth) |
| 403 | Forbidden (insufficient permissions) |
| 404 | Not found |
| 409 | Conflict (resource already exists) |
| 422 | Unprocessable entity (validation) |
| 429 | Too many requests (rate limit) |
| 500 | Internal server error |

### 7.4 OpenAPI Documentation

```typescript
// ✅ Good: Swagger decorators
@ApiTags('Users')
@ApiBearerAuth()
@Controller('api/v1/users')
export class UsersController {
  @Get()
  @ApiOperation({ summary: 'List all users' })
  @ApiResponse({ 
    status: 200, 
    type: PaginatedUserResponse 
  })
  async list(@Query() query: ListUsersDto) {
    // ...
  }

  @Post()
  @ApiOperation({ summary: 'Create a new user' })
  @ApiResponse({ status: 201, type: UserResponse })
  @ApiResponse({ status: 409, description: 'User already exists' })
  async create(@Body() dto: CreateUserDto) {
    // ...
  }
}
```

---

## 8. Git & Version Control

### 8.1 Branching Strategy

```
main
 │
 ├─ develop
 │   │
 │   ├─ feature/auth-mfa
 │   ├─ feature/user-onboarding
 │   └─ bugfix/login-race-condition
 │
 ├─ release/v1.2.0
 │
 └─ hotfix/critical-security-patch
```

### 8.2 Commit Message Convention

Follow Conventional Commits specification:

```
<type>(<scope>): <subject>

<body>

<footer>
```

**Types:**
- `feat`: New feature
- `fix`: Bug fix
- `docs`: Documentation changes
- `style`: Code style changes (formatting)
- `refactor`: Code refactoring
- `test`: Adding tests
- `chore`: Maintenance tasks

**Examples:**
```
feat(auth): add TOTP multi-factor authentication

Implement TOTP-based MFA using speakeasy library.
- Add MFA setup endpoint
- Add MFA verification endpoint
- Add recovery codes generation

Closes #123

BREAKING CHANGE: Login endpoint now requires MFA code if enabled
```

```
fix(users): resolve race condition in user creation

Add unique constraint check before user creation to prevent
duplicate email registrations under concurrent requests.
```

### 8.3 Pull Request Guidelines

**PR Template:**
```markdown
## Description
Brief description of changes

## Type of Change
- [ ] Bug fix
- [ ] New feature
- [ ] Breaking change
- [ ] Documentation update

## Testing
- [ ] Unit tests added/updated
- [ ] Integration tests added/updated
- [ ] Manual testing performed

## Checklist
- [ ] Code follows style guidelines
- [ ] Self-review completed
- [ ] Documentation updated
- [ ] No new warnings
- [ ] Tests pass locally
```

**Review Requirements:**
- Minimum 2 approvals for production changes
- All CI checks must pass
- Code coverage requirements met
- Security scan passed

---

## 9. CI/CD Standards

### 9.1 Pipeline Stages

```yaml
# GitHub Actions workflow example
name: CI/CD Pipeline

on:
  push:
    branches: [main, develop]
  pull_request:
    branches: [main, develop]

jobs:
  lint:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: pnpm/action-setup@v2
      - run: pnpm install
      - run: pnpm lint

  type-check:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: pnpm/action-setup@v2
      - run: pnpm install
      - run: pnpm type-check

  test:
    runs-on: ubuntu-latest
    services:
      postgres:
        image: postgres:16
        env:
          POSTGRES_PASSWORD: test
        options: >-
          --health-cmd pg_isready
          --health-interval 10s
          --health-timeout 5s
          --health-retries 5
    steps:
      - uses: actions/checkout@v4
      - uses: pnpm/action-setup@v2
      - run: pnpm install
      - run: pnpm test --coverage
      - uses: codecov/codecov-action@v3

  security-scan:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: snyk/actions/node@master
        env:
          SNYK_TOKEN: ${{ secrets.SNYK_TOKEN }}

  build:
    needs: [lint, type-check, test, security-scan]
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - run: docker build -t hermes-service .
      - run: docker scan hermes-service

  deploy-staging:
    needs: build
    runs-on: ubuntu-latest
    environment: staging
    steps:
      - uses: argoproj/argo-cd-action@v0.1.0
        with:
          server: ${{ secrets.ARGOCD_SERVER }}
          token: ${{ secrets.ARGOCD_TOKEN }}
          app: hermes-staging

  deploy-production:
    needs: deploy-staging
    runs-on: ubuntu-latest
    environment: production
    steps:
      - uses: argoproj/argo-cd-action@v0.1.0
        with:
          server: ${{ secrets.ARGOCD_SERVER }}
          token: ${{ secrets.ARGOCD_TOKEN }}
          app: hermes-production
```

---

## 10. Documentation Standards

### 10.1 Code Documentation

```typescript
/**
 * User service for managing user lifecycle operations.
 * 
 * @remarks
 * This service handles user creation, updates, and deletion.
 * It publishes domain events for audit purposes.
 * 
 * @example
 * ```typescript
 * const user = await userService.createUser({
 *   email: 'user@example.com',
 *   password: 'SecurePass123!',
 * });
 * ```
 */
@Injectable()
export class UserService {
  /**
   * Creates a new user in the system.
   * 
   * @param dto - User creation data transfer object
   * @param correlationId - Request correlation ID for tracing
   * @returns The created user entity
   * @throws {ConflictError} If a user with the same email already exists
   * @throws {InternalServerError} If an unexpected error occurs
   */
  async createUser(
    dto: CreateUserDto,
    correlationId: string
  ): Promise<User> {
    // Implementation
  }
}
```

### 10.2 README Structure

```markdown
# Service Name

Brief description of the service and its purpose.

## Architecture

High-level architecture diagram and explanation.

## Getting Started

### Prerequisites

- Node.js 20+
- PostgreSQL 16+
- pnpm 8+

### Installation

```bash
pnpm install
```

### Configuration

Environment variables required:

| Variable | Description | Default |
|----------|-------------|---------|
| DATABASE_URL | PostgreSQL connection string | - |
| PORT | HTTP server port | 3000 |

### Running Locally

```bash
pnpm start:dev
```

### Running Tests

```bash
pnpm test
pnpm test:e2e
```

## API Reference

Link to OpenAPI documentation.

## Deployment

Instructions for deploying the service.

## Monitoring

Metrics, logs, and tracing information.
```

---

## 11. Performance Standards

### 11.1 Latency Budgets

| Operation | p50 | p95 | p99 |
|-----------|-----|-----|-----|
| Simple API call | 20ms | 50ms | 100ms |
| Complex API call | 50ms | 150ms | 300ms |
| Database query (indexed) | 5ms | 20ms | 50ms |
| Database query (complex) | 20ms | 100ms | 200ms |
| Cache hit | 1ms | 5ms | 10ms |
| External API call | 100ms | 500ms | 1000ms |

### 11.2 Caching Strategy

```typescript
// ✅ Good: Multi-layer caching with cache-aside pattern
@Injectable()
export class CachedUserService {
  constructor(
    private readonly userRepository: UserRepository,
    private readonly redisClient: Redis,
    private readonly logger: Logger
  ) {}

  async findById(id: string): Promise<User> {
    const cacheKey = `hermes:user:${id}`;
    
    // L1: In-memory cache (if implemented)
    // L2: Redis cache
    const cached = await this.redisClient.get(cacheKey);
    if (cached) {
      return JSON.parse(cached);
    }

    // Cache miss: fetch from database
    const user = await this.userRepository.findById(id);
    
    // Populate cache with TTL
    await this.redisClient.setex(cacheKey, 300, JSON.stringify(user));
    
    return user;
  }

  async invalidateCache(userId: string): Promise<void> {
    await this.redisClient.del(`hermes:user:${userId}`);
  }
}
```

---

## 12. Observability Standards

### 12.1 Logging Format

```typescript
// ✅ Good: Structured JSON logging
{
  "timestamp": "2024-01-15T10:30:00.000Z",
  "level": "info",
  "service": "identity-service",
  "traceId": "abc-123-def",
  "spanId": "span-456",
  "userId": "user-789",
  "tenantId": "tenant-000",
  "action": "user.created",
  "message": "User created successfully",
  "duration_ms": 45,
  "metadata": {
    "email": "user@example.com"
  }
}
```

### 12.2 Metrics Naming

```typescript
// Prometheus metrics naming convention
http_requests_total{method, path, status}
http_request_duration_seconds{method, path}
db_query_duration_seconds{table, operation}
cache_hits_total{cache_name}
cache_misses_total{cache_name}
business_users_created_total{tenant_id}
business_workflows_executed_total{status}
```

### 12.3 Distributed Tracing

```typescript
// ✅ Good: OpenTelemetry instrumentation
@Injectable()
export class UserService {
  private readonly tracer = trace.getTracer('user-service');

  async createUser(dto: CreateUserDto): Promise<User> {
    return this.tracer.startActiveSpan(
      'user.create',
      async (span) => {
        span.setAttribute('user.email', dto.email);
        
        try {
          const user = await this.userRepository.create(dto);
          span.setStatus({ code: SpanStatusCode.OK });
          return user;
        } catch (error) {
          span.setStatus({ 
            code: SpanStatusCode.ERROR,
            message: error.message 
          });
          span.recordException(error);
          throw error;
        } finally {
          span.end();
        }
      }
    );
  }
}
```

---

## 13. Incident Response

### 13.1 Severity Levels

| Level | Description | Response Time | Examples |
|-------|-------------|---------------|----------|
| SEV-1 | Critical outage | < 15 min | Complete service down, data loss |
| SEV-2 | Major degradation | < 30 min | Partial outage, high error rate |
| SEV-3 | Minor degradation | < 4 hours | Performance issues, non-critical bugs |
| SEV-4 | Minimal impact | Next business day | Cosmetic issues, minor bugs |

### 13.2 Post-Mortem Template

```markdown
# Post-Mortem: [Incident Title]

## Summary
Brief description of the incident

## Impact
- Duration: X minutes
- Affected users: X%
- Error rate increase: X%

## Timeline
- HH:MM - Incident started
- HH:MM - Detected
- HH:MM - Mitigated
- HH:MM - Resolved

## Root Cause
Detailed explanation of what caused the incident

## Resolution
Steps taken to resolve the incident

## Action Items
- [ ] Preventive measure 1 (Owner, Due Date)
- [ ] Preventive measure 2 (Owner, Due Date)
- [ ] Detection improvement (Owner, Due Date)

## Lessons Learned
What went well, what could be improved
```

---

## 14. Appendix

### 14.1 Quick Reference

**Do's:**
- Write tests before or alongside code
- Document public APIs thoroughly
- Use dependency injection
- Handle errors explicitly
- Log with context
- Follow naming conventions
- Review your own PRs first

**Don'ts:**
- Never commit without tests
- Never bypass type checking
- Never log sensitive data
- Never use `any` type
- Never skip error handling
- Never hardcode credentials
- Never merge failing CI builds

### 14.2 Related Documents

- [PRD](./PRD.md)
- [System Architecture](./SYSTEM_ARCHITECTURE.md)
- [Database Design](./DATABASE_DESIGN.md)

---

*This document is living. Propose changes via pull request with justification.*
