# API Spec — MedJournal

Base URL: `{API_URL}/api/v1`
Auth: `Authorization: Bearer {accessToken}` (все endpoints, кроме /auth/*)

## Auth

### POST /auth/login
```json
Request:  { "email": "user@org.ru", "password": "secret" }
Response: { "accessToken": "...", "refreshToken": "...", "user": { ...User } }
Errors:   401 — неверные credentials
```

### POST /auth/refresh
```json
Request:  { "refreshToken": "..." }
Response: { "accessToken": "...", "refreshToken": "..." }
Errors:   401 — expired / revoked
```

### POST /auth/logout
```json
Request:  { "refreshToken": "..." }
Response: 204 No Content
```

---

## Users [ADMIN]

### GET /users
```
Query: ?role=EMPLOYEE&isActive=true&page=1&limit=20
Response: { data: User[], total, page, limit }
```

### POST /users
```json
Request:  { "email", "name", "password", "role" }
Response: User
Errors:   409 — email already exists
```

### GET /users/:id
```
Response: User
```

### PATCH /users/:id
```json
Request:  { "name"?, "role"?, "isActive"? }
Response: User
```

---

## Locations [ADMIN write, ALL read]

### GET /locations
```
Query: ?isActive=true
Response: Location[]
```

### POST /locations [ADMIN]
```json
Request:  { "name", "code"?, "description"? }
Response: Location
```

### PATCH /locations/:id [ADMIN]
### DELETE /locations/:id [ADMIN] (soft delete)

---

## Equipment [ADMIN write, ALL read]

### GET /equipment
```
Query: ?locationId=&type=&isActive=true
Response: Equipment[]
```

### POST /equipment [ADMIN]
### PATCH /equipment/:id [ADMIN]

---

## Templates [ADMIN write, ALL read]

### GET /templates
```
Query: ?isActive=true
Response: JournalTemplate[]
```

### GET /templates/:id
```
Response: JournalTemplate (с полными fields)
```

### POST /templates [ADMIN]
### PATCH /templates/:id [ADMIN]

---

## Entries

### GET /entries [EMPLOYEE — свои, ADMIN — все]
```
Query: ?templateId=&locationId=&performedById=&from=&to=&status=&search=&page=1&limit=20
Response: { data: JournalEntry[], total, page, limit }
```

### POST /entries [EMPLOYEE, ADMIN]
```json
Request: {
  "localId": "uuid",
  "templateId": "uuid",
  "locationId": "uuid",
  "equipmentId"?: "uuid",
  "data": { ... },
  "createdAt": "ISO8601"
}
Response: JournalEntry (201)
Errors:   409 — localId already exists (idempotent)
```

### GET /entries/:id [owner or ADMIN]
```
Response: JournalEntry
```

### PATCH /entries/:id [owner or ADMIN]
```json
Request:  { "data": { ... }, "reason"?: "..." }
Response: JournalEntry
Side-effect: creates EntryRevision
```

### DELETE /entries/:id → PATCH isCancelled=true [ADMIN only]

### GET /entries/:id/revisions [owner or ADMIN]
```
Response: EntryRevision[]
```

---

## Sync

### POST /sync/push [EMPLOYEE, ADMIN]
```json
Request: {
  "entries": [
    {
      "localId": "uuid",
      "templateId": "uuid",
      "locationId": "uuid",
      "data": { ... },
      "createdAt": "ISO8601",
      "updatedAt": "ISO8601"
    }
  ]
}
Response: {
  "accepted": [{ "localId": "...", "serverId": "..." }],
  "conflicts": [{ "localId": "...", "serverVersion": { ... } }],
  "errors":    [{ "localId": "...", "reason": "..." }]
}
```

---

## Exports [ADMIN, EMPLOYEE — свои данные]

### POST /exports/generate
```json
Request: {
  "templateId": "uuid",
  "from": "2026-03-01T00:00:00Z",
  "to": "2026-03-31T23:59:59Z",
  "locationId"?: "uuid",
  "userId"?: "uuid",
  "format": "pdf" | "xlsx"
}
Response: { "url": "/exports/download/uuid", "filename": "...", "generatedAt": "..." }
```

### GET /exports/download/:id
```
Response: binary file (Content-Disposition: attachment)
```

---

## Health

### GET /health
```json
Response: { "status": "ok", "db": "connected", "timestamp": "..." }
```

---

## Pagination

Все списковые endpoints используют:
```
?page=1&limit=20
Response: { "data": [...], "total": 142, "page": 1, "limit": 20, "totalPages": 8 }
```

## Errors

```json
{
  "statusCode": 400,
  "message": "Validation failed",
  "errors": [
    { "field": "email", "message": "Введите корректный email" }
  ]
}
```

| Code | Значение |
|------|---------|
| 400 | Bad Request — ошибки валидации |
| 401 | Unauthorized — нет токена или истёк |
| 403 | Forbidden — нет прав |
| 404 | Not Found |
| 409 | Conflict — дубликат (localId, email) |
| 422 | Unprocessable — бизнес-логика |
| 500 | Server Error |
