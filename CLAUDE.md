# MedJournal — CLAUDE.md

## Контекст проекта

Это монорепозиторий **MedJournal** — мобильного приложения для цифровых журналов учёта в медицинских организациях.

## Стек

| Слой | Технологии |
|------|-----------|
| Mobile | React Native + Expo, TypeScript, Expo Router, Zustand, TanStack Query, React Hook Form, Zod |
| Backend | NestJS, TypeScript, PostgreSQL, Prisma, JWT + Refresh Tokens, RBAC |
| Admin | Next.js, TypeScript, shadcn/ui |
| Monorepo | pnpm + Turborepo |

## Структура

```
apps/mobile     — Expo приложение
apps/api        — NestJS backend
apps/admin      — Next.js admin panel
packages/types  — Shared TypeScript types
packages/ui     — Shared UI primitives
packages/config — ESLint, TSConfig, общие конфиги
```

## Роли

- `EMPLOYEE` — заполняет журналы, видит свои записи
- `ADMIN` — видит всё, управляет шаблонами и пользователями

## Журналы MVP

1. Текущая и генеральная уборка
2. Работа бактерицидной лампы
3. Температурно-влажностный режим помещений
4. Температура холодильного оборудования
5. Учёт спиртосодержащих средств
6. Обращение с медицинскими отходами

## Ключевые архитектурные принципы

- **Config-driven журналы** — новые журналы добавляются через шаблоны без кода
- **Offline-first** — всё локально, синхронизация фоновая
- **Audit trail** — каждое изменение записи логируется
- **RBAC** — доступ через роли, не хардкод

## Документация

Вся документация в `docs/`. Читай `docs/product-overview.md` для старта.

## Команды (natural language → action)

Пользователь описывает задачу обычным языком. Ты интерпретируешь как команду и выполняешь.
Полный список в `docs/commands.md`.

## Принятые решения

Все архитектурные решения зафиксированы в `docs/decision-log.md`.

## Важно

- Не спрашивай пользователя про стек, архитектуру, UX — решай сам
- Делай минимально необходимое для MVP
- Фиксируй допущения в decision-log.md
- При изменении модели данных — обновляй docs/data-model.md
