# Architecture — MedJournal

## Обзор системы

```
┌─────────────────────────────────────────────────────────┐
│                    MOBILE APP (Expo)                     │
│  React Native · Expo Router · Zustand · TanStack Query  │
│  React Hook Form · Zod · SQLite (expo-sqlite)           │
│                                                          │
│  ┌──────────┐  ┌──────────┐  ┌──────────────────────┐  │
│  │  Auth    │  │ Journals │  │  Sync Engine         │  │
│  │  Store   │  │  Store   │  │  (background queue)  │  │
│  └──────────┘  └──────────┘  └──────────────────────┘  │
└──────────────────────────┬──────────────────────────────┘
                           │ HTTPS / REST
                           │ (JWT Bearer)
┌──────────────────────────▼──────────────────────────────┐
│                    API (NestJS)                          │
│  auth · users · templates · entries · revisions         │
│  locations · exports · audit · health                   │
│                                                          │
│  ┌────────────┐  ┌─────────────┐  ┌─────────────────┐  │
│  │   RBAC     │  │  Validation │  │  Export Service │  │
│  │ Guard      │  │  (Zod/DTO)  │  │  (PDF + XLSX)   │  │
│  └────────────┘  └─────────────┘  └─────────────────┘  │
└──────────────────────────┬──────────────────────────────┘
                           │
              ┌────────────┴────────────┐
              │                         │
     ┌────────▼────────┐    ┌──────────▼──────────┐
     │   PostgreSQL    │    │   Admin (Next.js)   │
     │   + Prisma      │    │   shadcn/ui         │
     └─────────────────┘    └─────────────────────┘
```

## Mobile Architecture

### Навигация (Expo Router)

```
(auth)/
  login.tsx              -- Экран логина

(tabs)/
  index.tsx              -- Home / Quick Create
  history.tsx            -- История записей
  sync.tsx               -- Статус синхронизации
  profile.tsx            -- Профиль + настройки

journal/
  [templateId]/
    new.tsx              -- Форма создания
    [entryId]/
      index.tsx          -- Детали записи
      edit.tsx           -- Редактирование

modals/
  journal-select.tsx     -- Выбор журнала (bottom sheet)
  location-select.tsx    -- Выбор помещения
  date-filter.tsx        -- Фильтрация по дате
```

### State Management

**Zustand** (выбор обоснован: минимальный бойлерплейт, TypeScript-friendly, нет Redux overhead для этого масштаба):

```
authStore        -- user, tokens, login/logout
syncStore        -- queue status, pending count, online/offline
settingsStore    -- last location, preferences
```

**TanStack Query** — все серверные запросы, кэширование, background refetch.

**SQLite (expo-sqlite)** — локальное хранилище:

```
local_entries    -- все записи (QUEUED, SYNCED, etc.)
local_templates  -- кэш шаблонов (обновляются при старте)
sync_queue       -- очередь на отправку
```

### Offline-first Flow

```
User Action → SQLite Write (immediate) → UI update
                    ↓
              SyncEngine checks network
                    ↓
         Network? → POST /entries → SYNCED
         No network? → stays QUEUED
                    ↓
         App regains network → retry queue
```

### Form Rendering (Metadata-driven)

```typescript
// JournalTemplate.fields → dynamic form rendering
<DynamicForm
  template={template}
  onSubmit={handleSubmit}
  defaultValues={smartDefaults}
/>
```

`DynamicForm` рендерит поля по их типу:
- `text` → TextInput
- `number` → NumericInput с клавиатурой
- `select` → BottomSheetSelect
- `date` → DatePicker (default: today)
- `time` → TimePicker (default: now)
- `boolean` → Toggle/Switch
- `computed` → ReadOnly отображение вычисленного значения

## API Architecture (NestJS)

### Модули

```
AuthModule       -- login, refresh, logout
UsersModule      -- CRUD пользователей, RBAC
LocationsModule  -- CRUD помещений
EquipmentModule  -- CRUD оборудования
TemplatesModule  -- CRUD шаблонов журналов
EntriesModule    -- CRUD записей + синхронизация
RevisionsModule  -- audit trail
ExportsModule    -- PDF + XLSX генерация
AuditModule      -- audit log API
HealthModule     -- /health endpoint
```

### REST API Endpoints

```
POST   /auth/login
POST   /auth/refresh
POST   /auth/logout

GET    /users
POST   /users
GET    /users/:id
PATCH  /users/:id
DELETE /users/:id (soft)

GET    /locations
POST   /locations
PATCH  /locations/:id

GET    /templates
GET    /templates/:id

GET    /entries?templateId=&locationId=&from=&to=&status=
POST   /entries          (или batch: POST /entries/batch)
GET    /entries/:id
PATCH  /entries/:id
GET    /entries/:id/revisions

POST   /sync/push        -- клиент присылает массив QUEUED записей
GET    /sync/pull?since= -- клиент тянет новое с сервера (для multi-device)

POST   /exports/generate
GET    /exports/:id/download
```

### RBAC Guards

```typescript
@Roles(Role.ADMIN)          // только admin
@Roles(Role.EMPLOYEE, Role.ADMIN)  // оба

// Для entries: employee видит только свои
// Guard проверяет performed_by_id === req.user.id || role === ADMIN
```

### Sync Strategy: Push-First

1. Мобилка собирает все QUEUED записи → `POST /sync/push` (batch)
2. Сервер обрабатывает каждую:
   - Новая (по local_id) → INSERT
   - Существующая с более новым server_version → conflict
   - Иначе → UPDATE
3. Ответ: `{ accepted: [], conflicts: [] }`
4. Клиент обновляет статусы

## Export Architecture

**PDF**: Puppeteer (серверный рендеринг HTML → PDF)
- Шаблон HTML близок к бумажному журналу
- Логотип организации, заголовок, таблица полей, подписи

**XLSX**: ExcelJS
- Каждая запись = строка таблицы
- Заголовки = названия полей из JournalTemplate

**Flow:**
```
POST /exports/generate { templateId, from, to, locationId?, format }
→ Job queued (sync для MVP, async для prod)
→ File generated
→ 200 { url: "/exports/uuid.pdf" }
→ GET /exports/uuid.pdf → download
```

## Security

- JWT access: 15 мин, RS256 (HMAC для MVP)
- JWT refresh: 30 дней, httpOnly cookie (мобилка — SecureStore)
- Все DTO валидируются через class-validator + Zod на клиенте
- SQL injection: Prisma ORM, параметризованные запросы
- CORS: только разрешённые origins
- Helmet: security headers
- Rate limiting: 100 req/min на IP (nestjs/throttler)

## Монорепо (Turborepo + pnpm)

### Граф зависимостей

```
apps/mobile  → packages/types, packages/ui
apps/api     → packages/types
apps/admin   → packages/types, packages/ui
packages/ui  → packages/types
```

### Shared Types (packages/types)

Zod schemas → TypeScript types → используются и на клиенте (validation), и на сервере (DTO generation).
