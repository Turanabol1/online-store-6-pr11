# Практична робота № 11

**Тема:** Автоматизоване тестування та документування API

**Виконав:** Дурицький М.М., група КН-43

**Варіант:** 6 — Будівельні матеріали (`MaterialsService`, `MaterialsController`, тег Swagger «Будівельні матеріали»)

---

## Мета роботи

- Покрити ключову бізнес-логіку сервісу модульними тестами з мокуванням репозиторію TypeORM.
- Протестувати контролер окремо від сервісу, підмінивши провайдер сервісу mock-об'єктом.
- Зібрати звіт покриття коду тестами та проаналізувати його.
- Налаштувати автоматичну генерацію інтерактивної документації OpenAPI/Swagger.
- Описати DTO та маршрути декораторами `@nestjs/swagger`, додати Bearer JWT-авторизацію і перевірити кнопку **Authorize**.

Робота виконана на базі застосунку онлайн-магазину будівельних матеріалів (практичні роботи № 4–6). У межах цієї роботи сховище даних переведено з масиву в пам'яті на репозиторій TypeORM, додано модуль авторизації, тести та Swagger.

---

## Короткий опис виконаного

| Рівень | Що зроблено |
|---|---|
| 1 | `materials.service.spec.ts`: mock-репозиторій (`create`, `save`, `findOneBy`, `find`, `remove`, `count`), тести створення, пошуку за ID, `NotFoundException`. Swagger підключено в `main.ts` за адресою `/api/docs`, контролер розмічено `@ApiTags()` та `@ApiOperation()`. |
| 2 | `materials.controller.spec.ts`: mock-сервіс, перевірка делегування `create`, `findAll`, `findOne`, `update`, `remove`. Усі поля DTO описано `@ApiProperty()`/`@ApiPropertyOptional()`, усі маршрути — `@ApiResponse()`. Додано `.addBearerAuth()`, `@ApiBearerAuth()`, JWT-логін і гард. Зібрано coverage-звіт. |

---

## Технології

- Node.js 22, NestJS 12 (ESM), TypeScript 6
- TypeORM 1.1 + `better-sqlite3` (для навчального запуску; конфігурацію легко замінити на PostgreSQL)
- `class-validator`, `class-transformer`
- `@nestjs/swagger` 12, `swagger-ui-express`
- `@nestjs/jwt` + власний `JwtAuthGuard` (без passport)
- Jest 29 + `@swc/jest` (ESM-режим)

> **Чому Jest запускається з `--experimental-vm-modules`?** NestJS 12 є ESM-only (`"type": "module"`), тому Jest працює в ESM-режимі, а TypeScript трансформується через `@swc/jest` з увімкненими `legacyDecorator` і `decoratorMetadata` (без метаданих декораторів Nest DI не працює). Це вже налаштовано в `jest.config.cjs` і `package.json`.

---

## Структура проєкту

```text
src/
├── auth/
│   ├── auth.controller.ts        - POST /auth/login
│   ├── auth.module.ts            - JwtModule (global)
│   ├── auth.service.ts           - перевірка admin/admin123 і видача JWT
│   ├── jwt-auth.guard.ts         - перевірка Authorization: Bearer <token>
│   └── dto/login.dto.ts
├── materials/
│   ├── dto/
│   │   ├── create-material.dto.ts
│   │   ├── update-material.dto.ts
│   │   └── query-materials.dto.ts
│   ├── entities/material.entity.ts
│   ├── materials.controller.ts
│   ├── materials.controller.spec.ts   ← Рівень 2
│   ├── materials.module.ts
│   ├── materials.service.ts
│   └── materials.service.spec.ts      ← Рівень 1
├── app.module.ts                 - TypeOrmModule.forRoot + AuthModule
└── main.ts                       - ValidationPipe, Swagger, /api/docs
jest.config.cjs                   - Jest + SWC + coverage
test/jest.setup.ts                - reflect-metadata
```

---

## Запуск

```powershell
npm install --legacy-peer-deps
npm run start:dev
```

- API: `http://localhost:3000`
- Swagger UI: `http://localhost:3000/api/docs`
- OpenAPI JSON: `http://localhost:3000/api/docs-json`
- Логін адміністратора за замовчуванням: `admin` / `admin123`
  (перевизначається змінними середовища `ADMIN_USERNAME`, `ADMIN_PASSWORD`, `JWT_SECRET`)

Тести та покриття:

```powershell
npm test          # 18 unit-тестів
npm run test:cov  # coverage/lcov-report/index.html
```

---

## Рівень 1. Базовий

### 1.1. Модульне тестування сервісу

Сервіс переведено на репозиторій TypeORM:

```ts
@Injectable()
export class MaterialsService implements OnModuleInit {
  constructor(
    @InjectRepository(MaterialEntity)
    private readonly repository: Repository<MaterialEntity>,
    private readonly slugService: SlugService,
  ) {}

  async create(dto: CreateMaterialDto): Promise<MaterialEntity> {
    const item = this.repository.create({
      ...dto,
      slug: this.slugService.generateSlug(dto.title),
    });
    return this.repository.save(item);
  }

  async findOne(id: string): Promise<MaterialEntity> {
    const item = await this.repository.findOneBy({ id });
    if (!item) {
      throw new NotFoundException(`Сутність з ID ${id} не знайдена`);
    }
    return item;
  }
}
```

Тестовий модуль підміняє реальний репозиторій об'єктом із `jest.fn()`:

```ts
mockRepo = {
  create: jest.fn((dto) => dto),
  save: jest.fn((item) => Promise.resolve(item)),
  find: jest.fn(),
  findOneBy: jest.fn(),
  remove: jest.fn(),
  count: jest.fn(() => Promise.resolve(0)),
};

const module = await Test.createTestingModule({
  providers: [
    MaterialsService,
    SlugService,
    {
      provide: getRepositoryToken(MaterialEntity),
      useValue: mockRepo,
    },
  ],
}).compile();
```

Перевірені сценарії:

| № | Тест | Очікування |
|---|---|---|
| 1 | сервіс створюється | `service` визначений |
| 2 | успішне створення матеріалу | повертається об'єкт із `id`, `slug`; `mockRepo.save` викликано 1 раз |
| 3 | пошук за коректним ID | повертається знайдений матеріал, `findOneBy({ id })` |
| 4 | пошук за неіснуючим ID | `NotFoundException` |
| 5 | пошук + `limit` | фільтрація за назвою і обрізання списку |
| 6 | список без параметрів | повертаються всі записи |
| 7 | оновлення всіх полів | змінені `price`, `unitOfMeasure`, `weightPerUnitKg`, `isHeavyCargo` |
| 8 | оновлення назви | перегенеровано `slug` (`tsement-m600`) |
| 9 | видалення наявного запису | `repository.remove` викликано зі знайденим об'єктом |
| 10 | видалення неіснуючого запису | `NotFoundException` |
| 11 | ініціалізація порожньої БД | стартові дані збережено |
| 12 | ініціалізація непорожньої БД | повторного запису немає |

### 1.2. Базова інтеграція Swagger

```ts
const swaggerConfig = new DocumentBuilder()
  .setTitle('BuildMart API — Будівельні матеріали')
  .setDescription(
    'Технічна документація REST API онлайн-магазину будівельних матеріалів (варіант 6). ' +
      'Адмінські маршрути захищені Bearer JWT: отримайте токен через POST /auth/login.',
  )
  .setVersion('1.0')
  .addTag('Будівельні матеріали', 'Каталог будівельних матеріалів')
  .addBearerAuth()
  .build();

const document = SwaggerModule.createDocument(app, swaggerConfig);
SwaggerModule.setup('api/docs', app, document, {
  jsonDocumentUrl: 'api/docs-json',
});
```

Контролер розмічено `@ApiTags('Будівельні матеріали')`, а кожен метод — `@ApiOperation({ summary: ... })`.

![Swagger UI — загальний вигляд](screenshots/p11_01_swagger_overview.jpeg)

---

## Рівень 2. Середній

### 2.1. Модульне тестування контролера

У тестовому модулі реальний `MaterialsService` замінено mock-об'єктом, а JWT-гард — дозвільним mock'ом (у модульному тесті перевіряється лише делегування):

```ts
const module = await Test.createTestingModule({
  controllers: [MaterialsController],
  providers: [
    { provide: MaterialsService, useValue: mockService },
    { provide: RequestIdService, useValue: { id: 'test-req' } },
  ],
})
  .overrideGuard(JwtAuthGuard)
  .useValue({ canActivate: () => true })
  .compile();
```

Перевірено:

- `findAll()` передає `search` і `limit` у сервіс;
- `findOne()` викликає `service.findOne(id)`;
- `create()` делегує DTO у `service.create(dto)`;
- `update()` делегує `id` і DTO у `service.update(id, dto)`;
- `remove()` делегує `id` у `service.remove(id)`.

### 2.2. Документування DTO та авторизації

Усі поля `CreateMaterialDto`, `UpdateMaterialDto` і `QueryMaterialsDto` описані декораторами з `description`, `example` та обмеженнями:

```ts
export class CreateMaterialDto {
  @ApiProperty({
    description: 'Назва будівельного матеріалу',
    example: 'Цемент М500',
    maxLength: 100,
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  readonly title: string;

  @ApiProperty({ description: 'Ціна за одиницю виміру, грн', example: 2200, minimum: 0.01 })
  @IsNumber()
  @IsPositive()
  readonly price: number;

  @ApiProperty({
    description: 'Одиниця виміру: kg — кілограм, m2 — квадратний метр, m3 — кубічний метр',
    enum: UnitOfMeasures,
    example: 'm3',
  })
  @IsEnum(UnitOfMeasures)
  readonly unitOfMeasure: UnitOfMeasure;
  // ...
}
```

Коди відповідей описано для кожного маршруту:

| Маршрут | `@ApiResponse` |
|---|---|
| `GET /materials` | `200` (список), `400` (некоректні query-параметри) |
| `GET /materials/:id` | `200` (матеріал), `404` (не знайдено) |
| `POST /materials` | `201`, `400`, `401`, `403` |
| `PATCH /materials/:id` | `200`, `400`, `401`, `403`, `404` |
| `DELETE /materials/:id` | `204`, `401`, `403`, `404` |
| `POST /auth/login` | `200`, `400`, `401` |

Адмінські маршрути захищені гардом і позначені `@ApiBearerAuth()`:

```ts
@Post()
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
@ApiOperation({ summary: 'Створити новий будівельний матеріал (потрібен JWT)' })
@ApiResponse({ status: 201, description: 'Матеріал успішно створено', type: MaterialEntity })
@ApiResponse({ status: 400, description: 'Помилка валідації вхідних даних' })
@ApiResponse({ status: 401, description: 'Відсутній або недійсний Bearer-токен' })
create(@Body() createDto: CreateMaterialDto) {
  return this.materialsService.create(createDto);
}
```

Токен видає `POST /auth/login`:

```json
{ "username": "admin", "password": "admin123" }
```

У відповідь приходить `access_token`, який вставляється у кнопку **Authorize** (схема `bearer`).

![Swagger UI — діалог Authorize](screenshots/p11_02_swagger_authorize.jpeg)

![Swagger UI — документація POST /materials](screenshots/p11_03_swagger_post.jpeg)

На скріншоті видно приклад тіла запиту, згенерований із `@ApiProperty`, та описані відповіді `201`, `400`, `401`.

### 2.3. Аналіз покриття коду

```powershell
npm run test:cov
```

Фактичний результат:

```text
-------------------------|---------|----------|---------|---------|-------------------
File                     | % Stmts | % Branch | % Funcs | % Lines | Uncovered Line #s
-------------------------|---------|----------|---------|---------|-------------------
All files                |     100 |      100 |     100 |     100 |
 materials.controller.ts |     100 |      100 |     100 |     100 |
 materials.service.ts    |     100 |      100 |     100 |     100 |
-------------------------|---------|----------|---------|---------|-------------------
Test Suites: 2 passed, 2 total
Tests:       18 passed, 18 total
```

HTML-звіт відкривається за адресою `coverage/lcov-report/index.html`.

![HTML-звіт покриття](screenshots/p11_04_coverage.jpeg)

> У звіті враховано ключову бізнес-логіку — сервіс і контролер (налаштовано в `collectCoverageFrom`). DTO та entity містять лише декоратори й описують схему даних, тому не додають змістовного покриття виконуваних гілок.

---

## Повний результат тестів

```text
> online-store@0.0.1 test
> node --no-warnings --experimental-vm-modules node_modules/jest/bin/jest.js

PASS src/materials/materials.service.spec.ts
PASS src/materials/materials.controller.spec.ts

Test Suites: 2 passed, 2 total
Tests:       18 passed, 18 total
Snapshots:   0 total
Time:        4.173 s
```

---

## Відповіді на контрольні питання

**1. Відмінності між Unit, Integration та E2E-тестами.**
Unit-тест перевіряє один метод або клас в ізоляції, усі залежності підмінені mock'ами; він дуже швидкий і показує, де саме зламалася логіка. Інтеграційний тест перевіряє спільну роботу кількох реальних компонентів (наприклад, контролер + сервіс + репозиторій) і взаємодію між ними. E2E-тест проходить увесь конвеєр застосунку через HTTP: middleware, гарди, пайпи, контролер, сервіс, фільтри — і найточніше відтворює поведінку для користувача, але є найповільнішим.

**2. Навіщо мокувати залежності сервісу.**
Mock дозволяє перевіряти саме логіку сервісу, не залежачи від БД, мережі чи інших модулів. Тести стають швидкими, детермінованими й незалежними від середовища; можна легко відтворити рідкісні гілки (наприклад, `NotFoundException`) і перевірити факт виклику методів (`expect(mockRepo.save).toHaveBeenCalled()`).

**3. Що робить `Test.createTestingModule()` і навіщо `getRepositoryToken()`.**
`Test.createTestingModule()` створює ізольований DI-контейнер для тесту: у ньому можна оголосити лише потрібні провайдери й замінити реальні залежності через `useValue`. Після `compile()` і `get()` тест отримує готовий екземпляр. `getRepositoryToken(MaterialEntity)` повертає DI-токен, під яким `@nestjs/typeorm` реєструє `Repository<MaterialEntity>`; передавши цей токен у `provide`, ми підміняємо реальний репозиторій mock-об'єктом.

**4. Фази шаблону AAA.**
Arrange — підготовка даних, mock'ів і тестового модуля. Act — виклик методу, який тестується. Assert — перевірка результату та побічних ефектів (`expect`).

**5. Як `supertest` тестує HTTP без запуску реального порту.**
`request(app.getHttpServer())` передає Express-обробник безпосередньо у supertest. Бібліотека сама створює тимчасовий HTTP-сервер на випадковому вільному порту (або працює з переданим обробником), виконує запит у межах тестового процесу й закриває його. Тому не потрібно викликати `app.listen(3000)` і займати фіксований порт.

**6. Що таке Code Coverage і які показники він вимірює.**
Це відсоток коду, який був виконаний під час тестів. `Statements` — частка виконаних інструкцій; `Branches` — частка пройдених гілок `if/else`, тернарних операторів, `switch`; `Functions` — частка викликаних функцій; `Lines` — частка виконаних рядків. Високе покриття не гарантує відсутності помилок, але показує, які ділянки коду тести взагалі не перевіряють.

**7. Що таке OpenAPI і які переваги дає Swagger UI.**
OpenAPI — це стандарт опису REST API у форматі JSON/YAML: маршрути, параметри, схеми тіл, коди відповідей і схеми авторизації. Swagger UI будує з цієї специфікації інтерактивну сторінку: документація завжди відповідає коду, можна виконувати запити кнопкою **Try it out**, авторизуватися, а специфікацію можна використати для генерації клієнтів і перевірки контрактів.

**8. Які декоратори `@nestjs/swagger` використовуються.**
`@ApiTags()` — групує маршрути в розділі; `@ApiOperation()` — описує операцію; `@ApiResponse()` — описує код і схему відповіді; `@ApiProperty()` / `@ApiPropertyOptional()` — описують поля DTO та entity; `@ApiBearerAuth()` — позначає маршрут як захищений Bearer-токеном; `@ApiParam()` — описує path-параметр. Додатково використовуються `@ApiBody()`, `@ApiQuery()`, `@ApiHeader()`.

**9. Навіщо багатоетапні Docker-збірки.**
Перший етап (`builder`) містить компілятор і dev-залежності та збирає застосунок. У фінальний образ копіюються лише `dist` і production-залежності. Це дає менший розмір образу, меншу поверхню атаки (менше пакетів і вразливостей), швидше розгортання й оновлення та відтворювані збірки.

---

## Висновки

У роботі покрито модульними тестами сервіс і контролер варіанта 6: перевірено створення, пошук, оновлення, видалення, обробку відсутнього запису та початкове наповнення БД. Завдяки мокуванню репозиторію тести не потребують реальної бази й виконуються швидко. Підключено Swagger UI з повним описом DTO, маршрутів і кодів відповідей, налаштовано Bearer JWT-авторизацію та перевірено кнопку **Authorize**. Звіт покриття показує 100% для ключової бізнес-логіки сервісу й контролера.

---

## Примітки

- Для навчального запуску використано `better-sqlite3` у режимі `:memory:`. Щоб перейти на PostgreSQL, достатньо змінити конфігурацію `TypeOrmModule.forRoot()` у `src/app.module.ts`; код сервісу й тести не змінюються, бо працюють через абстракцію `Repository<MaterialEntity>`.
- Детальний звіт попередньої практичної роботи № 6 збережено у файлі [`README_PR6.md`](README_PR6.md).
- Для запуску Jest в ESM-режимі використовується `node --experimental-vm-modules`; це вже враховано в npm-скриптах.
