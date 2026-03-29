# Data Model — MedJournal

## Обзор сущностей

```
User ──────────────────┐
Location ──────────────┤
JournalTemplate ───────┤──► JournalEntry ──► EntryRevision
Equipment ─────────────┘         │
                                 └──► SyncQueueItem
```

## Entities

### User

```sql
User {
  id          UUID        PK
  email       VARCHAR     UNIQUE NOT NULL
  name        VARCHAR     NOT NULL
  role        ENUM        (EMPLOYEE, ADMIN) NOT NULL DEFAULT EMPLOYEE
  is_active   BOOLEAN     DEFAULT true
  created_at  TIMESTAMP   DEFAULT now()
  updated_at  TIMESTAMP
  last_login  TIMESTAMP
}
```

### Location (Помещение)

```sql
Location {
  id          UUID        PK
  name        VARCHAR     NOT NULL          -- "Процедурный кабинет №1"
  code        VARCHAR     UNIQUE            -- "proc-01"
  description TEXT
  is_active   BOOLEAN     DEFAULT true
  created_at  TIMESTAMP   DEFAULT now()
}
```

### Equipment (Оборудование — для журнала холодильников)

```sql
Equipment {
  id          UUID        PK
  name        VARCHAR     NOT NULL          -- "Холодильник Indesit"
  location_id UUID        FK → Location
  type        VARCHAR                       -- "refrigerator", "lamp"
  serial_no   VARCHAR
  is_active   BOOLEAN     DEFAULT true
}
```

### JournalTemplate (Шаблон журнала)

```sql
JournalTemplate {
  id          UUID        PK
  type        ENUM        (CLEANING, LAMP, TEMP_HUMIDITY, REFRIGERATION, ALCOHOL, WASTE)
  name        VARCHAR     NOT NULL
  description TEXT
  version     INT         DEFAULT 1
  fields      JSONB       NOT NULL          -- FieldDefinition[]
  is_active   BOOLEAN     DEFAULT true
  created_at  TIMESTAMP   DEFAULT now()
  updated_at  TIMESTAMP
}
```

**FieldDefinition (JSONB schema):**

```typescript
type FieldDefinition = {
  key: string              // уникальный ключ поля
  label: string            // отображаемое название
  type: 'text' | 'number' | 'select' | 'date' | 'time' | 'boolean' | 'computed'
  required: boolean
  order: number            // порядок отображения в форме
  placeholder?: string
  hint?: string            // подсказка под полем
  defaultValue?: unknown   // 'now' для date/time
  options?: Array<{ label: string; value: string }>  // для select
  validation?: {
    min?: number
    max?: number
    pattern?: string
    warningMin?: number    // предупреждение, не ошибка
    warningMax?: number
  }
  computedFrom?: string[]  // для computed-полей (ключи источников)
  computedFormula?: string // 'duration' | 'balance' | custom
}
```

### JournalEntry (Запись журнала)

```sql
JournalEntry {
  id              UUID        PK
  local_id        UUID        NOT NULL UNIQUE  -- генерируется на клиенте
  template_id     UUID        FK → JournalTemplate
  location_id     UUID        FK → Location
  performed_by_id UUID        FK → User
  data            JSONB       NOT NULL          -- { fieldKey: value, ... }
  status          ENUM        (DRAFT, QUEUED, SYNCED, SYNC_ERROR, CONFLICT)
  is_cancelled    BOOLEAN     DEFAULT false     -- вместо удаления
  cancelled_by_id UUID        FK → User NULL
  cancelled_at    TIMESTAMP   NULL
  created_at      TIMESTAMP   NOT NULL          -- фактическое время записи
  updated_at      TIMESTAMP
  synced_at       TIMESTAMP   NULL
  server_version  INT         DEFAULT 1         -- для конфликтов
}
```

### EntryRevision (Аудит изменений)

```sql
EntryRevision {
  id          UUID        PK
  entry_id    UUID        FK → JournalEntry
  revision    INT         NOT NULL              -- 1, 2, 3...
  data_before JSONB       NOT NULL
  data_after  JSONB       NOT NULL
  changed_by  UUID        FK → User
  changed_at  TIMESTAMP   DEFAULT now()
  reason      TEXT                              -- опциональный комментарий
}
```

### RefreshToken

```sql
RefreshToken {
  id          UUID        PK
  user_id     UUID        FK → User
  token_hash  VARCHAR     NOT NULL              -- bcrypt hash
  device_id   VARCHAR                           -- fingerprint устройства
  expires_at  TIMESTAMP   NOT NULL
  created_at  TIMESTAMP   DEFAULT now()
  is_revoked  BOOLEAN     DEFAULT false
}
```

## Поля по журналам (data JSONB schema)

### J1: Cleaning (Уборка)

```typescript
{
  cleaning_type: 'current' | 'general'  // текущая / генеральная
  time_start: string                     // "HH:mm"
  time_end: string                       // "HH:mm"
  cleaning_agent: string                 // моющее средство
  disinfectant: string                   // дезсредство
  concentration: number                  // %, концентрация
  exposure_minutes: number               // экспозиция, мин
  notes?: string
}
```

### J2: Lamp (Бактерицидная лампа)

```typescript
{
  equipment_id: string                   // FK → Equipment
  time_on: string                        // "HH:mm"
  time_off: string                       // "HH:mm"
  duration_minutes: number               // computed: time_off - time_on
  accumulated_hours: number              // накопленный ресурс (из предыдущей записи + текущее)
  notes?: string
}
```

### J3: TempHumidity (Температурно-влажностный режим)

```typescript
{
  measurement_time: string               // "HH:mm"
  temperature: number                    // °C
  humidity: number                       // %
  notes?: string
}
```

### J4: Refrigeration (Холодильное оборудование)

```typescript
{
  equipment_id: string                   // FK → Equipment
  temp_morning: number                   // °C, утро
  temp_evening: number                   // °C, вечер
  notes?: string
}
```

### J5: Alcohol (Спиртосодержащие средства)

```typescript
{
  substance_name: string                 // наименование препарата
  incoming_ml: number                    // приход, мл (0 если нет)
  outgoing_ml: number                    // расход, мл (0 если нет)
  balance_ml: number                     // computed: prev_balance + incoming - outgoing
  purpose: string                        // цель использования
  notes?: string
}
```

### J6: Waste (Медицинские отходы)

```typescript
{
  waste_class: 'A' | 'B' | 'C' | 'D'   // класс отхода
  waste_type: string                     // наименование
  quantity_kg: number                    // масса, кг
  container_count: number                // количество контейнеров
  collection_point: string               // место сбора
  disposal_method: string                // способ обезвреживания
  notes?: string
}
```

## Индексы (PostgreSQL)

```sql
-- Основные выборки
CREATE INDEX idx_entry_template ON JournalEntry(template_id);
CREATE INDEX idx_entry_location ON JournalEntry(location_id);
CREATE INDEX idx_entry_performed_by ON JournalEntry(performed_by_id);
CREATE INDEX idx_entry_created_at ON JournalEntry(created_at DESC);
CREATE INDEX idx_entry_status ON JournalEntry(status);
CREATE INDEX idx_entry_local_id ON JournalEntry(local_id);

-- Composite для типичных фильтров
CREATE INDEX idx_entry_filter ON JournalEntry(template_id, location_id, created_at DESC);
```

## Seed Data (dev/staging)

- 1 Admin user
- 5 Employee users
- 10 Locations
- 3 Equipment (холодильники, лампы)
- 6 JournalTemplates (по одному на каждый тип)
- ~50 JournalEntries для демонстрации истории
