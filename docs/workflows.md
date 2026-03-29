# Workflows — MedJournal AI Team

## WF-01: Idea → PRD

```
1. PM получает идею от пользователя
2. PM формулирует проблему (JTBD)
3. PM определяет, входит ли в MVP
4. PM пишет user stories и acceptance criteria
5. Architect оценивает техническую сложность
6. PM обновляет prd.md и backlog
7. → WF-02
```

## WF-02: PRD → Architecture

```
1. Architect читает PRD и acceptance criteria
2. Architect оценивает влияние на data model
3. Architect проектирует API endpoints
4. Architect обновляет architecture.md и data-model.md
5. Architect фиксирует решение в decision-log.md
6. → WF-03
```

## WF-03: Architecture → Tasks

```
1. PM декомпозирует на задачи по ролям
2. Backend: API endpoint, DB migration
3. Frontend: экран, компоненты, интеграция
4. QA: test cases, edge cases
5. DevOps: если нужны инфраструктурные изменения
6. PM расставляет зависимости и порядок
7. → WF-04
```

## WF-04: Task → Implementation

```
1. Backend пишет migration + schema (если нужно)
2. Backend пишет DTO, сервис, контроллер
3. Backend пишет seed data (если нужно)
4. Frontend реализует компонент / экран
5. Frontend интегрирует с API (TanStack Query)
6. Frontend добавляет offline-support (SQLite)
7. → WF-05
```

## WF-05: Implementation → QA

```
1. QA проверяет happy path по acceptance criteria
2. QA проверяет offline-сценарий
3. QA проверяет edge cases (пустые поля, длинные строки, офлайн)
4. QA пишет автотест (Jest) для критичных путей
5. Найден баг → → WF-Bugfix
6. Всё OK → → WF-06
```

## WF-06: QA → Release

```
1. DevOps проверяет .env, конфиги, health endpoint
2. DevOps запускает build (pnpm build)
3. DevOps создаёт release notes
4. PM проверяет acceptance criteria всех включённых задач
5. Release: deploy API → Expo publish → Admin deploy
```

## WF-NewJournal: Добавление нового журнала

```
1. PM получает запрос "добавь журнал X"
2. PM проверяет examples/ на наличие образца
3. Samples analyst извлекает поля и структуру
4. Architect создаёт JournalTemplate (type, name, fields)
5. Backend: добавляет seed для нового template
6. Frontend: DynamicForm рендерит автоматически
7. QA: проверяет форму, валидацию, экспорт
8. Если нужен кастомный логик (вычисляемые поля) → Backend пишет ComputePlugin
```

## WF-UXImprovement: Улучшение UX

```
1. UX получает запрос или сам находит проблему
2. UX описывает текущее состояние (AS-IS)
3. UX формулирует проблему
4. UX предлагает 2–3 решения с trade-offs
5. UX выбирает лучшее (минимум сложности, максимум ценности)
6. Frontend реализует
7. UX проверяет результат
```

## WF-Bugfix: Исправление бага

```
1. QA или пользователь описывает баг
2. Architect определяет корневую причину
3. Backend / Frontend исправляет
4. QA пишет регрессионный тест
5. Fix включается в ближайший release
```

## WF-ChangeRequest: Изменение требований

```
1. Пользователь описывает изменение
2. PM оценивает: в рамках текущего scope или нет?
   ├── В рамках → PM обновляет PRD, продолжает WF-02
   └── За рамками → PM фиксирует как Post-MVP, обновляет roadmap
3. Architect оценивает impact на текущую архитектуру
4. Если breaking change → фиксируется в decision-log.md
5. Выполняется WF-02 → WF-03 → WF-04 → WF-05
```
