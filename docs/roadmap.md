# Roadmap — MedJournal

## Этап 1: Foundation (Недели 1–4)

**Цель:** Рабочий скелет системы, готовый к наполнению функциональностью.

### Deliverables

- [x] Monorepo setup (pnpm + Turborepo)
- [ ] packages/types — базовые типы и Zod schemas
- [ ] apps/api — NestJS skeleton, auth, health
- [ ] apps/api — PostgreSQL + Prisma schema (все сущности)
- [ ] apps/api — seed data (admin user, locations, templates, sample entries)
- [ ] apps/mobile — Expo skeleton, навигация (Expo Router tabs)
- [ ] apps/mobile — Auth flow (login, token storage, refresh)
- [ ] apps/mobile — Базовый экран создания записи (1-2 журнала)
- [ ] apps/mobile — SQLite integration (offline storage)
- [ ] apps/admin — Next.js skeleton, auth, базовые страницы

### Acceptance Criteria

- Сотрудник может залогиниться в мобилке
- Может создать запись в журнале (онлайн)
- Запись сохраняется в PostgreSQL
- API защищён JWT

---

## Этап 2: MVP (Недели 5–10)

**Цель:** Полнофункциональное приложение с офлайн-режимом, историей, экспортом.

### Deliverables

- [ ] Все 6 журналов с правильными полями
- [ ] Offline-first: SQLite, SyncEngine, очередь, статусы
- [ ] История записей с фильтрами (дата, журнал, помещение)
- [ ] Поиск
- [ ] Редактирование записей с audit trail
- [ ] EntryRevision API + UI просмотра изменений
- [ ] Экспорт PDF (Puppeteer)
- [ ] Экспорт XLSX (ExcelJS)
- [ ] Admin panel: пользователи, журналы, экспорт, audit log
- [ ] Управление помещениями и оборудованием (CRUD)
- [ ] UX офлайна: статусы, синхронизация, конфликты

### Acceptance Criteria

- Все 6 журналов работают на iOS и Android
- Запись создаётся без сети, синхронизируется при появлении
- Сотрудник редактирует свою запись, видна история изменений
- Admin скачивает PDF журнала за месяц
- XLSX отчёт соответствует структуре бумажного журнала

---

## Этап 3: Post-MVP (Недели 11–16+)

**Цель:** Зрелый продукт с расширенными возможностями.

### Deliverables

- [ ] Журнал аварийных ситуаций (7-й тип)
- [ ] Push-уведомления: напоминания о незаполненных журналах
- [ ] Биометрическая аутентификация (Face ID / Touch ID)
- [ ] Фото-вложения к записям
- [ ] Подпись пальцем (digital signature)
- [ ] Расширенная аналитика (dashboard с графиками)
- [ ] Роль Manager / Supervisor (просмотр своего отдела)
- [ ] Конструктор шаблонов в UI (Admin panel)
- [ ] QR-код помещения (быстрое создание записи)
- [ ] Мультиорганизационность (SaaS)
- [ ] Интеграции с МИС (HL7 FHIR или custom)
- [ ] Scheduled journal reminders (напоминания по расписанию)
- [ ] Dark mode
- [ ] Accessible UX (для людей с ограниченными возможностями)

---

## Текущий статус: Этап 1, Week 0

Создана документация, репозиторий инициализирован.
Следующий шаг: создание packages/types и apps/api skeleton.
