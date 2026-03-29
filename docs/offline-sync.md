# Offline Sync — MedJournal

## Принцип: Offline-First

Приложение работает полностью без сети. Синхронизация — фоновый процесс.

## Статусы записи

```
DRAFT       — создана локально, не готова к отправке (не используется в MVP, зарезервировано)
QUEUED      — готова к отправке, ждёт сети
SYNCED      — успешно отправлена на сервер
SYNC_ERROR  — ошибка при отправке (сеть/сервер)
CONFLICT    — конфликт с версией на сервере
```

## Жизненный цикл записи

```
[Пользователь создаёт запись]
         ↓
   SQLite INSERT (local_id = UUID, status = QUEUED)
         ↓
   UI показывает запись мгновенно
         ↓
   SyncEngine проверяет соединение
    ├── Есть сеть → POST /sync/push
    │      ├── 201 Created → status = SYNCED, server_id сохранён
    │      └── Conflict  → status = CONFLICT, conflict_data сохранён
    └── Нет сети → stays QUEUED
         ↓
   При появлении сети → автоматическая отправка очереди
```

## SyncEngine (мобилка)

```typescript
class SyncEngine {
  // Запускается при:
  // - старте приложения
  // - появлении сетевого соединения (NetInfo event)
  // - ручном trigger пользователем
  // - каждые 5 минут (background task)

  async sync(): Promise<SyncResult> {
    const queued = await db.getQueuedEntries()
    if (queued.length === 0) return { synced: 0, errors: 0 }

    const result = await api.syncPush(queued)

    for (const accepted of result.accepted) {
      await db.updateEntry(accepted.local_id, {
        status: 'SYNCED',
        synced_at: new Date()
      })
    }

    for (const conflict of result.conflicts) {
      await db.updateEntry(conflict.local_id, {
        status: 'CONFLICT',
        conflict_data: conflict.server_version
      })
    }

    for (const error of result.errors) {
      await db.incrementRetryCount(error.local_id)
      if (error.retry_count > 5) {
        await db.updateEntry(error.local_id, { status: 'SYNC_ERROR' })
      }
    }
  }
}
```

## Batch Sync API

**POST /sync/push**

```typescript
Request:
{
  entries: Array<{
    local_id: string    // UUID генерируется на клиенте
    template_id: string
    location_id: string
    data: Record<string, unknown>
    created_at: string  // ISO8601
    updated_at: string
  }>
}

Response:
{
  accepted: Array<{ local_id: string; server_id: string }>
  conflicts: Array<{ local_id: string; server_version: EntryData }>
  errors:    Array<{ local_id: string; reason: string }>
}
```

## Стратегия разрешения конфликтов

**Server-wins для MVP** с сохранением локальной версии:

```
Конфликт возникает когда:
  - Та же запись (по local_id) была изменена на сервере после последней синхронизации клиента

При конфликте:
  1. Сервер отклоняет push → возвращает свою версию
  2. Клиент сохраняет запись со статусом CONFLICT
  3. Пользователь видит предупреждение в UI
  4. Пользователь может:
     a. Принять серверную версию → overwrite local
     b. Повторно отправить локальную → Admin подтверждает
```

В большинстве сценариев конфликты не возникают (один сотрудник работает с конкретным набором записей). Конфликт возможен только при одновременной работе с одной записью с разных устройств.

## Локальное хранилище (SQLite)

```sql
CREATE TABLE local_entries (
  id           TEXT PRIMARY KEY,   -- UUID (local_id)
  template_id  TEXT NOT NULL,
  location_id  TEXT NOT NULL,
  data         TEXT NOT NULL,      -- JSON
  status       TEXT NOT NULL DEFAULT 'QUEUED',
  server_id    TEXT,               -- заполняется после SYNCED
  retry_count  INTEGER DEFAULT 0,
  conflict_data TEXT,              -- JSON серверной версии при CONFLICT
  created_at   TEXT NOT NULL,
  updated_at   TEXT NOT NULL,
  synced_at    TEXT
);

CREATE TABLE local_templates (
  id           TEXT PRIMARY KEY,
  data         TEXT NOT NULL,      -- JSON полного шаблона
  cached_at    TEXT NOT NULL
);

CREATE TABLE local_locations (
  id           TEXT PRIMARY KEY,
  data         TEXT NOT NULL,
  cached_at    TEXT NOT NULL
);
```

## UX Offline

| Ситуация | Поведение |
|----------|-----------|
| Нет сети при открытии | Banner "Офлайн режим" вверху, функционал сохранён |
| Создание записи без сети | Запись создаётся мгновенно, badge ⏳ |
| Появилась сеть | Автосинхронизация, badge меняется на ✓ |
| SYNC_ERROR | Badge ❌, подсказка "Нажмите для повторной попытки" |
| CONFLICT | Badge ⚠️, подсказка "Требует вашего внимания" |

## Защита данных

- Все локальные записи хранятся в SQLite с шифрованием (expo-sqlite + SQLCipher)
- При logout — токены удаляются, данные остаются (recovery при следующем входе)
- При смене пользователя на том же устройстве — QUEUED записи предыдущего пользователя сначала синхронизируются

## Background Sync

Используется `expo-background-fetch`:
- Интервал: минимальный системный (iOS ~15 мин, Android ~15 мин)
- При активном приложении: каждые 5 минут через setInterval
- При появлении сети: мгновенно через NetInfo eventListener
