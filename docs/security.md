# Security — MedJournal

## Аутентификация

- **Метод:** Email + Password (bcrypt, 12 rounds)
- **Токены:** JWT (HMAC-SHA256 для MVP)
  - Access token: 15 минут
  - Refresh token: 30 дней, хранится в БД (hashed)
- **Хранение на клиенте:** expo-secure-store (iOS Keychain / Android Keystore)
- **Logout:** инвалидирует refresh token в БД

## Refresh Flow

```
[Mobile] → POST /auth/refresh { refreshToken }
[API]    → проверяет hash в RefreshToken таблице
         → если valid и not expired → выдаёт новый access + refresh
         → старый refresh token инвалидируется (rotation)
```

## RBAC

```typescript
enum Role { EMPLOYEE = 'employee', ADMIN = 'admin' }

// Каждый endpoint декорирован:
@Roles(Role.ADMIN)           // только admin
@Roles(Role.EMPLOYEE, Role.ADMIN)  // оба

// Employee-записи: дополнительная проверка ownership
if (role === 'employee' && entry.performed_by_id !== user.id) {
  throw new ForbiddenException()
}
```

## API Security

- **HTTPS:** обязателен на prod (TLS 1.2+)
- **CORS:** только разрешённые origins (env: CORS_ORIGINS)
- **Helmet:** security headers (X-Frame-Options, CSP, etc.)
- **Rate limiting:** 100 req/min на IP (nestjs/throttler)
- **Input validation:** class-validator на всех DTO + Zod на клиенте
- **SQL injection:** Prisma ORM (параметризованные запросы, нет raw SQL)
- **XSS:** React Native не рендерит HTML, Admin использует Next.js (escaping by default)

## Данные

- **Персональные данные:** ФИО пользователей, данные журналов
- **Шифрование в покое:** SQLite (SQLCipher) на клиенте
- **Шифрование в транзите:** HTTPS
- **Retention:** данные хранятся согласно требованиям организации (не удаляются автоматически)

## Audit Trail

- Каждое изменение записи → EntryRevision (data_before, data_after, user, timestamp)
- Доступно Admin через /admin/audit-log
- Не удаляется

## Переменные окружения

- Все секреты — через .env (не коммитятся в git)
- .env.example — шаблон без реальных значений
- Dev/Staging/Prod — отдельные конфиги

## Устаревшие сессии

- Refresh token rotation: при каждом refresh — новый token, старый инвалидируется
- Обнаружение reuse: если старый refresh token используется повторно → инвалидируются все токены пользователя (возможный hijack)
- logout from device: DELETE /auth/logout → инвалидирует только текущий device token

## Post-MVP Security

- RS256 для JWT (asymmetric)
- Биометрическая аутентификация
- Certificate pinning (для мобильного приложения)
- Audit log для admin-действий
- GDPR compliance (если потребуется)
