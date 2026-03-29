# MedJournal

Мобильное приложение для ведения электронных журналов учёта в медицинских организациях.

## Назначение

Замена бумажных журналов и Яндекс Форм. Сотрудники заполняют журналы с телефона, записи синхронизируются с сервером. Работает офлайн.

## Журналы MVP

- Текущая и генеральная уборка
- Работа бактерицидной лампы
- Температурно-влажностный режим помещений
- Температура холодильного оборудования
- Учёт спиртосодержащих средств
- Обращение с медицинскими отходами

## Монорепо

```
apps/
  mobile/   — React Native + Expo (iOS + Android)
  api/      — NestJS backend
  admin/    — Next.js admin panel
packages/
  types/    — Shared TypeScript types + Zod schemas
  ui/       — Shared UI primitives
  config/   — ESLint, TSConfig configs
docs/       — Документация продукта
samples/    — Примеры бумажных журналов (источник доменной логики)
```

## Быстрый старт

```bash
# Установка
pnpm install

# Dev (все приложения)
pnpm dev

# Dev (только мобилка)
pnpm --filter @medjournal/mobile dev

# Dev (только api)
pnpm --filter @medjournal/api dev
```

## Документация

| Файл | Содержание |
|------|-----------|
| [product-overview.md](docs/product-overview.md) | Цель, аудитория, JTBD |
| [prd.md](docs/prd.md) | Полный PRD |
| [architecture.md](docs/architecture.md) | Техническая архитектура |
| [data-model.md](docs/data-model.md) | Модель данных |
| [mobile-ux.md](docs/mobile-ux.md) | UX, экраны, навигация |
| [offline-sync.md](docs/offline-sync.md) | Стратегия синхронизации |
| [roadmap.md](docs/roadmap.md) | Roadmap по этапам |
| [commands.md](docs/commands.md) | Команды AI-команды |
| [decision-log.md](docs/decision-log.md) | Лог архитектурных решений |

## Стек

- **Mobile**: React Native + Expo, Expo Router, Zustand, TanStack Query, React Hook Form + Zod
- **Backend**: NestJS, PostgreSQL, Prisma, JWT
- **Admin**: Next.js, shadcn/ui
- **Monorepo**: pnpm + Turborepo
