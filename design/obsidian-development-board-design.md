# Obsidian Development Board — Technical Design

> **Generated:** 2026-05-02
> **Agent:** the-planner
> **Source:** notes/summary-requirements.md
> **Confidence:** 0.92 (IMPORTANT — within threshold)
> **Stack:** Obsidian API · TypeScript · React · dnd-kit · Zustand · Mermaid

---

## 1. ARCHITECTURE — Dataflow Diagram

```
╔══════════════════════════════════════════════════════════════════════════╗
║                          OBSIDIAN VAULT (sandbox)                        ║
║                                                                          ║
║   ┌─────────────────────────────────────────────────────────────────┐   ║
║   │                    /tasks/  (configured folder)                  │   ║
║   │                                                                  │   ║
║   │   TSK-001 - Setup projeto.md                                     │   ║
║   │   TSK-002 - Configurar S3.md                                     │   ║
║   │   TSK-042 - Revisar PR.md                                        │   ║
║   │   ...                                                            │   ║
║   │                                                                  │   ║
║   │   /archive/2026/05/TSK-003 - Concluido.md                       │   ║
║   └─────────────────────────────────────────────────────────────────┘   ║
║             │ read/write via Obsidian API (vault.read / vault.modify)   ║
╚═════════════│════════════════════════════════════════════════════════════╝
              │
              ▼
╔══════════════════════════════════════════════════════════════════════════╗
║                          PLUGIN CORE                                     ║
║                                                                          ║
║  ┌─────────────┐    ┌──────────────┐    ┌────────────────────────────┐  ║
║  │ VaultWatcher│───▶│ TaskParser   │───▶│ TaskValidator (3-layer)    │  ║
║  │ (file events)│   │ (frontmatter)│    │ Schema · Business · State  │  ║
║  └─────────────┘    └──────────────┘    └────────────┬───────────────┘  ║
║                                                       │                  ║
║                                                       ▼                  ║
║  ┌─────────────────────────────────────────────────────────────────┐    ║
║  │                    ZUSTAND STORE                                 │    ║
║  │  tasks[] · filters · modal · board columns · context(Work/Life) │    ║
║  └──────────────────────────┬──────────────────────────────────────┘    ║
║                             │                                            ║
╚═════════════════════════════│════════════════════════════════════════════╝
                              │
                              ▼
╔══════════════════════════════════════════════════════════════════════════╗
║                          REACT UI LAYER                                  ║
║                                                                          ║
║  ┌──────────────────────────────────────────────────────────────────┐   ║
║  │                      BoardView (root)                             │   ║
║  │  ┌──────────┐  ┌────────┐  ┌────────────┐  ┌────┐  ┌─────────┐ │   ║
║  │  │ Backlog  │  │ To Do  │  │ In Progress│  │Done│  │ Blocked │ │   ║
║  │  │          │  │        │  │  ⏱ N days  │  │    │  │  🔴     │ │   ║
║  │  │ [Card]   │  │ [Card] │  │  [Card]    │  │    │  │  [Card] │ │   ║
║  │  └──────────┘  └────────┘  └────────────┘  └────┘  └─────────┘ │   ║
║  │                    ↑ dnd-kit drag & drop ↑                       │   ║
║  └──────────────────────────────────────────────────────────────────┘   ║
║          │                                          │                    ║
║          ▼                                          ▼                    ║
║  ┌────────────────────┐                  ┌─────────────────────────┐    ║
║  │   TaskModal        │                  │   FilterBar             │    ║
║  │ (create / edit)    │                  │ Work | Life | Priority  │    ║
║  │ - title/desc/tags  │                  │ Status | Type | Tag     │    ║
║  │ - story points     │                  └─────────────────────────┘    ║
║  │ - energy level     │                                                  ║
║  │ - parent/children  │                  ┌─────────────────────────┐    ║
║  │ - comments         │                  │ QuickCapture            │    ║
║  └────────────────────┘                  │ (Command Palette → Backlog)  │
║                                          └─────────────────────────┘    ║
╚══════════════════════════════════════════════════════════════════════════╝
              │
              ▼
╔══════════════════════════════════════════════════════════════════════════╗
║                          WRITE-BACK LAYER                                ║
║                                                                          ║
║   TaskSerializer ──▶ frontmatter YAML update ──▶ vault.modify(file)     ║
║   ArchiveService ──▶ vault.rename(file, archive/YYYY/MM/)               ║
║   IDGenerator    ──▶ TSK-{padded 3 digits} sequence                     ║
║   ReportService  ──▶ Mermaid diagrams (burndown / flow)                 ║
║                                                                          ║
╚══════════════════════════════════════════════════════════════════════════╝
```

**Data flow summary:**

```
User Action
  └─▶ React UI Event
        └─▶ Zustand Action (optimistic update)
              └─▶ TaskSerializer
                    └─▶ Obsidian API (vault.modify)
                          └─▶ VaultWatcher re-reads if external change
```

---

## 2. COMPONENTS — Module Definitions

### 2.1 `VaultWatcher`

| Attribute | Value |
|-----------|-------|
| Purpose | Monitor the configured sandbox folder for file events |
| Trigger | `vault.on('create' / 'modify' / 'delete')` |
| Output | Emits parsed `Task` objects to Zustand store |
| Scope | Only files matching `tasks/**/*.md` inside sandbox |
| Note | Debounce 300 ms to avoid write-storm during drag-drop |

### 2.2 `TaskParser`

| Attribute | Value |
|-----------|-------|
| Purpose | Parse frontmatter YAML from `.md` files into `Task` TypeScript objects |
| Input | Raw markdown string (`string`) |
| Output | `Task` object or `ParseError` |
| Library | `gray-matter` (zero-dependency, lightweight) |
| Behavior | Body content (below frontmatter) is preserved for rich markdown |

### 2.3 `TaskValidator` (3-layer — see Section 4)

| Attribute | Value |
|-----------|-------|
| Purpose | Ensure task integrity at schema, business and state-transition levels |
| Input | Parsed `Task` object |
| Output | `ValidationResult` (valid + warnings, or invalid + errors) |

### 2.4 `TaskSerializer`

| Attribute | Value |
|-----------|-------|
| Purpose | Convert `Task` object back to frontmatter YAML + body and write to vault |
| Input | `Task` object + optional body markdown |
| Output | `vault.modify(file, content)` call |
| Behavior | Never overwrites body unless explicitly edited in modal |

### 2.5 `IDGenerator`

| Attribute | Value |
|-----------|-------|
| Purpose | Generate unique, stable, sortable task IDs |
| Format | `TSK-{NNN}` (e.g. `TSK-001`, `TSK-042`) |
| Strategy | Reads existing IDs from store, increments max + 1 |
| File name | `TSK-042 - Titulo da Tarefa.md` |

### 2.6 `ArchiveService`

| Attribute | Value |
|-----------|-------|
| Purpose | Physically move done/archived tasks to time-based subfolders |
| Target path | `{sandbox}/archive/YYYY/MM/TSK-NNN - Title.md` |
| API | `vault.rename(file, newPath)` |
| Restore | Move file back to `{sandbox}/` and update `archived: false` |

### 2.7 Zustand Store (`useBoardStore`)

| Attribute | Value |
|-----------|-------|
| Purpose | Central reactive state for the entire plugin UI |
| State slices | `tasks`, `filters`, `activeModal`, `activeContext`, `columnOrder` |
| Actions | `loadTasks`, `moveTask`, `createTask`, `updateTask`, `deleteTask`, `archiveTask`, `setFilter`, `setContext` |
| Middleware | `immer` (structural updates without mutation) |

### 2.8 `BoardView` (React root)

| Attribute | Value |
|-----------|-------|
| Purpose | Render the 5-column Kanban board |
| Columns | Backlog · To Do · In Progress · Done · Blocked |
| DnD | `@dnd-kit/core` + `@dnd-kit/sortable` |
| Features | Column story-point totals, In Progress day counter, overdue highlight |

### 2.9 `TaskModal`

| Attribute | Value |
|-----------|-------|
| Purpose | Floating modal for create and edit — stays within board view |
| Trigger | Click on card (edit) or Command Palette (create) |
| Sections | Metadata · Description (markdown) · Comments · Children checklist |
| Constraint | Parent cannot be moved to Done if children are pending (enforced here) |

### 2.10 `FilterBar`

| Attribute | Value |
|-----------|-------|
| Purpose | Context switcher + multi-field filter controls |
| Filters | Context (Work/Life), Status, Priority, Type, Tag, ID, Story Points |
| Behavior | Filters are composed (AND logic), stored in Zustand |

### 2.11 `QuickCapture`

| Attribute | Value |
|-----------|-------|
| Purpose | Command Palette command to create a task with only a title |
| Output | New `.md` file in sandbox with `status: Backlog` |
| UX | Single input prompt — no modal needed |

### 2.12 `ReportService`

| Attribute | Value |
|-----------|-------|
| Purpose | Generate Mermaid diagrams embedded in Obsidian notes |
| Diagrams | Kanban flow snapshot · Burndown (optional, post-MVP) |
| Output | Markdown string with `mermaid` fenced code block |

---

## 3. SCHEMAS — TypeScript Models

### 3.1 Core Task Model

```typescript
// src/types/task.ts

export type TaskStatus = 'Backlog' | 'To Do' | 'In Progress' | 'Done' | 'Blocked';
export type TaskType   = 'Bug' | 'Feature' | 'Improvement' | 'Task';
export type Priority   = 'Low' | 'Medium' | 'High' | 'Critical';
export type EnergyLevel = 'Low' | 'Medium' | 'High';
export type Context    = 'Work' | 'Life';

export interface TaskComment {
  text: string;
  createdAt: string; // ISO-8601 date string
}

export interface Task {
  // Identity
  id: string;                     // "TSK-042"
  title: string;                  // plain text

  // Workflow
  status: TaskStatus;
  blocked: boolean;

  // Classification
  type: TaskType;
  priority: Priority;
  context: Context;
  tags: string[];

  // Effort
  storyPoints: number | null;     // null = not estimated
  energyLevel: EnergyLevel | null;

  // Dates
  createdAt: string;              // ISO-8601
  dueDate: string | null;        // ISO-8601 or null
  inProgressSince: string | null; // ISO-8601 — set when moved to In Progress

  // Hierarchy
  parentId: string | null;        // "TSK-010" or null
  childIds: string[];             // ["TSK-043", "TSK-044"]

  // Content
  comments: TaskComment[];
  bodyMarkdown: string;           // everything below the frontmatter

  // Lifecycle
  archived: boolean;
  archivedAt: string | null;      // ISO-8601 or null

  // Vault
  filePath: string;               // relative path inside vault
}
```

### 3.2 Frontmatter YAML Contract

```typescript
// src/types/frontmatter.ts
// This is the exact shape serialized to/from YAML

export interface TaskFrontmatter {
  id: string;
  title: string;
  status: string;
  type: string;
  priority: string;
  context: string;
  tags: string[];
  story_points: number | null;
  energy_level: string | null;
  created_at: string;
  due_date: string | null;
  in_progress_since: string | null;
  blocked: boolean;
  parent: string | null;
  children: string[];
  archived: boolean;
  archived_at: string | null;
  comments: Array<{ text: string; created_at: string }>;
}
```

### 3.3 Validation Types

```typescript
// src/types/validation.ts

export interface ValidationError {
  field: string;
  message: string;
  severity: 'error' | 'warning';
}

export interface ValidationResult {
  valid: boolean;
  errors: ValidationError[];
  warnings: ValidationError[];
}
```

### 3.4 Store State

```typescript
// src/store/types.ts

export interface FilterState {
  context: Context | 'All';
  status: TaskStatus | 'All';
  priority: Priority | 'All';
  type: TaskType | 'All';
  tags: string[];
  searchQuery: string;
}

export interface BoardState {
  tasks: Task[];
  filters: FilterState;
  activeContext: Context | 'All';
  modalTaskId: string | null;      // null = modal closed
  isLoading: boolean;
  error: string | null;
}
```

### 3.5 Plugin Settings

```typescript
// src/types/settings.ts

export interface DevBoardSettings {
  sandboxFolder: string;           // e.g. "tasks"
  archiveFolder: string;           // e.g. "tasks/archive"
  defaultContext: Context;
  defaultType: TaskType;
  defaultPriority: Priority;
  showStoryPoints: boolean;
  showEnergyLevel: boolean;
}

export const DEFAULT_SETTINGS: DevBoardSettings = {
  sandboxFolder: 'tasks',
  archiveFolder: 'tasks/archive',
  defaultContext: 'Work',
  defaultType: 'Task',
  defaultPriority: 'Medium',
  showStoryPoints: true,
  showEnergyLevel: false,          // Post-MVP flag
};
```

---

## 4. VALIDATION — 3-Layer Strategy

```
┌─────────────────────────────────────────────────────────────────────────┐
│                    VALIDATION PIPELINE                                   │
│                                                                          │
│   Raw YAML string                                                        │
│        │                                                                 │
│        ▼                                                                 │
│  ┌─────────────────────────────────────────────────────────────────┐    │
│  │  LAYER 1 — SCHEMA VALIDATION                                     │    │
│  │  "Does the data have the right shape and types?"                 │    │
│  │                                                                  │    │
│  │  • Required fields present: id, title, status, type, priority   │    │
│  │  • Enum values in allowed set (TaskStatus, Priority, etc.)      │    │
│  │  • Date fields are valid ISO-8601 strings                       │    │
│  │  • Arrays are arrays, booleans are booleans                     │    │
│  │  • story_points is number or null, not a string                 │    │
│  │                                                                  │    │
│  │  FAIL → ParseError thrown, task NOT loaded into store           │    │
│  └──────────────────────────────┬──────────────────────────────────┘    │
│                                 │ PASS                                   │
│                                 ▼                                        │
│  ┌─────────────────────────────────────────────────────────────────┐    │
│  │  LAYER 2 — BUSINESS RULES VALIDATION                             │    │
│  │  "Does the data make sense according to domain logic?"           │    │
│  │                                                                  │    │
│  │  • due_date >= created_at (no past deadlines at creation)       │    │
│  │  • parent task must exist in store (referential integrity)      │    │
│  │  • archived tasks cannot have status other than Done            │    │
│  │  • blocked tasks should have status === 'Blocked'               │    │
│  │  • in_progress_since only set when status === 'In Progress'     │    │
│  │  • energy_level must be set if showEnergyLevel setting is on    │    │
│  │                                                                  │    │
│  │  FAIL → ValidationWarning added, task still loaded (degraded)  │    │
│  └──────────────────────────────┬──────────────────────────────────┘    │
│                                 │ PASS                                   │
│                                 ▼                                        │
│  ┌─────────────────────────────────────────────────────────────────┐    │
│  │  LAYER 3 — STATE-TRANSITION VALIDATION                           │    │
│  │  "Is this status change allowed at this moment?"                 │    │
│  │                                                                  │    │
│  │  Allowed transitions:                                            │    │
│  │    Backlog   → To Do, Blocked                                   │    │
│  │    To Do     → In Progress, Backlog, Blocked                    │    │
│  │    In Progress → Done*, Blocked, To Do                          │    │
│  │    Blocked   → To Do, In Progress (unblock first)               │    │
│  │    Done      → Archived (via ArchiveService), Backlog (reopen)  │    │
│  │                                                                  │    │
│  │  * Done blocked if: childIds.length > 0 AND any child not Done  │    │
│  │                                                                  │    │
│  │  FAIL → Move blocked, user receives inline error in board UI    │    │
│  └─────────────────────────────────────────────────────────────────┘    │
│                                                                          │
│   PASS ALL → Task written to store & serialized to vault                │
└─────────────────────────────────────────────────────────────────────────┘
```

**Implementation contract:**

```typescript
// src/validation/validateTask.ts

export function validateSchema(raw: unknown): TaskFrontmatter  // throws ParseError
export function validateBusinessRules(task: Task, allTasks: Task[]): ValidationResult
export function validateStateTransition(task: Task, newStatus: TaskStatus, allTasks: Task[]): ValidationResult
```

---

## 5. FILE STRUCTURE — Directory Layout

### Before (fresh install)

```
vault/
└── {obsidian config & existing notes}
```

### After (plugin initialized, tasks created)

```
vault/
├── tasks/                                  ← sandbox root (configurable)
│   ├── TSK-001 - Setup do plugin.md
│   ├── TSK-002 - Configurar pasta sandbox.md
│   ├── TSK-003 - Criar modal de edicao.md
│   ├── TSK-042 - Revisar PR de autenticacao.md
│   └── archive/
│       └── 2026/
│           └── 05/
│               └── TSK-000 - Task concluida.md
│
├── .obsidian/
│   └── plugins/
│       └── obsidian-development-board/     ← plugin source
│           ├── main.js                     ← compiled output
│           ├── manifest.json
│           ├── styles.css
│           └── data.json                   ← plugin settings (Obsidian API)
│
└── (other vault notes, unaffected)
```

### Task file anatomy (`TSK-042 - Revisar PR.md`)

```markdown
---
id: TSK-042
title: Revisar PR de autenticacao
status: In Progress
type: Feature
priority: High
context: Work
story_points: 3
energy_level: High
created_at: 2026-05-01
due_date: 2026-05-05
in_progress_since: 2026-05-02
blocked: false
tags:
  - work
  - auth
  - pr-review
parent: TSK-010
children:
  - TSK-043
  - TSK-044
archived: false
archived_at: null
comments:
  - text: "Verificar cobertura de testes antes de aprovar"
    created_at: 2026-05-02
---

## Descricao

Revisar o PR #87 que implementa JWT refresh tokens.

## Criterios de aceite

- [ ] Todos os testes passam no CI
- [ ] Sem segredos hardcoded
- [ ] Review de seguranca OK
```

### Plugin source structure

```
obsidian-development-board/
├── src/
│   ├── main.ts                    ← Plugin entrypoint (extends Plugin)
│   ├── types/
│   │   ├── task.ts                ← Task, TaskStatus, Priority, etc.
│   │   ├── frontmatter.ts         ← TaskFrontmatter (YAML contract)
│   │   ├── validation.ts          ← ValidationResult, ValidationError
│   │   └── settings.ts            ← DevBoardSettings
│   ├── store/
│   │   ├── boardStore.ts          ← Zustand store definition
│   │   └── types.ts               ← BoardState, FilterState
│   ├── services/
│   │   ├── taskParser.ts          ← string → Task (reads frontmatter)
│   │   ├── taskSerializer.ts      ← Task → string (writes frontmatter)
│   │   ├── idGenerator.ts         ← TSK-NNN generation
│   │   ├── archiveService.ts      ← physical file move
│   │   ├── vaultWatcher.ts        ← Obsidian file event listener
│   │   └── reportService.ts       ← Mermaid diagram strings
│   ├── validation/
│   │   ├── validateSchema.ts      ← Layer 1
│   │   ├── validateBusinessRules.ts ← Layer 2
│   │   └── validateStateTransition.ts ← Layer 3
│   ├── components/
│   │   ├── BoardView.tsx          ← Root Kanban board
│   │   ├── Column.tsx             ← Single column with header
│   │   ├── TaskCard.tsx           ← Draggable card
│   │   ├── TaskModal.tsx          ← Create/Edit modal
│   │   ├── FilterBar.tsx          ← Context + filter controls
│   │   └── QuickCapture.tsx       ← Command Palette handler
│   └── settings/
│       └── SettingsTab.tsx        ← Plugin settings UI
├── styles.css
├── manifest.json
├── package.json
├── tsconfig.json
├── esbuild.config.mjs
└── README.md
```

---

## 6. IMPLEMENTATION CHECKLIST — Phased

### Phase 0 — Project Setup

- [ ] `npm init` with Obsidian plugin template (`obsidian-sample-plugin`)
- [ ] Configure TypeScript (`tsconfig.json` — strict mode)
- [ ] Configure esbuild bundler
- [ ] Install dependencies: `react`, `react-dom`, `@dnd-kit/core`, `@dnd-kit/sortable`, `zustand`, `immer`, `gray-matter`
- [ ] Install dev deps: `@types/react`, `@types/react-dom`, `typescript`, `esbuild`
- [ ] Create `manifest.json` with plugin id, name, version
- [ ] Verify hot-reload in test vault (`vault/.obsidian/plugins/obsidian-development-board`)
- [ ] Set up `styles.css` baseline (Obsidian CSS variables integration)

### Phase 1 — Core Data Layer

- [ ] Define all types in `src/types/` (Task, Frontmatter, Settings, Validation)
- [ ] Implement `IDGenerator` — read existing IDs, increment max
- [ ] Implement `TaskParser` — parse frontmatter YAML → `Task`
- [ ] Implement `TaskSerializer` — `Task` → YAML + body string
- [ ] Implement Layer 1 validation (`validateSchema.ts`)
- [ ] Implement Layer 2 validation (`validateBusinessRules.ts`)
- [ ] Implement Layer 3 validation (`validateStateTransition.ts`)
- [ ] Implement `VaultWatcher` — subscribe to vault events, load tasks on start
- [ ] Implement `ArchiveService` — move file + update frontmatter
- [ ] Initialize `SettingsTab` — sandbox folder path, defaults
- [ ] Write unit tests for parser, serializer, ID generator, validators
- [ ] Manual test: create `.md` manually → appears parsed correctly

### Phase 2 — Zustand Store

- [ ] Define `BoardState` and `FilterState` types
- [ ] Create `useBoardStore` with Zustand + immer
- [ ] Implement actions: `loadTasks`, `createTask`, `updateTask`, `moveTask`
- [ ] Implement actions: `deleteTask`, `archiveTask`, `restoreTask`
- [ ] Implement filter actions: `setFilter`, `setContext`, `clearFilters`
- [ ] Connect `VaultWatcher` → dispatch `loadTasks` on vault change
- [ ] Test store in isolation (Vitest + zustand testing utilities)

### Phase 3 — Board UI

- [ ] Implement `BoardView.tsx` — 5-column layout with CSS grid
- [ ] Implement `Column.tsx` — header, story-point total, drop target
- [ ] Implement `TaskCard.tsx` — id badge, title, priority dot, overdue highlight, In Progress counter
- [ ] Integrate `@dnd-kit` — drag card → call `moveTask` action → triggers Layer 3 validation
- [ ] Implement `FilterBar.tsx` — Work/Life toggle + dropdowns
- [ ] Connect filter state → filtered task list rendered per column
- [ ] Manual test: drag cards between all column combinations
- [ ] Manual test: overdue cards highlighted, In Progress counter increments

### Phase 4 — Modal & Quick Capture

- [ ] Implement `TaskModal.tsx` — floating modal anchored to board
- [ ] Create mode — title, type, priority, context, tags, story points, due date
- [ ] Edit mode — all fields + markdown body editor + comments section
- [ ] Children checklist — list `childIds` with Done status checkbox
- [ ] Blocking guard — disable Done move if pending children (inline error)
- [ ] Implement `QuickCapture.tsx` — register Command Palette command
- [ ] Quick Capture creates task with title only → Backlog → file written
- [ ] Cross-reference: task file named `TSK-NNN - Title.md` → native Obsidian `[[TSK-042 - Title]]` links work
- [ ] Manual test: full create → edit → comment → archive cycle

### Phase 5 — Reports & Polish

- [ ] Implement `ReportService` — Mermaid kanban snapshot string
- [ ] Add "Copy Mermaid report" action to board toolbar
- [ ] Accessibility: keyboard navigation on board, modal focus trap
- [ ] CSS polish: responsive column widths, dark/light theme via Obsidian CSS variables
- [ ] Error boundaries in React tree (vault read failures → graceful degradation)
- [ ] Write integration tests (mock Obsidian API, simulate file events)
- [ ] Write `README.md` for community release (features, setup, screenshots)
- [ ] Create `CHANGELOG.md` and tag `v0.1.0`
- [ ] Submit to Obsidian Community Plugins directory

---

## Key Constraints Summary

| Constraint | Enforcement Point |
|------------|-------------------|
| Files only inside sandbox folder | `VaultWatcher` + `SettingsTab` validation |
| No external DB | Architecture — Markdown + YAML only |
| No multi-user sync | No network code anywhere |
| Parent not Done while children pending | Layer 3 validation + TaskModal guard |
| Stable file names for cross-referencing | `IDGenerator` — IDs never change after creation |
| Archive is physical file move | `ArchiveService` uses `vault.rename()` |

---

## Open Questions (to resolve before Phase 1)

| ID | Question | Impact | Resolve By |
|----|----------|--------|------------|
| Q1 | Final frontmatter schema for comments — YAML array vs body section? | Serializer + Parser design | Before Phase 1 |
| Q2 | Story points: free number or fixed scale (1,2,3,5,8,13)? | Modal UI + Filter | Before Phase 3 |
| Q3 | Energy level in MVP or Phase 5? | Settings flag already added | Before Phase 4 |
| Q4 | Mermaid diagrams: which types are mandatory in MVP? | ReportService scope | Before Phase 5 |

---

*Design generated from `notes/summary-requirements.md` · Confidence 0.92 · Ready for dev loop entry.*
